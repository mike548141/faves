// Faves measure check — the measures a restaurant dish uses to describe itself, on
// screen in a real browser at 390 px, for a New Zealand reader and a US reader
// (ROADMAP 260/060; ADR 0173). On the same harness (tools/lib/browser.mjs).
//
// WHAT THIS GUARDS, AND WHY NO UNIT TEST CAN. tests/menu-units.test.js proves the
// converter, over every dish. This proves the WIRING: that menu.js actually calls
// it for the name and the description it draws, that a change of units in Settings
// re-draws the menu with no reload, and that the venue's own words are never lost:
//   a) BESIDE, NEVER INSTEAD. `12 inch` must still be on the page next to `(30 cm)`.
//   b) A NAME STAYS A NAME. McDonald's Quarter Pounder is marked `measure: "name"`;
//      its heading reads exactly that, to a NZ reader, and nothing in the data but
//      the marker keeps it so.
//   c) A MEASURE IN THE READER'S OWN UNITS IS UNTOUCHED. A US reader sees `12 inch`
//      with nothing beside it; a NZ reader sees `330ml` with nothing beside it.
//   d) THE ORDER IS IN THE VENUE'S WORDS. No accessible name on the page (the heart,
//      the rating, the Add button) carries the converted figure.
//   e) THE OTHER SURFACES (ROADMAP 260/080; ADR 0176). A section heading and its jump
//      chip and notes (hei's "Beer (330ml)"), a dish's `per 100 g` (Charley Noble) and an
//      add-on option's label in the picker (Hotel Bristol's 500ml / 1L water) carry the
//      US reader's figure beside the venue's words; a NZ reader's page is untouched; and
//      the ORDER LINE, built from the choice the reader made, still says 1L, with no figure.
//
// Expected strings are written out in full, worked from the ADR's definitions, not
// recomputed from menu-units.js (an oracle that is the code agrees with it by
// construction, ADR 0072): 12 in = 30.48 cm, 16 in = 40.64 cm; 8 US fl oz = 236.6 ml;
// 330 ml = 11.16 US fl oz.
//
// WHAT A GREEN RUN CANNOT TELL YOU. That the figure reads well to a person, that the
// corpus holds no other measure (tests/menu-units.test.js lists every one), or
// anything about a venue it does not open.

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  Cdp,
  Report,
  createDriver,
  exitFromError,
  launchChrome,
  startServer,
  stopChrome,
  untilPresent,
} from "./lib/browser.mjs";

const ROOT = resolve(fileURLToPath(import.meta.url), "..", "..");
const SITE = join(ROOT, "site");

const HELP = `Faves measure check — a dish's own measures, beside the menu's words.

  node tools/measure_check.mjs [options]

Serves site/ locally, launches Google Chrome headless on a throwaway profile at
390 px, and opens three menus (a pizza shop, a café with cup sizes, McDonald's)
a drinks menu, a beer section, a steakhouse and a water picker, as a New Zealand reader and as a US reader, switching the
Settings units live. Asserts the figure is BESIDE the venue's words, a dish marked
a name is untouched, a measure already in the reader's units gets nothing beside
it, and no accessible name carries the converted figure.

Options:
  --port <n>     Port for the local static server (default: an unused one).
  --headed       Show the browser window.
  --keep-profile Leave the temporary Chrome profile behind, and say where.
  --verbose      Print every step, not just the assertions.
  -h, --help     This message.

Exit status: 0 all assertions passed; 1 an assertion failed; 2 the harness itself
could not run (no Chrome, port in use, page never rendered).`;

function parseArgs(argv) {
  const opts = { port: 0, headed: false, keepProfile: false, verbose: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") return { help: true };
    else if (a === "--port") opts.port = Number(argv[++i]);
    else if (a === "--headed") opts.headed = true;
    else if (a === "--keep-profile") opts.keepProfile = true;
    else if (a === "--verbose") opts.verbose = true;
    else throw new Error(`unknown option: ${a} (try --help)`);
  }
  return opts;
}

