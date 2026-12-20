#!/usr/bin/env node
// Does every screen actually BOOT? Load each page in a real browser, watch the
// console, and assert the JavaScript rendered the page rather than the no-JS
// fallback standing in for it.
//
// This exists because of a specific escape. On 2026-08-16, `app.js` gained
// calls to `venueTimezone`/`zoneLabel` without gaining the import. `init()`
// threw, the home screen fell back to its static `<ul>`, and the site shipped
// that way — while `node --test` passed 570, `device_check` passed 19 and
// `cook_check` passed 36. None of them could have caught it:
//
//   • the unit tests import modules one at a time, so a module that never
//     imports what it calls still loads fine on its own;
//   • device_check and cook_check both drive a MENU page, and menu.js had its
//     import — nothing anywhere exercised the home screen's boot.
//
// The fallback is what made it invisible: the page looked like a working list
// of places, because that is exactly what the fail-soft `<ul>` is designed to
// look like. A blank page would have been caught in a second.
//
// What a headless run here CANNOT show:
//   1. That the page looks right — this asserts structure, never layout.
//   2. Anything about Safari/WebKit; it is Chrome only.
//   3. Anything about a stale service worker, since it always runs on a fresh
//      profile — which is the point (see lib/browser.mjs), not an oversight.
//
//     node tools/boot_check.mjs           # all screens
//     node tools/boot_check.mjs -v        # narrate each step
//
// Exit 0 = every screen booted clean. 1 = at least one didn't.

import { readFile } from "node:fs/promises";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import { Cdp, Report, createDriver, launchChrome, need, startServer, stopChrome, untilPresent } from "./lib/browser.mjs";
import { SCHEMA_KEY, UPGRADE_SNAPSHOT_KEY, USER_SCHEMA } from "../site/js/user-schema.js";

const ROOT = resolve(fileURLToPath(import.meta.url), "..", "..");
const SITE = join(ROOT, "site");

// The app chrome every page shares (owner, 2026-09-29, ADR 0142): the ⋯ menu
// carries Share this app ABOVE Settings and no longer carries About or Suggest
// or report; both moved to a footer that is on EVERY page, so the footer's two
// links must be live — present, unhidden, with a box — on each screen. The
// menu and recipe pages build their footer from the HTML shell, outside the
// <main> their JS replaces, so a render that swallowed it is caught here.
const CHROME_CHECK = {
  what: "chrome: ⋯ menu has Share above Settings and no About/Suggest; the footer offers About & privacy and Suggestions",
  expr: `(() => {
    const ids = [...document.querySelectorAll("#overflow-menu .overflow-item")].map((e) => e.id);
    const links = [...document.querySelectorAll(".site-footer .footer-link")]
      .filter((b) => !b.hidden && b.getBoundingClientRect().height >= 44)
      .map((b) => b.textContent.trim());
    return { ids, links };
  })()`,
  assert: (v) => {
    const share = v.ids.indexOf("share-app-btn"), settings = v.ids.indexOf("settings-btn");
    if (share < 0 || settings < 0 || share > settings) return `⋯ order ${JSON.stringify(v.ids)}`;
    if (v.ids.includes("about-btn") || v.ids.includes("report-btn")) return `⋯ still carries ${JSON.stringify(v.ids)}`;
    return JSON.stringify(v.links) === JSON.stringify(["About & privacy", "Suggestions"])
      ? null : `live footer links ${JSON.stringify(v.links)}`;
  },
};

// Each screen names the marker that proves JS, not the fallback, drew it.
// `ready` is evaluated in the page and must become true; `fallback` is the
// element the no-JS path leaves visible and JS is expected to hide.
const SCREENS = [
  {
    name: "home",
    url: () => "/index.html",
    // Readiness must be something ONLY app.js can produce. The fail-soft <ul>
    // uses the same `.card-link` class as the rendered cards — waiting on that
    // is satisfied by the fallback itself, which is precisely the failure this
    // check exists to catch, wearing the check's own clothes. `#result-count`
    // is empty in the HTML and only app.js ever fills it.
    ready: `(document.querySelector("#result-count")?.textContent ?? "").trim().length > 0`,
    checks: [
      {
        what: "the list was rendered by JS, not the no-JS fallback",
        expr: `(() => {
          const note = document.querySelector(".fallback-note");
          const visible = note && !note.hidden && getComputedStyle(note).display !== "none";
          return { fallbackShowing: !!visible, cards: document.querySelectorAll("#restaurant-list > *").length };
        })()`,
        assert: (v) => (v.fallbackShowing ? "the no-JS fallback note is still showing" : v.cards > 5 ? null : `only ${v.cards} cards`),
      },
      {
        what: "the filter bar is live (counts rendered)",
        expr: `document.querySelector("#result-count")?.textContent?.trim() ?? ""`,
        assert: (v) => (/\d/.test(v) ? null : `no place count rendered (got ${JSON.stringify(v)})`),
      },
      CHROME_CHECK,
    ],
  },
  {
    name: "menu",
    url: (venueId) => `/restaurant.html?id=${encodeURIComponent(venueId)}`,
    ready: `!!document.querySelector(".menu-title")`,
    checks: [
      CHROME_CHECK,
      {
        // THE TOLERANCE STAYS; THE SILENCE GOES (owner-ruled 2026-09-06,
        // option 2 of three). This selector is an OR-list ending in a
        // `[class*='price']` catch-all, so if both NAMED classes were renamed
        // the catch-all would still match whatever replaced them and the
        // assertion would keep passing while the thing it names had gone —
        // ADR 0072's decorative shape, with no missing id for an id sweep to
        // find. Naming one class outright was declined as too brittle (the
        // markup legitimately offers two forms) and commenting the tolerance
        // was declined as leaving the shape in place. So the check now reports
        // WHICH alternative matched, and fails if only the catch-all did.
        // Measured the same day: of the seven multi-target selectors across
        // the check tools, this is the ONLY one with this flaw — the other six
        // name real alternatives and do fail when all of them go.
        what: "the venue's menu rendered with priced dishes",
        expr: `(() => {
          const priced = (sel) => [...document.querySelectorAll(sel)]
            .map((e) => e.textContent.trim()).filter((s) => /\\d/.test(s)).length;
          const named = [".dish-price", ".item-price"];
          return {
            title: document.querySelector(".menu-title")?.textContent ?? "",
            prices: priced(named.join(", ") + ", [class*='price']"),
            // Carried out rather than repeated in the assertion below: the
            // failure sentence has to name the classes this check actually
            // looked for, and a second copy of the list is how the two drift.
            named,
            // Which of the names the markup actually uses today. Empty means
            // only the wildcard matched, which is the silent migration.
            matchedBy: named.filter((c) => priced(c) > 0),
          };
        })()`,
        assert: (v) =>
          !v.title || v.prices === 0
            ? `title=${JSON.stringify(v.title)} priced=${v.prices}`
            : v.matchedBy.length === 0
              ? `${v.prices} priced element(s), but NONE of ${v.named.join(" / ")} matched any of them` +
                ` — only the [class*='price'] catch-all did, so the price class has been renamed under this check`
              : null,
      },
      {
        // The currency must be findable from the prices themselves, in EITHER
        // tone of the ⓘ (ROADMAP 23a — About used to be its second home and no
        // longer carries it). Deliberately tone-agnostic: which tone a venue is
        // in depends on when its menu was last read, so asserting one of them
        // would be a check that changes its answer with the calendar.
        what: "the caveat ⓘ names the currency whichever tone it is in",
        expr: `(() => {
          const note = document.querySelector(".caveat-note");
          return {
            tone: document.querySelector(".caveat-btn")?.classList.contains("is-info") ? "info" : "warn",
            currency: (note?.querySelector(".caveat-currency")?.textContent ?? "").trim(),
          };
        })()`,
        assert: (v) => (/dollar|euro|pound|yen|\(\w{3}\)/i.test(v.currency) ? null : `${v.tone} tone says ${JSON.stringify(v.currency)}`),
      },
    ],
  },
  {
    // The AMBER tone of the same control. The default venue above happens to
    // be in the blue tone, so without a second venue the caution path would go
    // unexercised — which is how it carried no currency line for as long as it
    // did (ROADMAP 23a). Pinned to a venue whose menu we have never read: that
    // is the one state that cannot age back into the blue tone, so this stays
    // a caution check without depending on the calendar. If someone reads this
    // menu in store, move the pin rather than dropping the check.
    //
    // RE-PINNED 2026-09-06, kk-malaysian → khandallah-trading-company, exactly
    // as the line above instructs. KK was in the caution tone for a reason the
    // comment did not describe: its menu HAD been read, from a delivery app,
    // and `delivery-app` is an untrusted method. Reading it in store on
    // 2026-08-26 moved it to the blue tone and this assertion started failing
    // on correct behaviour. The new pin genuinely has `verified: null`, which
    // is the state the comment always meant — so pick the replacement on that
    // field, not on which venue happens to be amber today.
    name: "menu we have never read",
    url: () => `/restaurant.html?id=khandallah-trading-company`,
    ready: `!!document.querySelector(".menu-title")`,
    checks: [
      {
        what: "the caution tone names the currency too",
        expr: `(() => {
          const btn = document.querySelector(".caveat-btn");
          return {
            tone: btn?.classList.contains("is-info") ? "info" : "warn",
            currency: (document.querySelector(".caveat-note .caveat-currency")?.textContent ?? "").trim(),
          };
        })()`,
        assert: (v) =>
          v.tone !== "warn"
            ? `this venue is no longer in the caution tone — re-pin the check`
            : /dollar|euro|pound|yen|\(\w{3}\)/i.test(v.currency)
              ? null
              : `caution tone says ${JSON.stringify(v.currency)}`,
      },
    ],
  },
  {
    // The recipe page is the third shell carrying the footer (ADR 0142).
    name: "recipe",
    url: () => `/recipe.html?id=cook-at-home&dish=perfectly-pretty-hotcakes`,
    ready: `!!document.querySelector(".recipe-detail-page")`,
    checks: [CHROME_CHECK],
  },
  {
    // A link shared before a venue was renamed must still land on the venue,
    // not on a 404 (renames.js). This is the only check that exercises the
    // resolve-before-fetch path end to end.
    name: "menu via a retired id",
    url: () => `/restaurant.html?id=burgerfuel-johnsonville`,
    ready: `!!document.querySelector(".menu-title")`,
    checks: [
      {
        what: "an old shared link still opens the venue, under its current name",
        expr: `document.querySelector(".menu-title")?.textContent?.trim() ?? ""`,
        assert: (v) => (v === "BurgerFuel" ? null : `menu title reads ${JSON.stringify(v)}`),
      },
    ],
  },
];