/** Every dish heading and description on the page, whitespace-collapsed. */
const READ = `(() => {
  const t = (e) => e.textContent.replace(/\\s+/g, " ").trim();
  return {
    names: [...document.querySelectorAll(".dish .dish-name-text")].map(t),
    descs: [...document.querySelectorAll(".dish .dish-desc")].map(t),
    // Every accessible name and tooltip a control carries, for (d).
    labels: [...document.querySelectorAll("[aria-label],[title]")].map((e) => e.getAttribute("aria-label") ?? e.title),
  };
})()`;

async function run(opts) {
  const report = new Report(opts.verbose);
  const { server, port } = await startServer(opts.port, SITE);
  const profileDir = await mkdtemp(join(tmpdir(), "faves-measure-check-"));
  let chrome = null;
  let cdp = null;
  try {
    console.log("Faves measure check — a dish's own measures, beside the menu's words");
    console.log(`  profile  ${profileDir} (fresh — no service worker, no storage)`);
    chrome = await launchChrome({ profileDir, headed: opts.headed });
    cdp = await Cdp.connect(chrome.wsUrl);
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
    await cdp.send("Page.enable", {}, sessionId);
    await cdp.send("Runtime.enable", {}, sessionId);
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false }, sessionId);
    await cdp.send("Emulation.setTimezoneOverride", { timezoneId: "Pacific/Auckland" }, sessionId);

    const driver = createDriver(cdp, sessionId, (m) => report.step(m));
    const { evalPage, settle } = driver;
    const open = async (id) => {
      await cdp.send("Page.navigate", { url: `http://127.0.0.1:${port}/restaurant.html?id=${encodeURIComponent(id)}` }, sessionId);
      await untilPresent(async () => await evalPage(`!!document.querySelector(".dish .dish-name-text")`), { label: `${id}'s menu to render` });
      await settle();
    };
    // settings.set re-draws the whole menu synchronously (menu.js `reapply`), so no reload.
    const setUnits = async (word) => {
      await evalPage(`import("/js/settings.js").then((m) => { m.settings.set({ units: ${JSON.stringify(word)} }); return true; })`);
      await settle();
    };

    // --- a pizza shop: a size in INCHES in the description ---------------------------
    const PIZZA = "Home made Turkish pizza. 12 inch $18.00; 16 inch $27.00.";
    const PIZZA_NZ = "Home made Turkish pizza. 12 inch (30 cm) $18.00; 16 inch (41 cm) $27.00.";
    await open("abrakebabra");
    await setUnits("metric");
    let page = await evalPage(READ);
    report.check("a NZ reader: the pizza's sizes carry a metric figure BESIDE the venue's words", page.descs.includes(PIZZA_NZ), `${page.descs.filter((d) => d.includes("12 inch")).length} pizza description(s) with 12 inch`);
    report.check("…and taking the figures out leaves the venue's own words EXACTLY as written (beside, never instead)", page.descs.some((d) => d.replace(/ \((?:30|41) cm\)/g, "") === PIZZA), page.descs.find((d) => d.includes("12 inch")) ?? "no description");
    report.check("a NZ reader's own metric measure gets nothing beside it (a 250ml drink)", page.descs.includes("Six chicken nuggets, chips and a 250ml drink."), JSON.stringify(page.descs.find((d) => d.includes("250ml"))));
    await setUnits("imperial");
    page = await evalPage(READ);
    report.check("switching to US customary re-draws the menu live: a 12 inch pizza is the US reader's own, so nothing beside it", page.descs.includes(PIZZA), JSON.stringify(page.descs.find((d) => d.includes("12 inch"))));
    report.check("a US reader sees the metric drink with a US figure beside it (250 ml = 8½ fl oz)", page.descs.includes("Six chicken nuggets, chips and a 250ml (8½ fl oz) drink."), JSON.stringify(page.descs.find((d) => d.includes("250ml"))));

    // --- a café: cup sizes in oz in the NAME, marked fluid ----------------------------
    await open("gold-lining-cafe");
    await setUnits("metric");
    page = await evalPage(READ);
    report.check("a NZ reader: a café cup's size has its millilitres beside it (8oz = 240 ml)", page.names.includes("Huskee Keep Cup 8oz (240 ml)"), JSON.stringify(page.names.filter((n) => n.includes("Keep Cup"))));
    report.check("…as a fluid ounce, never as grams (the dish is marked fluid)", !page.names.some((n) => /Keep Cup.*\(\d+ g\)/.test(n)), JSON.stringify(page.names.filter((n) => n.includes("Keep Cup"))));
    await setUnits("imperial");
    page = await evalPage(READ);
    report.check("a US reader sees the cup exactly as the venue wrote it (8oz is their own)", page.names.includes("Huskee Keep Cup 8oz"), JSON.stringify(page.names.filter((n) => n.includes("Keep Cup"))));

    // --- McDonald's: the measure IS the name -----------------------------------------
    await open("mcdonalds");
    await setUnits("metric");
    page = await evalPage(READ);
    report.check("a NZ reader: Quarter Pounder is a name, so it stays exactly that", page.names.includes("Quarter Pounder") && page.names.includes("Double Quarter Pounder"), JSON.stringify(page.names.filter((n) => /Pounder/.test(n))));
    report.check("…and no heading on the page has been given a weight", !page.names.some((n) => /\(\d+ ?g\)/.test(n)), "");

    // --- a drinks menu: a metric measure in the NAME ---------------------------------
    await open("pizza-pomodoro");
    await setUnits("metric");
    page = await evalPage(READ);
    report.check("a NZ reader's own metric measure in a name gets nothing beside it (Coke 330ml)", page.names.includes("Coke 330ml"), JSON.stringify(page.names.filter((n) => n.includes("330ml")).slice(0, 3)));
    await setUnits("imperial");
    page = await evalPage(READ);
    report.check("a US reader sees Coke 330ml with its US figure beside it (330 ml = 11 fl oz)", page.names.includes("Coke 330ml (11 fl oz)"), JSON.stringify(page.names.filter((n) => n.includes("330ml")).slice(0, 3)));
    report.check("…and no accessible name or tooltip on the page carries a converted figure (the order is in the venue's words)", !page.labels.some((l) => /fl oz\)/.test(l ?? "")), JSON.stringify(page.labels.filter((l) => /330ml/.test(l ?? "")).slice(0, 3)));

    // --- (e) a section heading, its jump chip and its note: hei's beer section ----------
    await open("hei");
    const SECTIONS = `(() => {
      const t = (e) => e.textContent.replace(/\\s+/g, " ").trim();
      const sec = document.querySelector("#section-beer-330ml");
      return {
        heading: sec ? t(sec.querySelector(".section-title")) : null,
        notes: sec ? [...sec.querySelectorAll(".section-note")].map(t) : [],
        chips: [...document.querySelectorAll(".section-link")].map(t).filter((x) => /^Beer/.test(x)),
        anchors: [...document.querySelectorAll(".menu-section")].map((e) => e.id),
      };
    })()`;
    await setUnits("metric");
    let sec = await evalPage(SECTIONS);
    report.check("a NZ reader's section heading, chip and note are the venue's words, nothing beside them", sec.heading === "Beer (330ml)" && sec.chips.includes("Beer (330ml)") && sec.notes.includes("330ml."), JSON.stringify(sec));
    await setUnits("imperial");
    sec = await evalPage(SECTIONS);
    report.check("a US reader's heading carries the figure beside the venue's words (in a bracket, so a square one)", sec.heading === "Beer (330ml [11 fl oz])", JSON.stringify(sec.heading));
    report.check("…the jump chip reads like the heading it lands on, and the note has its figure", sec.chips.includes("Beer (330ml [11 fl oz])") && sec.notes.includes("330ml (11 fl oz)."), JSON.stringify(sec));
    report.check("…and the anchor is still the stored id, not the drawn words", sec.anchors.includes("section-beer-330ml"), JSON.stringify(sec.anchors.filter((a) => /beer/.test(a))));

    // --- (e) `per 100 g` -------------------------------------------------------------
    await open("charley-noble");
    const UNIT = `[...document.querySelectorAll(".dish-unit")].map((e) => e.textContent.replace(/\\s+/g, " ").trim())`;
    await setUnits("metric");
    let units = await evalPage(UNIT);
    report.check("a NZ reader's unit price says per 100 g and nothing more", units.includes("per 100 g") && !units.some((u) => /oz/.test(u)), JSON.stringify(units));
    await setUnits("imperial");
    units = await evalPage(UNIT);
    report.check("a US reader's says per 100 g (3½ oz): 100 g = 3.53 oz", units.includes("per 100 g (3½ oz)"), JSON.stringify(units));

    // --- (e) an add-on option's label, and the order line it must NOT reach ---------------
    await open("hotel-bristol");
    await setUnits("imperial");
    await evalPage(`localStorage.removeItem("faves.order.v1"); true`);
    await evalPage(`(() => { const li = [...document.querySelectorAll("li.dish")].find((d) => d.querySelector(".dish-name-text")?.textContent.includes("Voyage Water")); li.id = "measure-probe"; return !!li; })()`);
    await driver.click("#measure-probe .dish-addons-summary");
    const PICKER = `(() => {
      const box = document.querySelector("#measure-probe .dish-addons");
      const t = (e) => e.textContent.replace(/\\s+/g, " ").trim();
      return {
        labels: [...box.querySelectorAll(".addon-option-name")].map(t),
        values: [...box.querySelectorAll("input.addon-input")].map((i) => i.value),
      };
    })()`;
    let picker = await evalPage(PICKER);
    report.check("a US reader's picker labels carry the figure beside the venue's size (500ml (17 fl oz), 1L (34 fl oz))", picker.labels.includes("500ml (17 fl oz)") && picker.labels.includes("1L (34 fl oz)"), JSON.stringify(picker.labels));
    report.check("…and the radio's VALUE, what the choice is recorded as, is the venue's word", picker.values.includes("1L") && picker.values.includes("500ml") && !picker.values.some((v) => /fl oz/.test(v)), JSON.stringify(picker.values));
    await driver.click("#measure-probe .addon-option", "1L");
    await driver.click("#measure-probe .addon-stepper .stepper-add");
    await driver.click(".order-fab");
    await untilPresent(async () => await evalPage(`!!document.querySelector("dialog.order-sheet[open] .order-line")`), { label: "the order sheet to show the line" });
    const ORDER = `(() => {
      const sheet = document.querySelector("dialog.order-sheet");
      const stored = JSON.parse(localStorage.getItem("faves.order.v1") || "[]");
      return {
        stored: stored.flatMap((l) => (l.options || []).map((o) => o.name)),
        shown: [...sheet.querySelectorAll(".order-line")].map((e) => e.textContent.replace(/\\s+/g, " ").trim()),
      };
    })()`;
    const ordered = await evalPage(ORDER);
    report.check("the ORDER LINE keeps the venue's word: the stored choice is 1L, with no figure", ordered.stored.length === 1 && ordered.stored[0] === "1L", JSON.stringify(ordered.stored));
    report.check("…and what the order sheet SHOWS for it carries no converted figure either", ordered.shown.length > 0 && ordered.shown.some((l) => l.includes("1L")) && !ordered.shown.some((l) => /fl oz/.test(l)), JSON.stringify(ordered.shown));
    await evalPage(`document.querySelector("dialog.order-sheet")?.close(); true`);
    // The units change re-draws the whole menu, picker included, so the dish is found again.
    await setUnits("metric");
    await evalPage(`(() => { const li = [...document.querySelectorAll("li.dish")].find((d) => d.querySelector(".dish-name-text")?.textContent.includes("Voyage Water")); li.id = "measure-probe"; return !!li; })()`);
    await driver.click("#measure-probe .dish-addons-summary");
    picker = await evalPage(PICKER);
    report.check("a NZ reader's picker has the venue's sizes and nothing beside them", picker.labels.includes("500ml") && picker.labels.includes("1L") && !picker.labels.some((l) => /fl oz/.test(l)), JSON.stringify(picker.labels));

    return report.summary(SITE) ? 0 : 1;
  } finally {
    cdp?.close();
    await stopChrome(chrome?.proc);
    server.closeAllConnections?.();
    await new Promise((r) => server.close(r));
    if (opts.keepProfile) console.log(`Chrome profile kept at ${profileDir}`);
    else await rm(profileDir, { recursive: true, force: true });
  }
}

let opts;
try {
  opts = parseArgs(process.argv.slice(2));
} catch (err) {
  console.error(`error: ${err.message}`);
  process.exit(2);
}
if (opts.help) {
  console.log(HELP);
  process.exit(0);
}
try {
  process.exit(await run(opts));
} catch (err) {
  exitFromError(err);
}