// Settings is a dialog, not a screen, and it is where a merged or renamed panel
// would silently vanish — so its index is asserted by name.
const SETTINGS_ROWS = [
  "Who’s using Faves?",
  "Food preferences",
  "Distance & directions",
  "Language & units",
  // Sync (Theme 9 v2) had a row of its own here until 2026-08-16; the owner
  // moved it INSIDE this one. Losing the row from this list would quietly lose
  // the coverage that sync's UI is reachable at all, so the section it became
  // is asserted separately below (SETTINGS_DATA_SECTIONS) rather than dropped.
  "Your data",
  // The activity log's screen (Theme 32b), straight after "Your data". Its
  // content is asserted in tools/activity_check.mjs; this line is only that the
  // row is still on the index.
  "Activity history",
  "Refresh & reset",
];

// Drilling into "Your data" must still reach all three things it now covers.
// A sub-label here, not a row: sync is a section of that panel now.
const SETTINGS_DATA_SECTIONS = ["Bring data back in", "Sync across your devices"];

// About's own groups, asserted by name for the same reason Settings' index is:
// About is a dialog nothing else opens, and it has twice now accumulated a
// block because some item needed somewhere to put one (ROADMAP Theme 23). A
// block added here without a decision fails this list.
const ABOUT_GROUPS = ["Private by design", "Works offline"];

async function bootScreen(cdp, sessionId, driver, report, base, screen, venueId, { first = false } = {}) {
  const errors = [];
  const onError = (p) => errors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text);
  const onConsole = (p) => {
    if (p.type !== "error") return;
    errors.push((p.args || []).map((a) => a.value ?? a.description ?? "").join(" "));
  };
  cdp.on("Runtime.exceptionThrown", onError);
  cdp.on("Runtime.consoleAPICalled", onConsole);

  const url = base + screen.url(venueId);
  // Forget the schema stamp the previous screen left, so THIS page has to
  // write it again — otherwise the assertion below would only ever prove the
  // first screen ran the upgrade (510/040). No-op on the very first screen.
  await driver.evalPage(`try { localStorage.removeItem(${JSON.stringify(SCHEMA_KEY)}) } catch {}`).catch(() => {});
  await cdp.send("Page.navigate", { url }, sessionId);

  // A screen that never becomes ready is a FAILURE, not a crash. Reporting it
  // as a row (and carrying on to the next screen) matters more than it sounds:
  // the console errors collected below are what actually name the cause, and a
  // thrown timeout would abort the run before they were ever printed.
  let ready = true;
  try {
    await untilPresent(() => driver.evalPage(screen.ready), {
      label: `${screen.name}: page rendered by JS`,
      timeout: 15_000,
    });
  } catch {
    ready = false;
  }
  report.check(
    `${screen.name}: rendered by its own JavaScript`,
    ready,
    ready ? url : `never became ready — ${screen.ready}`
  );

  // The console is the whole point: a module that throws on import takes the
  // page down quietly, and the fallback makes the wreck look like a feature.
  report.check(
    `${screen.name}: booted with no console errors`,
    errors.length === 0,
    errors.length ? errors.join(" | ") : url
  );

  // Every page runs the user-data upgrade chain before any store reads storage
  // (roadmap 510/040). On this fresh profile that stamps the current schema;
  // a page whose entry module skipped the upgrade would leave it unset.
  //
  // Only the FIRST screen meets a truly fresh device. Every later one meets the
  // data the screens before it wrote with the stamp removed (above), and data
  // with no stamp is schema 1 by the chain's own rule. While USER_SCHEMA was 1
  // that was a no-op; since schema 2 (roadmap 250/120) it is a real upgrade,
  // which leaves its pre-upgrade snapshot behind for one more load by design.
  // So a later screen passes with no snapshot OR one this page's first render
  // marked done (`ok: true`, for this schema) — which proves more, not less:
  // the page ran the step and finished rendering on the upgraded data.
  const stamped = await driver
    .evalPage(`({ schema: localStorage.getItem(${JSON.stringify(SCHEMA_KEY)}), snapshot: localStorage.getItem(${JSON.stringify(UPGRADE_SNAPSHOT_KEY)}) })`)
    .catch((e) => ({ error: String(e) }));
  let held = null;
  try {
    held = JSON.parse(stamped.snapshot ?? "null");
  } catch {
    held = { unreadable: true };
  }
  const snapshotOk = held === null || (!first && held.ok === true && held.to === USER_SCHEMA);
  report.check(
    first
      ? `${screen.name}: this device's data is stamped with user schema ${USER_SCHEMA}, no snapshot left over`
      : `${screen.name}: this device's data is stamped with user schema ${USER_SCHEMA}, any upgrade marked done`,
    !stamped.error && stamped.schema === String(USER_SCHEMA) && snapshotOk,
    JSON.stringify(stamped)
  );

  for (const check of screen.checks) {
    const value = await driver.evalPage(check.expr).catch((e) => ({ error: String(e) }));
    const problem = value?.error ?? check.assert(value);
    report.check(`${screen.name}: ${check.what}`, !problem, problem || JSON.stringify(value));
  }

  cdp.off?.("Runtime.exceptionThrown", onError);
  cdp.off?.("Runtime.consoleAPICalled", onConsole);
  return errors;
}

async function run(opts) {
  const report = new Report(opts.verbose);
  // index.json is a bare array of ids. Cook-at-Home is a recipe collection, not
  // a venue, so it exercises a different render path — pick a real venue.
  const index = JSON.parse(await readFile(join(SITE, "data", "index.json"), "utf8"));
  const venueId = opts.id || index.find((id) => id !== "cook-at-home") || index[0];

  const { server, port } = await startServer(opts.port, SITE);
  const profileDir = await mkdtemp(join(tmpdir(), "faves-boot-check-"));
  let chrome = null;
  let cdp = null;

  try {
    const base = `http://127.0.0.1:${port}`;
    console.log("Faves boot check — does every screen actually run its JavaScript?");
    console.log(`  venue    ${venueId}`);
    console.log(`  profile  ${profileDir} (fresh — no service worker, no storage)\n`);

    chrome = await launchChrome({ profileDir, headed: opts.headed });
    cdp = await Cdp.connect(chrome.wsUrl);
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
    await cdp.send("Page.enable", {}, sessionId);
    await cdp.send("Runtime.enable", {}, sessionId);
    await cdp.send(
      "Emulation.setDeviceMetricsOverride",
      { width: 390, height: 844, deviceScaleFactor: 1, mobile: false },
      sessionId
    );
    const driver = createDriver(cdp, sessionId, (m) => report.step(m));

    for (const [i, screen] of SCREENS.entries()) {
      await bootScreen(cdp, sessionId, driver, report, base, screen, venueId, { first: i === 0 });
    }

    // The harness's colour scheme is its own, never the laptop's (roadmap
    // 340/380; lib/browser.mjs DEFAULT_COLOR_SCHEME). macOS here goes Dark at
    // night and headless Chrome inherits it, so every check that assumed the
    // light theme was asserting about the clock. The probes ask the PAGE, after
    // a real navigation, and cover the three ways it could slip back to the OS:
    // a fresh session, a `setEmulatedMedia` that names only another feature
    // (cook_check's reduced motion — the call REPLACES the list), and a reset
    // to `{ features: [] }`. The control asks for dark explicitly and must get
    // it: without it, a probe reading a stale or broken `matchMedia` would pass.
    // Only on a Dark machine is the first probe more than a tautology — break-
    // probe it there (remove the default in lib/browser.mjs; it must fail).
    const scheme = () => driver.evalPage(`({
      dark: matchMedia("(prefers-color-scheme: dark)").matches,
      light: matchMedia("(prefers-color-scheme: light)").matches,
    })`);
    const fmt = (v) => `dark=${v.dark} light=${v.light}`;
    const fresh = await scheme();
    report.check("colour scheme: a fresh page is LIGHT, whatever the OS is set to", !fresh.dark && fresh.light, fmt(fresh));
    await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }, sessionId);
    const afterMotion = await scheme();
    report.check("colour scheme: emulating another feature does not hand it back to the OS", !afterMotion.dark && afterMotion.light, fmt(afterMotion));
    await cdp.send("Emulation.setEmulatedMedia", { features: [] }, sessionId);
    const afterReset = await scheme();
    report.check("colour scheme: resetting emulation restores light, not the OS scheme", !afterReset.dark && afterReset.light, fmt(afterReset));
    await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] }, sessionId);
    const asked = await scheme();
    report.check("colour scheme: (control) asking for dark explicitly still gets dark", asked.dark && !asked.light, fmt(asked));
    await cdp.send("Emulation.setEmulatedMedia", { features: [] }, sessionId);

    // The subheading facets are a route, not a label: tapping "Malaysian" on a
    // menu page has to land on a home list genuinely filtered to Malaysian,
    // with the dropdown above it saying the same. The unit tests cover each
    // end's URL helper in isolation; only a browser can show the two screens
    // agreeing across a real navigation — which is exactly where this would
    // break (a renamed class, a param one side stopped reading).
    try {
      await cdp.send(
        "Page.navigate",
        { url: `${base}/restaurant.html?id=${encodeURIComponent(venueId)}` },
        sessionId
      );
      await untilPresent(() => driver.evalPage(`!!document.querySelector(".menu-sub-link")`), {
        label: "menu: the subheading facets rendered",
      });
      const facet = await driver.evalPage(`(() => {
        const a = ${need(".menu-sub-link")};
        return {
          href: a.getAttribute("href") || "",
          text: a.textContent.trim(),
          label: a.getAttribute("aria-label") || "",
        };
      })()`);
      report.check(
        "menu: a subheading facet is a link into the filtered list",
        /^index\.html\?(cuisine|area)=/.test(facet.href) && facet.label.length > facet.text.length,
        JSON.stringify(facet)
      );

      await cdp.send("Page.navigate", { url: `${base}/${facet.href}` }, sessionId);
      await untilPresent(
        () => driver.evalPage(`(document.querySelector("#result-count")?.textContent ?? "").trim().length > 0`),
        { label: "home: arrived with a facet filter" }
      );
      const landed = await driver.evalPage(`(() => {
        const key = new URLSearchParams(location.search).has("area") ? "filter-area" : "filter-cuisine";
        return {
          count: (document.querySelector("#result-count")?.textContent ?? "").trim(),
          control: document.getElementById(key)?.value ?? "",
          cards: document.querySelectorAll("#restaurant-list > *").length,
        };
      })()`);
      // "n of N places" (not the bare "N places") is what proves the filter
      // actually bit — a control set to Malaysian over the untouched full list
      // is the exact half-wired failure worth catching.
      report.check(
        "home: arriving with a facet filters the list and the control agrees",
        landed.control === facet.text && landed.cards > 0 && / of /.test(landed.count),
        JSON.stringify(landed)
      );

      // The way back out. A reader arriving from a venue link never pressed
      // anything on this screen, so the undo has to be visible next to the
      // count — and it has to actually restore the full list, not just look
      // like it does.
      const chip = await driver.evalPage(`(() => {
        const box = document.getElementById("active-filters");
        const b = box && !box.hidden ? box.querySelector(".active-filter") : null;
        return b ? { text: b.textContent.trim(), label: b.getAttribute("aria-label") || "" } : null;
      })()`);
      report.check(
        "home: an arriving filter shows a dismissible chip beside the count",
        !!chip && chip.text.includes(facet.text) && /clear/i.test(chip.label),
        JSON.stringify(chip)
      );

      await driver.evalPage(`${need("#active-filters .active-filter")}.click()`);
      await untilPresent(
        () => driver.evalPage(`document.getElementById("active-filters")?.hidden === true`),
        { label: "home: filter cleared" }
      );
      const cleared = await driver.evalPage(`(() => ({
        count: (document.querySelector("#result-count")?.textContent ?? "").trim(),
        control: document.getElementById("filter-cuisine")?.value ?? "",
        search: location.search,
        focused: document.activeElement?.id ?? "",
      }))()`);
      report.check(
        "home: clearing the chip restores the full list, the control and the URL",
        !/ of /.test(cleared.count) &&
          cleared.control === "all" &&
          !/cuisine=|area=/.test(cleared.search) &&
          cleared.focused === "result-count",
        JSON.stringify(cleared)
      );
    } catch (e) {
      report.check("menu → home: the subheading facet links work", false, String(e.message || e));
    }

    // Back to the home screen for the Settings index. Wrapped because a home
    // screen that never booted cannot open a dialog either — one failure, not
    // an unhandled rejection that buries the diagnosis printed above it.
    try {
      await cdp.send("Page.navigate", { url: `${base}/index.html` }, sessionId);
      await untilPresent(
        () => driver.evalPage(`(document.querySelector("#result-count")?.textContent ?? "").trim().length > 0`),
        { label: "home: back for the Settings check" }
      );
      // Two clicks with a wait between them: the dialog is built on first open
      // (About and Settings both defer their DOM), so reading the rows in the
      // same turn as the click reads an empty dialog.
      await driver.evalPage(`(() => {
        const more = [...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "More");
        if (more) more.click();
      })()`);
      await untilPresent(() => driver.evalPage(`[...document.querySelectorAll("button")].some((b) => /Settings/.test(b.textContent))`), {
        label: "settings: the ⋯ menu opened",
      });
      await driver.evalPage(`(() => {
        const b = [...document.querySelectorAll("button")].find((x) => /Settings/.test(x.textContent));
        if (b) b.click();
      })()`);
      await untilPresent(() => driver.evalPage(`document.querySelectorAll(".settings-row").length > 0`), {
        label: "settings: the index rendered",
      });
      const rows = await driver.evalPage(`({
        rows: [...document.querySelectorAll(".settings-row .settings-row-title")].map((e) => e.textContent.trim()),
      })`);
      if (rows.error) {
        report.check("settings: the index opened", false, rows.error);
      } else {
        const missing = SETTINGS_ROWS.filter((r) => !rows.rows.includes(r));
        const extra = rows.rows.filter((r) => !SETTINGS_ROWS.includes(r));
        report.check(
          "settings: the index shows exactly the expected groups",
          missing.length === 0 && extra.length === 0,
          missing.length || extra.length
            ? `missing ${JSON.stringify(missing)} · unexpected ${JSON.stringify(extra)}`
            : rows.rows.join(" · ")
        );
      }

      // Drill into "Your data" — the panel that swallowed sync's row. Asserted
      // by the sub-labels *and* by a real sync control, so a heading left
      // behind after the panel underneath it broke would still fail.
      await driver.evalPage(`(() => {
        const t = [...document.querySelectorAll(".settings-row .settings-row-title")]
          .find((e) => e.textContent.trim() === "Your data");
        if (t) t.closest(".settings-row").click();
      })()`);
      await untilPresent(
        () => driver.evalPage(`!!document.querySelector(".settings-panel:not([hidden]) .import-block")`),
        { label: "settings: the Your data panel opened" }
      );
      const dataPanel = await driver.evalPage(`(() => {
        const panel = document.querySelector(".import-block")?.closest(".settings-panel");
        return {
          subs: [...panel.querySelectorAll(".settings-sub")].map((e) => e.textContent.trim()),
          syncBody: !!panel.querySelector(".sync-block .sync-body"),
          syncButton: !!(panel.querySelector(".sync-block")?.textContent ?? "").match(/sync/i),
        };
      })()`);
      if (dataPanel.error) {
        report.check("settings: the Your data panel read", false, dataPanel.error);
      } else {
        const missing = SETTINGS_DATA_SECTIONS.filter((r) => !dataPanel.subs.includes(r));
        report.check(
          "settings: Your data covers backup, restore and sync in one panel",
          missing.length === 0 && dataPanel.syncBody && dataPanel.syncButton,
          missing.length
            ? `missing sub-sections ${JSON.stringify(missing)}`
            : !dataPanel.syncBody
              ? "the sync section has no sync-ui body under it"
              : dataPanel.subs.join(" · ")
        );
      }

      // Back to the index, then into "Refresh & reset" — where the version
      // stamps moved on 2026-08-17 (ROADMAP 23c). The assertion that matters
      // is that they carry a real answer rather than the "…" placeholder they
      // are built with: the panel is built at boot and only asks the worker
      // when it opens, so a missing onOpen hook shows up here as two ellipses.
      await driver.evalPage(`(() => {
        const b = document.querySelector(".settings-sheet .settings-back");
        if (b) b.click();
      })()`);
      await untilPresent(() => driver.evalPage(`!document.querySelector(".settings-rows")?.closest("[hidden]")`), {
        label: "settings: back at the index",
      });
      await driver.evalPage(`(() => {
        const t = [...document.querySelectorAll(".settings-row .settings-row-title")]
          .find((e) => e.textContent.trim() === "Refresh & reset");
        if (t) t.closest(".settings-row").click();
      })()`);
      await untilPresent(
        () => driver.evalPage(`!!document.querySelector(".settings-panel:not([hidden]) .settings-versions")`),
        { label: "settings: the Refresh & reset panel opened" }
      );
      // The stamps are filled asynchronously (a MessageChannel round-trip to
      // the worker, or the cache-name fallback), so wait for the placeholder to
      // clear rather than reading in the same turn as the click.
      // `length === 2` is load-bearing: `every` over an empty list is true, so
      // a selector that matched nothing would satisfy this wait vacuously and
      // report the placeholder as an answer.
      await untilPresent(
        () => driver.evalPage(`(() => {
          const v = [...document.querySelectorAll(".settings-version-value")];
          return v.length === 2 && v.every((e) => e.textContent.trim() !== "…");
        })()`),
        { label: "settings: the version stamps answered" }
      );
      const storagePanel = await driver.evalPage(`(() => {
        // Scoped from the stamps outward, not from ".settings-panel:not([hidden])":
        // panels nest, so the first unhidden one in the document is not
        // necessarily the one that was just opened.
        const panel = ${need(".settings-versions")}.closest(".settings-panel");
        return {
          keys: [...panel.querySelectorAll(".settings-version-key")].map((e) => e.textContent.trim()),
          values: [...panel.querySelectorAll(".settings-version-value")].map((e) => e.textContent.trim()),
          note: panel.querySelector(".settings-version-note")?.textContent.trim() ?? "",
          refreshBtn: [...panel.querySelectorAll("button")].some((b) => /Refresh now/.test(b.textContent)),
        };
      })()`);
      if (storagePanel.error) {
        report.check("settings: the Refresh & reset panel read", false, storagePanel.error);
      } else {
        const answered = storagePanel.values.length === 2 && storagePanel.values.every((v) => v && v !== "…");
        report.check(
          "settings: the version evidence sits beside the Refresh action",
          answered && storagePanel.refreshBtn && storagePanel.keys.join("|") === "App|Menus & prices",
          !answered
            ? `version values unanswered: ${JSON.stringify(storagePanel.values)}`
            : !storagePanel.refreshBtn
              ? "no Refresh now button in the same panel"
              : `${storagePanel.keys.join(" · ")} → ${storagePanel.values.join(" · ")} — ${storagePanel.note}`
        );
      }
    } catch (e) {
      report.check("settings: the index opened", false, String(e.message || e));
    }

    // About is the other half of ROADMAP Theme 23, and the version stamps must
    // be GONE from it — moving means moving. It opens from the footer link
    // since the owner took it out of the ⋯ menu (2026-09-29, ADR 0142).
    try {
      await cdp.send("Page.navigate", { url: `${base}/index.html` }, sessionId);
      await untilPresent(
        () => driver.evalPage(`(document.querySelector("#result-count")?.textContent ?? "").trim().length > 0`),
        { label: "home: back for the About check" }
      );
      await untilPresent(() => driver.evalPage(`!!document.getElementById("about-open") && !document.getElementById("about-open").hidden`), {
        label: "about: the footer offered About & privacy",
      });
      await driver.evalPage(`${need("#about-open")}.click()`);
      await untilPresent(() => driver.evalPage(`!!document.querySelector(".about-sheet[open]")`), {
        label: "about: the dialog opened",
      });
      const about = await driver.evalPage(`(() => {
        const d = document.querySelector(".about-sheet");
        return {
          groups: [...d.querySelectorAll(".about-group-title")].map((e) => e.textContent.trim()),
          lede: (d.querySelector(".about-lede")?.textContent ?? "").trim().length,
          // Any version stamp at all — the class, or a bare "YYYY-MM-DD.N" in
          // the prose. Either would mean the block came back by another route.
          stamps: !!d.querySelector(".settings-versions, .about-versions") ||
            /\\b\\d{4}-\\d{2}-\\d{2}\\.\\d+\\b/.test(d.textContent),
          // Native <dialog> focus containment: focus must be inside the sheet.
          focusInside: d.contains(document.activeElement),
        };
      })()`);
      if (about.error) {
        report.check("about: the dialog opened", false, about.error);
      } else {
        const missing = ABOUT_GROUPS.filter((g) => !about.groups.includes(g));
        const extra = about.groups.filter((g) => !ABOUT_GROUPS.includes(g));
        report.check(
          "about: the dialog shows exactly the expected groups",
          missing.length === 0 && extra.length === 0 && about.lede > 0,
          missing.length || extra.length
            ? `missing ${JSON.stringify(missing)} · unexpected ${JSON.stringify(extra)}`
            : about.groups.join(" · ")
        );
        report.check(
          "about: no version stamp — the evidence lives in Settings now",
          !about.stamps,
          about.stamps ? "About is carrying a version stamp again (ROADMAP 23c moved it)" : "none"
        );
        report.check("about: focus is inside the dialog", about.focusInside, String(about.focusInside));
        // Roadmap 510/010 step 4: About says whether this browser will keep the
        // data. Filled asynchronously after open, so waited for rather than
        // read once — and asserted INSIDE "Private by design", the group it
        // belongs to, so it cannot drift into a group of its own unpinned.
        try {
          const storage = await untilPresent(
            () =>
              driver.evalPage(`(() => {
                const g = [...document.querySelectorAll(".about-sheet .about-group")]
                  .find((s) => s.querySelector(".about-group-title")?.textContent.trim() === "Private by design");
                const t = g?.querySelector(".about-storage")?.textContent.trim() ?? "";
                return t || null;
              })()`),
            { label: "about: says whether this browser will keep your data" }
          );
          report.check(
            "about: says whether this browser will keep your data",
            /(agreed to keep|hasn’t agreed|doesn’t say)/.test(storage) && /Home Screen/.test(storage),
            storage
          );
        } catch (e) {
          report.check("about: says whether this browser will keep your data", false, String(e.message || e));
        }
      }
    } catch (e) {
      report.check("about: the dialog opened", false, String(e.message || e));
    }

    // A TAB LEFT BEHIND BY AN UPGRADE (roadmap 510/110, owner-ruled "Old tab
    // stops writing"). Two real tabs of one browser share one localStorage, so
    // this is the real mechanism, not a dispatched event: tab B stamps storage
    // one schema ahead — what a newer build's upgrade does — and the browser
    // fires `storage` in tab A. A must then say so and keep nothing. The heart
    // tap is the control's other half: without it, a notice drawn over a page
    // that still saved would pass.
    const favKey = "faves.p.default.favourites.v1";
    let tabB = null;
    try {
      await cdp.send("Page.navigate", { url: `${base}/restaurant.html?id=${encodeURIComponent(venueId)}` }, sessionId);
      await untilPresent(() => driver.evalPage(`!!document.querySelector("button.heart")`), {
        label: "stale tab: the menu drew its hearts",
      });
      const saved = await driver.evalPage(`localStorage.getItem(${JSON.stringify(favKey)})`);
      const noticeBefore = await driver.evalPage(`!!document.querySelector(".stale-notice")`);
      report.check("stale tab: a current tab shows no reload notice", noticeBefore === false, String(noticeBefore));

      ({ targetId: tabB } = await cdp.send("Target.createTarget", { url: `${base}/favicon.ico` }));
      const { sessionId: sB } = await cdp.send("Target.attachToTarget", { targetId: tabB, flatten: true });
      await cdp.send("Runtime.enable", {}, sB);
      await untilPresent(
        async () =>
          (await cdp.send("Runtime.evaluate", { expression: "location.origin", returnByValue: true }, sB)).result
            ?.value === base,
        { label: "stale tab: the second tab reached the site's origin" }
      );
      await cdp.send(
        "Runtime.evaluate",
        { expression: `localStorage.setItem(${JSON.stringify(SCHEMA_KEY)}, "${USER_SCHEMA + 1}")` },
        sB
      );

      await untilPresent(
        () => driver.evalPage(`(document.querySelector(".stale-notice [role=alert]")?.textContent ?? "").length > 0`),
        { label: "stale tab: the reload notice appeared" }
      );
      const notice = await driver.evalPage(`(() => {
        const n = document.querySelector(".stale-notice");
        const buttons = [...n.querySelectorAll("button")].map((b) => b.textContent.trim());
        return { text: n.querySelector("[role=alert]").textContent, buttons, label: n.getAttribute("aria-label") };
      })()`);
      report.check(
        "stale tab: another tab's upgrade puts up the reload notice — one Reload button, in an alert",
        /updated in another tab/.test(notice.text) && /Reload/.test(notice.text) && notice.buttons.length === 1 &&
          notice.buttons[0] === "Reload" && !!notice.label,
        JSON.stringify(notice)
      );

      await driver.evalPage(`${need("button.heart")}.click()`);
      const after = await driver.evalPage(`localStorage.getItem(${JSON.stringify(favKey)})`);
      const pressed = await driver.evalPage(`document.querySelector("button.heart").getAttribute("aria-pressed")`);
      report.check(
        "stale tab: a heart tapped after the upgrade is not saved",
        after === saved,
        `stored before ${JSON.stringify(saved)}, after ${JSON.stringify(after)} (aria-pressed ${pressed})`
      );
    } catch (e) {
      report.check("stale tab: the reload notice", false, String(e.message || e));
    } finally {
      if (tabB) await cdp.send("Target.closeTarget", { targetId: tabB }).catch(() => {});
      await driver
        .evalPage(`try { localStorage.setItem(${JSON.stringify(SCHEMA_KEY)}, "${USER_SCHEMA}") } catch {}`)
        .catch(() => {});
    }

    return report.summary(SITE);
  } finally {
    if (chrome) await stopChrome(chrome.proc ?? chrome);
    if (cdp) cdp.close?.();
    server.close?.();
  }
}

const { values } = parseArgs({
  options: {
    id: { type: "string" },
    port: { type: "string", default: "0" },
    headed: { type: "boolean", default: false },
    verbose: { type: "boolean", short: "v", default: false },
  },
});

process.exit((await run({ ...values, port: Number(values.port) })) ? 0 : 1);
