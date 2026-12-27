#!/usr/bin/env node
// Does the recipe page's ingredient list hold its shape? (ROADMAP 37l/37c/37m/37d.)
//
// WHY THIS EXISTS. Four things landed on this screen at once and every one of
// them is a LAYOUT promise — a class of promise this repo has already been
// bitten by twice, because layout is exactly what a unit test cannot see and
// what an eyeball sees only at the one width it happened to be looking at:
//
//   37l  a recipe built from parts names them, and no line is lost in the
//        regrouping. `ingredients.test.js` proves the pure function; nothing
//        proved the render, and "the h3s appeared" is not the same claim as
//        "all twelve lines are still tickable".
//   37c  REMOVED 2026-09-29 (owner: "The ingredients dont need a hide
//        feature"). What is asserted now is that NO fold exists, and that a
//        reader who folded the list under the old build still sees it.
//   37m  the two tick columns line up. The bug was 1.6em of horizontal drift
//        and a step number floating to the middle of a wrapped step. Both were
//        invisible on a one-line step, which is why they survived so long.
//   37d  two columns, but only where a second one fits and only on a long list.
//        Three guards in one CSS rule, each of which is trivially satisfiable
//        by reading the stylesheet and none of which is proven by reading it.
//   17a  scaling the ingredients. `quantity.js` is proven to 23 unit tests, but
//        the two claims that would hurt are both about the DOM: that the number
//        on screen really changed, and — the one that fails SILENTLY — that a
//        TICK survives the change. Key the tick on the rendered line instead of
//        the raw one and every box empties the moment the reader picks 2×;
//        nothing throws, nothing logs, and they have lost their place in a bowl
//        they cannot un-pour. Also that a refused line is marked in WORDS, not
//        only in colour, and that a recipe with nothing to scale is offered no
//        control at all.
//
// So everything below is MEASURED off real rectangles at explicitly-set widths.
// Nothing is inferred from `getComputedStyle`, because a property can be present
// and still not do the thing — the same lesson `filter_row_check.mjs` learned
// when a row satisfied every rule it was written to and still wrapped.
//
// HOW THE STEP NUMBER IS MEASURED, GIVEN IT IS A PSEUDO-ELEMENT. `::before` has
// no element, so `getBoundingClientRect` cannot reach it and this check would
// otherwise have had to settle for asserting `align-items: start` and hoping.
// It does not: Chrome exposes pseudo-elements as real nodes over the DevTools
// protocol (`DOM.describeNode` → `pseudoElements` → `DOM.getBoxModel`), and that
// box is the layout engine's own. So "the numeral sits beside the first line"
// is arithmetic on two real boxes — the numeral's and the tick's — not a CSS
// property read. The `align-items` value is reported alongside as a diagnostic
// only; it is never what the assertion turns on.
//
// WHAT A GREEN RUN HERE CANNOT TELL YOU:
//   1. Whether two columns actually READ better. The owner asked us to
//      "consider it" and that judgement stayed his. This can only say a second
//      column appears where the rule promises one and nowhere else.
//   2. Anything about Safari/WebKit. The whole of 37d hangs on `:has()` and CSS
//      multicol fragmentation — features whose engines differ most. This is
//      Chrome, and only Chrome.
//   3. (Was: whether the fold is remembered on a real phone. The fold is gone.)
//   4. Whether the component names are TRUE — that this pudding really has a
//      "Sauce" and that those four lines belong to it. No browser checks data
//      against a kitchen. The count is checked against the JSON, so nothing is
//      silently dropped; whether the JSON is right is a human's problem.
//   5. Whether the numeral is legible or the columns are readable at any
//      particular text size. Two sizes are swept because the `column-width`
//      guard is a claim about text size; that is a claim about layout, not
//      about reading.
//   6. 🛑 Whether a scaled quantity is RIGHT. This tool asks `quantity.js` what
//      the line should become and then checks the page agrees — so a parser
//      that is confidently wrong passes here every time, in perfect agreement
//      with itself. The defence against that is not in this file: it is the
//      round trip inside `scaleLine` (ADR 0076) plus 23 unit tests whose
//      expectations were hand-checked against the corpus. And no browser can
//      tell you whether doubling a recipe makes good food — the bake time
//      deliberately does not scale, and that is a judgement, not a bug.
//
//     node tools/recipe_check.mjs            # headless, exit 0 = pass
//     node tools/recipe_check.mjs -v         # narrate each step
//     node tools/recipe_check.mjs --help
//
// Exit status: 0 every assertion held; 1 at least one didn't; 2 the harness
// itself could not run (no Chrome, page never rendered, fixture missing).
//
// NOT PART OF THE SHIPPED SITE — dev tooling, like tools/serve.py. No npm
// install, no dependency added to site/ (ADR 0001).

import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import {
  Cdp,
  Report,
  createDriver,
  exitFromError,
  launchChrome,
  settleUntil,
  sleep,
  startServer,
  stopChrome,
  untilPresent,
} from "./lib/browser.mjs";
// The app's own slugger and its own list normaliser, so the ?dish= URLs this
// tool builds and the line counts it expects are the ones the app itself would
// produce. A second copy of either could drift and quietly test nothing.
import { slug } from "../site/js/slug.js";
import { ingredientBlocks, ingredientCount, composeRecipe, noteText as ingredientNoteText } from "../site/js/ingredients.js";
import {
  SCALES, ingredientName, scaleFor, scaleLineStatus,
  scaleKeyFor, scaleForPeople, scaleLabel, peopleRange, cleanerCounts,
} from "../site/js/quantity.js";
// …and the shopping list's own view of a recipe, for the same reason: an
// expectation hand-typed here would only prove the tool and the page agreed on
// the day it was written.
import { recipeLines } from "../site/js/shopping.js";
// …and the reader's measures (18b, ADR 0170), for the same reason.
import { convertLine } from "../site/js/cooking-units.js";
import { IMPERIAL_USAGE } from "../site/js/units.js";
// …and the measures inside a method step (18e (a), ADR 0172), for the same reason.
import { convertStep, convertStepMeasures } from "../site/js/step-units.js";
import { recipeStats } from "../site/js/recipe-stats.js";
import { ALLERGEN, TAG_LIMIT, TAG_SHOW_ALL, isChipTag, isAllergen, tagLabel, traceEntries } from "../site/js/tags.js";

const ROOT = resolve(fileURLToPath(import.meta.url), "..", "..");
const SITE = join(ROOT, "site");
const COLLECTION = "cook-at-home";

// Both widths are set explicitly, never inherited from the machine's window:
// every assertion below is a claim about ONE width, and a check whose verdict
// depends on the laptop it ran on gets switched off within a week
// (branch_check.mjs's header, and the same reason it refuses to read the clock).
const NARROW = 390; // the design target (CLAUDE.md)
// Two wide widths since ADR 0125, because there are now two wide LAYOUTS. MID
// sits between the 45rem two-column ingredient split and the 60rem side column,
// so 37d's claims are measured where 37d still governs; at 900px a 24px-text
// reader still has room for two 16rem columns and a 32px one does not, which
// is what the column-width guard needs. WIDE is the side-column layout.
const MID = 900;
const WIDE = 1280;
const HEIGHT = 844;

// The number of assertions a COMPLETE run makes. Checked at the end, so the
// summary line cannot be reached by a run that fell out of the middle: this
// repo has shipped a wall of PASS lines followed by a harness error and no
// verdict more than once (sync_check.mjs, still). Add an assertion, bump this.
const EXPECTED_ASSERTIONS = 95; // +5 2026-12-28: amounts inside the step (250/030)

const HELP = `Faves recipe-page check — verify the ingredient list's layout in a real browser.

  node tools/recipe_check.mjs [options]

Serves site/ locally, launches Google Chrome headless on a throwaway profile,
and measures the recipe page at three explicit widths and two text sizes:

  · components render as real headings and no ingredient line is lost (37l)
  · the ingredient list has no fold, even for a reader who folded it before
  · the ingredient and method tick columns share a left edge (37m)
  · a wrapped step's number sits beside its FIRST line, measured off the
    pseudo-element's own box over the DevTools protocol (37m)
  · two columns only where a second fits, and only on a list of six or more (37d)
  · the hero and side column: photo beside the title, ingredients beside the
    method, and no stat marked "est." — estimated or not (ADR 0135)
  · the shopping list: reachable and 44 px, says when it
    disagrees with the scale on screen, updates without lying about what is
    already in the trolley, and can be emptied (17e)
  · personal notes: quiet when empty, the cap is stated and enforced, a saved
    note survives a real reload, a crafted note comes back as characters never
    markup, and it belongs to whoever is browsing (17e, ADR 0131)

Fixtures are chosen from site/data/restaurants/${COLLECTION}.json at run time —
never hard-coded line numbers — and named in the output, so an edited corpus
changes what is measured rather than silently measuring nothing.

Options:
  --dish <name|slug>  Override the GROUPED fixture (default: the mixed-shape
                      recipe with the most lines). Its component assertions
                      only mean anything if that recipe is actually grouped.
  --port <n>          Port for the local static server (default: an unused one).
  --headed            Show the browser window (for watching it work).
  --keep-profile      Leave the temporary Chrome profile behind, and say where.
  -v, --verbose       Print every step, not just the assertions.
  -h, --help          This message.

Requires Google Chrome (set FAVES_CHROME to point elsewhere). No npm install —
the site ships build-less and this tool adds no dependency to it (ADR 0001).`;

// --- What one width's worth of layout looks like --------------------------

// Every number here is off a real rectangle. `cols` is the count of DISTINCT
// left edges among a list's rows: one column is one left edge, and two columns
// is two — which is a fact about where the browser put the boxes rather than a
// fact about what the stylesheet asked for.
const LAYOUT = `(() => {
  const round = (n) => +n.toFixed(2);
  const lists = [...document.querySelectorAll(".recipe-body .ingredients")].map((ul) => {
    const items = [...ul.children].filter((n) => n.tagName === "LI");
    const lefts = items.map((li) => Math.round(li.getBoundingClientRect().left));
    const heading = ul.previousElementSibling;
    return {
      lines: items.length,
      cols: new Set(lefts).size,
      lefts: [...new Set(lefts)].sort((a, b) => a - b),
      // A row with no box is a row nobody can tick, however present it is.
      allRendered: items.every((li) => {
        const r = li.getBoundingClientRect();
        return r.width > 1 && r.height > 1;
      }),
      width: Math.round(ul.getBoundingClientRect().width),
      component:
        heading && heading.classList.contains("ingredient-component")
          ? heading.textContent
          : null,
    };
  });
  const section = document.querySelector(".recipe-ingredients");
  const firstIngTick = document.querySelector(".recipe-body .ingredients .tick");
  const firstMethodTick = document.querySelector(".recipe-body .method .tick");
  return {
    lists,
    components: [...document.querySelectorAll(".ingredient-component")].map((h) => ({
      tag: h.tagName,
      text: h.textContent,
    })),
    // The tick rows the reader can actually tick, ingredients and method both.
    ticks: document.querySelectorAll(".recipe-detail-page .tick-box").length,
    ingredientTicks: document.querySelectorAll(".recipe-body .ingredients .tick-box").length,
    methodTicks: document.querySelectorAll(".recipe-body .method .tick-box").length,
    // The ingredients fold is gone (owner, 2026-09-29): no <details> or
    // <summary> anywhere in the section, and its h2 is the section's own.
    foldPresent: !!section?.querySelector("details, summary"),
    headingInSection: section?.querySelector(":scope > h2.recipe-head")?.textContent ?? null,
    ingredientsShown: [...(section?.querySelectorAll(".ingredients li") || [])]
      .every((li) => li.getBoundingClientRect().height > 1),
    ingTickLeft: firstIngTick ? round(firstIngTick.getBoundingClientRect().left) : null,
    methodTickLeft: firstMethodTick ? round(firstMethodTick.getBoundingClientRect().left) : null,
    // Every method row, with the numbers the wrap assertion needs. The scroll
    // offsets are carried because the DevTools box model reports PAGE
    // coordinates while getBoundingClientRect reports viewport ones; the two
    // are only comparable once one of them is offset.
    scrollY: window.scrollY,
    scrollX: window.scrollX,
    rootFontSize: getComputedStyle(document.documentElement).fontSize,
    docOverflow:
      document.scrollingElement.scrollWidth - document.scrollingElement.clientWidth,
    steps: [...document.querySelectorAll(".recipe-body .method > li")].map((li) => {
      const r = li.getBoundingClientRect();
      const tick = li.querySelector(".tick");
      const t = tick ? tick.getBoundingClientRect() : null;
      return {
        top: round(r.top),
        height: round(r.height),
        lineHeight: parseFloat(getComputedStyle(li).lineHeight),
        // Reported so a failure says WHY, never asserted on — a property can be
        // set and still not move anything, which is the whole reason this file
        // measures boxes.
        alignItems: getComputedStyle(li).alignItems,
        tickTop: t ? round(t.top) : null,
        // The FIRST LINE of the step's words, measured with a Range rather than
        // taken from the tick's box — they are not the same y. The .tick rule
        // carries 0.35em of top padding for its 44px target, so its box top
        // sits above the text inside it, and a numeral aligned to the box is a
        // floating above the sentence (owner, 2026-08-17: "level / centred").
        // This is the line the reader actually sees the number beside.
        textTop: (() => {
          const text = li.querySelector(".tick-text") || tick;
          if (!text) return null;
          const node = document.createTreeWalker(text, NodeFilter.SHOW_TEXT).nextNode();
          if (!node) return null;
          const range = document.createRange();
          range.selectNodeContents(node);
          const first = range.getClientRects()[0];
          return first ? round(first.top) : null;
        })(),
        textHeight: (() => {
          const text = li.querySelector(".tick-text") || tick;
          if (!text) return null;
          const node = document.createTreeWalker(text, NodeFilter.SHOW_TEXT).nextNode();
          if (!node) return null;
          const range = document.createRange();
          range.selectNodeContents(node);
          const first = range.getClientRects()[0];
          return first ? round(first.height) : null;
        })(),
      };
    }),
  };
})()`;

// --- Runner ---------------------------------------------------------------

async function run(opts) {
  const report = new Report(opts.verbose);

  const data = JSON.parse(
    await readFile(join(SITE, "data", "restaurants", `${COLLECTION}.json`), "utf8")
  );
  // COMPOSED, as data.js serves them: a recipe's parts bring their own tags
  // and trace (22e step 4), and a fixture read off the raw record would pick
  // by, and assert on, tags the page no longer shows.
  const items = (data.menu || []).flatMap((s) => s.items || []).map(composeRecipe);
  const blocksOf = (i) => ingredientBlocks(i.ingredients);
  const grouped = (i) => blocksOf(i).some((b) => b.component);
  const byLines = (a, b) => ingredientCount(b.ingredients) - ingredientCount(a.ingredients);

  // Fixtures are DERIVED, never named: the corpus is edited constantly and a
  // check pinned to "Chocolate Self-Saucing Pudding" starts measuring something
  // else the first time a recipe gains a line. Each is printed below.
  //
  // The grouped one wants the harder shape — loose lines AND a component — plus
  // a method to align against, plus one list of six or more and one under six,
  // so 37d's rule and its counter-example are proven on ONE page where nothing
  // but the line count differs between them.
  const groupFixture = opts.dish
    ? items.find((i) => i.name === opts.dish || slug(i.name) === slug(opts.dish))
    : [...items]
        .filter(
          (i) =>
            grouped(i) &&
            blocksOf(i).some((b) => !b.component) &&
            (i.steps || []).length > 0 &&
            blocksOf(i).some((b) => b.lines.length >= 6) &&
            blocksOf(i).some((b) => b.lines.length < 6)
        )
        .sort(byLines)[0];
  if (!groupFixture) throw new Error(`no grouped recipe fixture in ${COLLECTION}`);

  // The contrast case for 37l: no components at all, and still a list.
  const flatFixture = [...items]
    .filter((i) => !grouped(i) && ingredientCount(i.ingredients) >= 6 && (i.steps || []).length)
    .sort(byLines)[0];
  if (!flatFixture) throw new Error(`no ungrouped recipe fixture in ${COLLECTION}`);

  // The contrast case for 37d: a whole recipe too short to columnise.
  const shortFixture = [...items]
    .filter((i) => !grouped(i) && ingredientCount(i.ingredients) > 0)
    .sort((a, b) => ingredientCount(a.ingredients) - ingredientCount(b.ingredients))
    .filter((i) => ingredientCount(i.ingredients) < 6)[0];
  if (!shortFixture) throw new Error(`no short-list recipe fixture in ${COLLECTION}`);

  // 17a's fixtures, derived the same way. `statuses` is the module's own verdict
  // on a recipe, so the tool and the page can never disagree about what SHOULD
  // happen — only about whether it did.
  const statuses = (i, key) =>
    ingredientBlocks(i.ingredients)
      .flatMap((b) => b.lines)
      .map((l) => scaleLineStatus(l.text, scaleFor(key)).status);
  const count = (i, key, want) => statuses(i, key).filter((s) => s === want).length;

  // Something to double, and a first line that actually moves — the tick-survival
  // assertion reads line one, so a fixture whose first line is "Pinch of salt"
  // would pass it while proving nothing.
  const scaleFixture = [...items]
    .filter((i) => statuses(i, "double")[0] === "scaled" && count(i, "double", "scaled") >= 3)
    .sort(byLines)[0];
  if (!scaleFixture) throw new Error(`no scalable recipe fixture in ${COLLECTION}`);

  // The half-scaled state: some lines scale and at least one is refused. This is
  // the shape 17a's safety argument is about, so a corpus that stopped
  // containing one would make the marking assertions vacuous.
  const blockedFixture = [...items]
    .filter((i) => count(i, "half", "blocked") >= 1 && count(i, "half", "scaled") >= 1)
    .sort((a, b) => count(b, "half", "blocked") - count(a, "half", "blocked"))[0];
  if (!blockedFixture) throw new Error(`no partly-scalable recipe fixture in ${COLLECTION}`);

  // 17e's fixture: a recipe with lines that DO move at 2× and at least one that
  // does not. Both halves are load-bearing — the tick assertion needs one line
  // whose amount changes (its tick must die) and one whose amount does not (its
  // tick must live), and a fixture with only the first would let a store that
  // drops every tick on update pass.
  const shopFixture = [...items]
    .filter(
      (i) =>
        count(i, "double", "scaled") >= 2 && statuses(i, "double").some((s) => s !== "scaled")
    )
    .sort(byLines)[0];
  if (!shopFixture) throw new Error(`no part-scalable recipe fixture in ${COLLECTION} for 17e`);

  // 18b's fixtures. The first line has to scale at 2× AND read differently on US
  // measures: the tick assertions read line one, and a first line that is
  // "Pinch of salt" (or "2 tbsp", which a US spoon leaves alone) would pass them
  // while proving nothing. The second is a recipe the converter must MARK.
  const usLine = (text) => convertLine(text, IMPERIAL_USAGE);
  const firstLineOf = (i) => ingredientBlocks(i.ingredients).flatMap((b) => b.lines)[0];
  const unitsFixture = [...items]
    .filter((i) => {
      const first = firstLineOf(i);
      if (!first || scaleLineStatus(first.text, scaleFor("double")).status !== "scaled") return false;
      const doubled = scaleLineStatus(first.text, scaleFor("double")).text;
      return usLine(first.text).text !== first.text && usLine(doubled).text !== doubled;
    })
    .sort(byLines)[0];
  if (!unitsFixture) throw new Error(`no US-convertible recipe fixture in ${COLLECTION} for 18b`);
  // 18e (a)'s fixture: a recipe whose method names a tin or a thickness, so a US
  // reader's step READS differently. The one with the most such steps, so a
  // step-level slip cannot hide behind the single step that happens to be fine.
  const stepChanges = (i) => (i.steps || []).filter((st) => convertStepMeasures(st, IMPERIAL_USAGE) !== st).length;
  // A TIN first (a step that now says "-inch"), then the most changed steps.
  const stepScore = (i) =>
    stepChanges(i) + ((i.steps || []).some((st) => /-inch\b/.test(convertStepMeasures(st, IMPERIAL_USAGE))) ? 1000 : 0);
  const stepsFixture = [...items].sort((a, b) => stepScore(b) - stepScore(a))[0];
  if (!stepsFixture || !stepChanges(stepsFixture)) throw new Error(`no recipe in ${COLLECTION} has a step with a measure for 18e (a)`);
  const unconvertedIn = (i) =>
    ingredientBlocks(i.ingredients).flatMap((b) => b.lines)
      .filter((l) => usLine(l.text).status === "unconverted").length;
  const unconvertedFixture = [...items]
    .filter((i) => unconvertedIn(i) >= 1 && ingredientCount(i.ingredients) >= 4)
    .sort(byLines)[0];
  if (!unconvertedFixture) throw new Error(`no recipe with a line the US converter refuses in ${COLLECTION}`);

  // The counter-example: nothing to scale at all. May legitimately not exist —
  // handled at the assertion rather than thrown here, so its absence is
  // reported as unproven instead of aborting a run that is otherwise complete.
  const unscalableFixture = [...items].find(
    (i) => ingredientCount(i.ingredients) > 0 && count(i, "double", "scaled") === 0
  );

  // ADR 0125's fixtures. A recipe WITH a photo (the hero's two-column claim is
  // only testable on one), and the grouped fixture as the no-photo control —
  // asserted to have none, so a photo added to it later fails loudly rather
  // than quietly turning the control into a second copy of the case.
  const photoFixture = items.find((i) => i.image);
  const estimatedFixture = items.find((i) => !i.image && recipeStats(i).some((c) => c.estimated));

  const { server, port } = await startServer(opts.port, SITE);
  const profileDir = await mkdtemp(join(tmpdir(), "faves-recipe-check-"));
  let chrome = null;
  let cdp = null;

  try {
    const base = `http://127.0.0.1:${port}`;
    const url = (item) => `${base}/recipe.html?id=${COLLECTION}&dish=${slug(item.name)}`;
    console.log("Faves recipe-page check — ROADMAP 37l / 37c / 37m / 37d");
    console.log(`  grouped  ${groupFixture.name} (${ingredientCount(groupFixture.ingredients)} lines,` +
      ` ${blocksOf(groupFixture).filter((b) => b.component).length} component(s))`);
    console.log(`  flat     ${flatFixture.name} (${ingredientCount(flatFixture.ingredients)} lines, no components)`);
    console.log(`  short    ${shortFixture.name} (${ingredientCount(shortFixture.ingredients)} lines)`);
    console.log(`  scaling  ${scaleFixture.name} (${count(scaleFixture, "double", "scaled")} scale at 2×)`);
    console.log(`  blocked  ${blockedFixture.name} (${count(blockedFixture, "half", "blocked")} refused at ½×,` +
      ` ${count(blockedFixture, "half", "scaled")} scaled)`);
    console.log(`  units    ${unitsFixture.name} (first line “${firstLineOf(unitsFixture).text}” → ` +
      `“${usLine(firstLineOf(unitsFixture).text).text}” on US measures)`);
    console.log(`  refused  ${unconvertedFixture.name} (${unconvertedIn(unconvertedFixture)} line(s) with no US spelling)`);
    console.log(`  none     ${unscalableFixture ? unscalableFixture.name : "— no fixture in corpus"}`);
    console.log(`  widths   ${NARROW}px, ${MID}px and ${WIDE}px, set explicitly`);
    console.log(`  profile  ${profileDir} (fresh — no service worker, no storage)\n`);

    chrome = await launchChrome({ profileDir, headed: opts.headed, width: NARROW, height: HEIGHT });
    cdp = await Cdp.connect(chrome.wsUrl);
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });

    const thrown = [];
    cdp.on("Runtime.exceptionThrown", (p) => {
      thrown.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || "?");
    });

    await cdp.send("Page.enable", {}, sessionId);
    await cdp.send("Runtime.enable", {}, sessionId);
    // The DOM domain is what makes the pseudo-element measurable at all.
    await cdp.send("DOM.enable", {}, sessionId);
    // New Zealand, pinned. The default units setting is "local" and resolves from
    // the device's timezone, so on a US runner every quantity below would arrive
    // in cups and ounces and the scaler-only expectations would fail for a reason
    // that is nothing to do with the page (ADR 0170). Section 9b moves it on
    // purpose, and puts it back.
    const setZone = (timezoneId) =>
      cdp.send("Emulation.setTimezoneOverride", { timezoneId }, sessionId);
    await setZone("Pacific/Auckland");

    const driver = createDriver(cdp, sessionId, (m) => report.step(m));
    const { evalPage, settle, click, press } = driver;
    const layout = () => evalPage(LAYOUT);

    const size = async (width) => {
      await cdp.send(
        "Emulation.setDeviceMetricsOverride",
        { width, height: HEIGHT, deviceScaleFactor: 1, mobile: false },
        sessionId
      );
      await sleep(150); // give the media query and any resize listener a task
      await settle();
    };
    const goto = async (target, waitFor = ".recipe-body .ingredients .tick") => {
      await cdp.send("Page.navigate", { url: target }, sessionId);
      await untilPresent(
        async () => await evalPage(`!!document.querySelector(${JSON.stringify(waitFor)})`),
        { label: `${waitFor} on ${target}` }
      );
      await settle();
    };
    // Text size is emulated by overriding the root font-size rather than by
    // Chrome's own zoom, because 37d's `column-width` guard is a claim about
    // REM-sized columns in a pixel-sized container — zoom scales both and would
    // prove nothing. Media-query `rem` stays pegged to the initial 16px by
    // spec, so the breakpoint does not move underneath the measurement.
    const rootFont = async (px) => {
      await evalPage(`(() => {
        let s = document.getElementById("__recipe_check_text_size");
        if (!s) {
          s = document.createElement("style");
          s.id = "__recipe_check_text_size";
          document.head.append(s);
        }
        s.textContent = "html{font-size:${px}px}";
      })()`);
      await sleep(150);
      await settle();
    };

    /**
     * The real box of an element's `::before`, straight out of the layout
     * engine. Returned in PAGE coordinates, which is what the protocol reports.
     * null when the element has no `::before` at all — a distinction the caller
     * has to make, because "no numeral" and "numeral in the wrong place" are
     * different failures.
     */
    const beforeBox = async (selector, index) => {
      const { root } = await cdp.send("DOM.getDocument", { depth: 1 }, sessionId);
      const { nodeIds } = await cdp.send(
        "DOM.querySelectorAll",
        { nodeId: root.nodeId, selector },
        sessionId
      );
      const nodeId = nodeIds[index];
      if (nodeId == null) return null;
      const { node } = await cdp.send("DOM.describeNode", { nodeId, depth: 1 }, sessionId);
      const pseudo = (node.pseudoElements || []).find((p) => p.pseudoType === "before");
      if (!pseudo) return null;
      const { model } = await cdp.send("DOM.getBoxModel", { nodeId: pseudo.nodeId }, sessionId);
      const [x1, y1, , , , y3] = model.content;
      return { left: x1, top: y1, bottom: y3, width: model.width, height: model.height };
    };

    // --- 1. Components render, and nothing is lost (37l) ------------------
    await size(NARROW);
    await goto(url(groupFixture));
    const g = await layout();
    const gBlocks = blocksOf(groupFixture);
    const named = gBlocks.filter((b) => b.component);
    report.check(
      "a grouped recipe names each component as a real h3 heading, in the recipe's order",
      g.components.length === named.length &&
        g.components.every((h) => h.tag === "H3") &&
        g.components.map((h) => h.text).join("|") === named.map((b) => b.component).join("|"),
      `rendered [${g.components.map((h) => `${h.tag} “${h.text}”`).join(", ")}] for ` +
        `[${named.map((b) => b.component).join(", ")}]`
    );
    report.check(
      "every ingredient line in the JSON is still a tickable row — groups flattened, none lost",
      g.ingredientTicks === ingredientCount(groupFixture.ingredients) &&
        g.lists.reduce((n, l) => n + l.lines, 0) === ingredientCount(groupFixture.ingredients) &&
        g.lists.every((l) => l.allRendered),
      `${g.ingredientTicks} tick boxes across ${g.lists.length} lists ` +
        `(${g.lists.map((l) => l.lines).join("+")}) for ${ingredientCount(groupFixture.ingredients)} JSON lines`
    );
    report.check(
      "…and the method is still every step, so the regrouping touched only the ingredients",
      g.methodTicks === (groupFixture.steps || []).length,
      `${g.methodTicks} step rows for ${(groupFixture.steps || []).length} steps`
    );

    await goto(url(flatFixture));
    const f = await layout();
    report.check(
      "an ungrouped recipe gets NO component heading at all, and still renders its list",
      f.components.length === 0 &&
        f.lists.length === 1 &&
        f.ingredientTicks === ingredientCount(flatFixture.ingredients) &&
        f.lists[0].allRendered,
      `“${flatFixture.name}”: ${f.components.length} headings, ` +
        `${f.ingredientTicks} of ${ingredientCount(flatFixture.ingredients)} lines in ${f.lists.length} list`
    );

    // --- 2. No fold (owner, 2026-09-29; 37c's fold removed) ---------------
    // "The ingredients dont need a hide feature." The dangerous reader is the
    // one who FOLDED it under the old build: `ingredientsFolded: true` is still
    // in their storage, and a leftover read of it would hide the list with no
    // control left to open it. So that exact state is planted and a real page
    // load made out of it — a re-render would not read storage at all.
    await goto(url(groupFixture));
    await evalPage(`(() => {
      const k = "faves.p.default.settings.v1";
      const cur = JSON.parse(localStorage.getItem(k) || "{}");
      localStorage.setItem(k, JSON.stringify({ ...cur, ingredientsFolded: true }));
    })()`);
    await goto(url(groupFixture));
    const nofold = await layout();
    report.check(
      "the ingredient list has NO fold, and a reader who folded it under the old build still sees every line",
      nofold.foldPresent === false && nofold.headingInSection === "Ingredients" && nofold.ingredientsShown &&
        nofold.ingredientTicks === ingredientCount(groupFixture.ingredients),
      `fold=${nofold.foldPresent} h2=${JSON.stringify(nofold.headingInSection)} shown=${nofold.ingredientsShown} ` +
        `${nofold.ingredientTicks} of ${ingredientCount(groupFixture.ingredients)} lines`
    );
    await evalPage(`(() => {
      const k = "faves.p.default.settings.v1";
      const cur = JSON.parse(localStorage.getItem(k) || "{}");
      delete cur.ingredientsFolded;
      localStorage.setItem(k, JSON.stringify(cur));
    })()`);

    // --- 3. The two tick columns share a left edge (37m, horizontal) ------
    // Measured at BOTH widths. The gutter is the fix; a gutter that only
    // survives at the width someone happened to look at is not a fix.
    // NARROW and MID, not WIDE: from 60rem the ingredients stand in a column
    // BESIDE the method (ADR 0125), so a shared left edge is no longer the
    // promise there — the side-column assertions in section 9 are.
    for (const width of [NARROW, MID]) {
      await size(width);
      const s = await layout();
      const gap = Math.abs(s.ingTickLeft - s.methodTickLeft);
      report.check(
        `${width}px: the ingredient ticks and the method ticks share one left edge`,
        s.ingTickLeft != null && s.methodTickLeft != null && gap <= 1,
        `ingredients ${s.ingTickLeft}px vs method ${s.methodTickLeft}px — ${gap.toFixed(2)}px apart`
      );
    }

    // --- 4. A wrapped step's number sits beside its FIRST line (37m) ------
    await size(NARROW);
    const m = await layout();
    // "Wrapped" is measured, never assumed: a step that happens to fit on one
    // line at this width would make every assertion below trivially true, which
    // is precisely how the bug survived. The tallest row is picked because it is
    // the one where a centred numeral is furthest from where it belongs.
    const tallest = m.steps.reduce((a, b) => (b.height > a.height ? b : a), m.steps[0]);
    const idx = m.steps.indexOf(tallest);
    const lines = tallest.height / tallest.lineHeight;
    report.check(
      `${NARROW}px: at least one method step really does wrap — without that the rest proves nothing`,
      lines >= 1.6,
      `step ${idx + 1} is ${tallest.height}px tall on a ${tallest.lineHeight}px line ` +
        `(≈${lines.toFixed(1)} lines) of “${groupFixture.name}”`
    );

    const numeral = await beforeBox(".recipe-body .method > li", idx);
    // Page coordinates from the protocol; viewport ones from the page. Offset
    // one by the scroll so the two are the same origin.
    const tickTopPage = tallest.tickTop + m.scrollY;
    const textTopPage = tallest.textTop + m.scrollY;
    const rowTopPage = tallest.top + m.scrollY;
    const rowCentre = rowTopPage + tallest.height / 2;
    // 🚩 This used to compare the numeral against the TICK'S BOX, and passed at
    // 0.00px while the number sat visibly above the words on every step — the
    // owner reported it as "not aligned … level / centred" on 2026-08-17. The
    // box was never the thing: `.tick` has `padding: 0.35em 0`, so its box top
    // is 5.6px above the first line of text it contains, and a check anchored
    // to it certified the gap it existed to catch. It is anchored to the first
    // line of the STEP'S OWN WORDS now — the only y a reader can see.
    // Compared MIDLINE to MIDLINE, not top to top, and that is not a fudge: the
    // numeral's box from the protocol is its LINE box (leading included), while
    // a Range over the words hands back the tight INLINE box (no leading). Two
    // boxes of different heights have different tops even when the type on them
    // is perfectly level, so tops would fail a page that is right and pass one
    // that is wrong. Their centres are the thing the eye is actually judging —
    // "level / centred", in the owner's words.
    const numeralMid = numeral ? numeral.top + numeral.height / 2 : null;
    const textMid = tallest.textTop != null ? textTopPage + tallest.textHeight / 2 : null;
    report.check(
      `${NARROW}px: the step number sits level with the FIRST LINE OF TEXT, not with the tick's box`,
      numeralMid != null && textMid != null && Math.abs(numeralMid - textMid) <= 2,
      numeralMid != null && textMid != null
        ? `numeral midline ${numeralMid.toFixed(1)}px vs first-line midline ${textMid.toFixed(1)}px ` +
          `(${Math.abs(numeralMid - textMid).toFixed(1)}px apart) · the tick's BOX top ` +
          `${tickTopPage.toFixed(1)}px is ${Math.abs(textTopPage - tickTopPage).toFixed(1)}px above ` +
          `the words it holds, which is the gap this used to certify; ` +
          `align-items: ${tallest.alignItems}`
        : "no ::before box on that step — the numeral is not being rendered at all"
    );
    // The half that names the ACTUAL bug: centred, the numeral lands in the
    // middle of a paragraph. On a wrapped row the top and the centre are far
    // apart, so this is a real second assertion rather than a restatement.
    report.check(
      `${NARROW}px: …and nowhere near the vertical centre of a step that runs to ${Math.round(lines)} lines`,
      numeral != null &&
        Math.abs(numeral.top - rowCentre) > tallest.lineHeight,
      numeral
        ? `::before top ${numeral.top.toFixed(1)}px, row centre ${rowCentre.toFixed(1)}px — ` +
          `${Math.abs(numeral.top - rowCentre).toFixed(1)}px apart, on a ${tallest.lineHeight}px line`
        : "no ::before box to place"
    );
    // The numeral must also be INSIDE the 1.6em gutter it was given, or "beside
    // the first line" would be true of a number sitting on top of the words.
    const tickLeftPage = m.methodTickLeft + m.scrollX;
    report.check(
      `${NARROW}px: the numeral stays in its own gutter, left of the tick column`,
      numeral != null && numeral.left + numeral.width <= tickLeftPage + 1 && numeral.width > 0,
      numeral
        ? `::before spans ${numeral.left.toFixed(1)}–${(numeral.left + numeral.width).toFixed(1)}px, ` +
          `tick column starts at ${tickLeftPage.toFixed(1)}px`
        : "no ::before box"
    );

    // --- 5. Two columns only when there is room, and only on a long list (37d)
    // The grouped fixture carries both cases on ONE page — a long list and a
    // short one, in the same container, at the same width, with nothing but the
    // line count between them. That is what makes the short one a control
    // rather than a coincidence.
    const long = (s) => s.lists.reduce((a, b) => (b.lines > a.lines ? b : a), s.lists[0]);
    const short = (s) => s.lists.reduce((a, b) => (b.lines < a.lines ? b : a), s.lists[0]);

    await size(NARROW);
    const narrow = await layout();
    report.check(
      `${NARROW}px: every ingredient list is ONE column — a phone is left alone`,
      narrow.lists.every((l) => l.cols === 1) && narrow.docOverflow <= 0,
      narrow.lists.map((l) => `${l.lines} lines → ${l.cols} column(s) at x=${l.lefts.join("/")}`).join(" | ") +
        ` · document overflow ${narrow.docOverflow}px`
    );

    await size(MID);
    const wide = await layout();
    const wideLong = long(wide);
    const wideShort = short(wide);
    report.check(
      `${MID}px: a list of six or more splits into two columns`,
      wideLong.lines >= 6 && wideLong.cols === 2,
      `${wideLong.lines} lines → ${wideLong.cols} column(s) at x=${wideLong.lefts.join("/")} ` +
        `in a ${wideLong.width}px list`
    );
    report.check(
      `${MID}px: …while a list of under six stays one column, in the same container`,
      wideShort.lines < 6 && wideShort.cols === 1,
      `“${wideShort.component ?? "(unnamed)"}”: ${wideShort.lines} lines → ${wideShort.cols} column(s) ` +
        `at x=${wideShort.lefts.join("/")} in a ${wideShort.width}px list`
    );

    // A whole recipe under six lines, so the control is not just a component of
    // a grouped one — a rule that only ever fires on the second block of a
    // grouped recipe would pass the assertion above and still be wrong.
    await goto(url(shortFixture));
    await size(MID);
    const shortWide = await layout();
    report.check(
      `${MID}px: a whole recipe with a short list stays one column too`,
      shortWide.lists.length === 1 &&
        shortWide.lists[0].lines < 6 &&
        shortWide.lists[0].cols === 1,
      `“${shortFixture.name}”: ${shortWide.lists[0].lines} lines → ${shortWide.lists[0].cols} column(s) ` +
        `in a ${shortWide.lists[0].width}px list`
    );

    // The `column-width` guard, which is the half of 37d that a fixed
    // `column-count` would have failed silently: at 32px text a 16rem column is
    // 512px, two of them no longer fit the container, and the reader must get
    // ONE column back rather than two columns of four characters. Same width,
    // same list, only the text size moved.
    await goto(url(groupFixture));
    await size(MID);
    await rootFont(24);
    const big = await layout();
    report.check(
      `${MID}px at 24px text: two columns still fit, so the reader still gets them`,
      long(big).cols === 2,
      `root ${big.rootFontSize}: ${long(big).lines} lines → ${long(big).cols} column(s) ` +
        `in a ${long(big).width}px list`
    );
    await rootFont(32);
    const huge = await layout();
    report.check(
      `${MID}px at 32px text: a second column no longer fits, so the list goes back to one`,
      long(huge).cols === 1 && huge.docOverflow <= 0,
      `root ${huge.rootFontSize}: ${long(huge).lines} lines → ${long(huge).cols} column(s) ` +
        `in a ${long(huge).width}px list · document overflow ${huge.docOverflow}px`
    );

    // --- 6. Scaling the ingredients (17a, ADR 0076) -----------------------
    //
    // Everything here is a claim a unit test cannot reach. `quantity.js` is
    // proven to 23 tests, but "the number on screen changed" and above all
    // "the TICK survived the number changing" are facts about the DOM, and the
    // tick is the one that would fail silently: a reader who ticks the flour at
    // 1×, switches to 2× and finds it unticked has lost their place in a bowl
    // they cannot un-pour.
    await rootFont(16);
    await size(NARROW);
    await goto(url(scaleFixture));

    const scaleUi = await evalPage(`(() => {
      const btns = [...document.querySelectorAll(".scale-row .scale-btn")];
      return {
        n: btns.length,
        labels: btns.map((b) => b.textContent),
        on: btns.filter((b) => b.getAttribute("aria-checked") === "true").map((b) => b.textContent),
        minH: Math.min(...btns.map((b) => Math.round(b.getBoundingClientRect().height))),
        role: document.querySelector(".scale-row")?.getAttribute("role") || null,
      };
    })()`);
    report.check(
      "the scale picker offers the four scales, with 1× selected to begin with",
      scaleUi.n === SCALES.length && scaleUi.on.length === 1 && scaleUi.on[0] === "1×" &&
        scaleUi.role === "radiogroup",
      `${scaleUi.n} buttons ${scaleUi.labels.join(" ")} · on=${scaleUi.on.join(",")} · role=${scaleUi.role}`
    );
    // Directly above a column of tick boxes, so a mistap rescales a recipe
    // someone is halfway through measuring (CLAUDE.md: every target ≥ 44px).
    report.check(
      "every scale button clears the 44px tap target",
      scaleUi.minH >= 44,
      `shortest button ${scaleUi.minH}px`
    );

    // Tick the first line, THEN scale. The expected text comes from the same
    // module the page uses — an independently hand-written expectation here
    // would only prove the two agreed on the day it was typed.
    const firstLine = ingredientBlocks(scaleFixture.ingredients).flatMap((b) => b.lines)[0];
    const doubled = scaleLineStatus(firstLine.text, scaleFor("double")).text;
    await click(".recipe-body .ingredients .tick-box");
    await click(".scale-row .scale-btn:nth-child(3)"); // 2×
    await settle();
    const after = await evalPage(`(() => {
      const box = document.querySelector(".recipe-body .ingredients .tick-box");
      return {
        text: document.querySelector(".recipe-body .ingredients .tick-text")?.textContent ?? null,
        ticked: !!box?.checked,
        on: [...document.querySelectorAll(".scale-row .scale-btn")]
          .filter((b) => b.getAttribute("aria-checked") === "true").map((b) => b.textContent),
      };
    })()`);
    report.check(
      "picking 2× actually doubles the first line on screen",
      after.text === doubled && after.on[0] === "2×",
      `“${firstLine.text}” → “${after.text}” (expected “${doubled}”) · selected ${after.on.join(",")}`
    );
    // 🔑 THE ONE THAT MATTERS. `line.key` stays the raw text so the tick hashes
    // something that never moves (checklist.js: "HASH THE DATA, NEVER THE
    // RENDER"). Key on the rendered text instead and this box comes back empty.
    report.check(
      "a tick made at 1× is STILL TICKED after the recipe is scaled",
      after.ticked === true,
      `checkbox checked=${after.ticked} after 1× → 2×`
    );

    // The method is a sequence (owner, 2026-09-28): ticking step 3 ticks 1 and
    // 2, and unticking step 2 unticks everything after it. The wiring is what
    // this proves — stepCascade's own rule is unit-tested in checklist.test.js.
    const methodTicks = () => evalPage(`[...document.querySelectorAll(
      ".recipe-body .method .tick-box")].map((b) => b.checked)`);
    const before = await methodTicks();
    await click(".recipe-body .method li:nth-child(3) .tick-box");
    const down = await methodTicks();
    report.check(
      "ticking method step 3 ticks steps 1 and 2 as well, and nothing after it",
      before.length >= 4 && before.every((c) => !c) &&
        down.slice(0, 3).every(Boolean) && down.slice(3).every((c) => !c),
      `${before.length} steps · before ${JSON.stringify(before)} · after ${JSON.stringify(down)}`
    );
    await click(".recipe-body .method li:nth-child(2) .tick-box");
    const up = await methodTicks();
    report.check(
      "…and unticking step 2 unticks every step after it, leaving step 1",
      up[0] === true && up.slice(1).every((c) => !c),
      JSON.stringify(up)
    );

    // A line the scaler refused, inside a recipe where other lines DID scale —
    // the half-scaled state, which is the whole safety problem 17a introduces.
    await goto(url(blockedFixture));
    await click(".scale-row .scale-btn:nth-child(1)"); // ½×
    await settle();
    const marks = await evalPage(`(() => ({
      marked: document.querySelectorAll(".recipe-body .ingredients li.is-unscaled").length,
      words: [...document.querySelectorAll(".scale-mark")].map((s) => s.textContent),
      note: document.querySelector(".scale-note")?.textContent ?? null,
    }))()`);
    const expectBlocked = ingredientBlocks(blockedFixture.ingredients)
      .flatMap((b) => b.lines)
      .filter((l) => scaleLineStatus(l.text, scaleFor("half")).status === "blocked").length;
    report.check(
      "every line the scaler refused is marked, and the count matches the module",
      marks.marked === expectBlocked && expectBlocked > 0,
      `${marks.marked} marked on screen · ${expectBlocked} blocked by quantity.js`
    );
    // Colour is not a carrier of meaning on its own (WCAG 1.4.1), and a reader
    // needs to know WHY the line disagrees with the scale they just chose.
    report.check(
      "the refusal is carried in WORDS, not only in colour",
      marks.words.length === expectBlocked && marks.words.every((w) => /\S/.test(w)) &&
        (marks.note || "").includes("cannot be scaled"),
      `${marks.words.length} in-line marks · note: ${marks.note ? `“${marks.note}”` : "MISSING"}`
    );

    // The counter-example: a recipe whose every line is "Garlic" or "Herbs" has
    // nothing to scale, and a control that changes nothing on screen reads as
    // broken rather than as honest. Skipped, loudly, if the corpus has none.
    if (unscalableFixture) {
      await goto(url(unscalableFixture));
      const nonePicker = await evalPage(`document.querySelectorAll(".scale-row").length`);
      report.check(
        "a recipe with nothing to scale is offered NO picker",
        nonePicker === 0,
        `“${unscalableFixture.name}”: ${nonePicker} picker(s)`
      );
    } else {
      report.check(
        "a recipe with nothing to scale is offered NO picker",
        false,
        "NO FIXTURE — the corpus no longer holds a recipe with zero scalable lines, " +
          "so this assertion is unproven rather than passing"
      );
    }

    // --- 6b. "Serve N people" and "Makes" (17a, ADR 0162) ------------------
    //
    // Everything here is a claim about a LIVE page that a unit test cannot see:
    // the page rebuilds itself on every change, so a button the reader pressed
    // is destroyed under their finger (focus), a tick is keyed on text that
    // moves (survival), and the scale has to reach a second screen (cook mode).
    // Fixtures are derived from the corpus, and the expected numbers come from
    // quantity.js - the module the page uses - never hand-typed.
    const hasServes = (i) => Number.isInteger(i.serves) && i.serves > 0;
    const isEst = (i) => (i.estimated || []).includes("serves");
    const peopleFixture = [...items]
      .filter((i) => hasServes(i) && i.serves <= 8 && statuses(i, "double")[0] === "scaled" &&
        count(i, "double", "scaled") >= 3)
      .sort((a, b) => a.serves - b.serves || byLines(a, b))[0];
    if (!peopleFixture) throw new Error(`no recipe with serves and scalable lines in ${COLLECTION}`);
    const yieldFixture = [...items]
      .filter((i) => hasServes(i) && typeof i.yield === "string" && count(i, "double", "scaled") >= 1)
      .sort(byLines)[0];
    if (!yieldFixture) throw new Error(`no recipe with a yield and scalable lines in ${COLLECTION}`);
    const noServes = [...items].find((i) => !hasServes(i));
    const estFixture = [...items].find((i) => hasServes(i) && isEst(i) && count(i, "double", "scaled") >= 1);
    const statedFixture = [...items].find((i) => hasServes(i) && !isEst(i) && count(i, "double", "scaled") >= 1);
    const n0 = peopleFixture.serves;
    const range = peopleRange(n0);
    const people = (sel = "") => `.people-picker ${sel}`.trim();
    const firstRaw = ingredientBlocks(peopleFixture.ingredients).flatMap((b) => b.lines)[0].text;
    const keyFor = (n) => scaleKeyFor(scaleForPeople(n0, n));
    const textAt = (n) => scaleLineStatus(firstRaw, scaleFor(keyFor(n))).text;
    const pageNow = () => evalPage(`(() => {
      const a = document.activeElement;
      return {
        count: document.querySelector(".people-count")?.textContent ?? null,
        first: document.querySelector(".recipe-body .ingredients .tick-text")?.textContent ?? null,
        stat: document.querySelector('[data-stat="serves"] .recipe-stat-value')?.textContent ?? null,
        ticked: !!document.querySelector(".recipe-body .ingredients .tick-box")?.checked,
        focus: a ? (a.getAttribute("data-people") || a.getAttribute("data-scale") || a.tagName) : null,
        on: [...document.querySelectorAll(".scale-row .scale-btn")]
          .filter((b) => b.getAttribute("aria-checked") === "true").map((b) => b.textContent),
        said: [...document.querySelectorAll('body > [role="status"]')].map((n) => n.textContent).join("|"),
      };
    })()`);

    await rootFont(16);
    await size(NARROW);
    await goto(url(peopleFixture));
    const pk = await evalPage(`(() => {
      const row = document.querySelector(".people-row");
      const btns = [...document.querySelectorAll(".people-btn")];
      const labelledBy = row?.getAttribute("aria-labelledby");
      return {
        role: row?.getAttribute("role") || null,
        name: labelledBy ? document.getElementById(labelledBy)?.textContent : null,
        n: btns.length,
        minH: Math.min(...btns.map((b) => Math.round(b.getBoundingClientRect().height))),
        minW: Math.min(...btns.map((b) => Math.round(b.getBoundingClientRect().width))),
        names: btns.map((b) => b.getAttribute("aria-label")),
        count: document.querySelector(".people-count")?.textContent ?? null,
        basis: document.querySelector(".people-basis")?.textContent ?? null,
      };
    })()`);
    report.check(
      "“Serve N people” is a labelled group of two 44px buttons around the recipe's own count",
      pk.role === "group" && pk.name === "Serve" && pk.n === 2 && pk.minH >= 44 && pk.minW >= 44 &&
        pk.count === String(n0) && pk.names.every((x) => /people/i.test(x || "")),
      `“${peopleFixture.name}”: role=${pk.role} · label=${pk.name} · ${pk.n} buttons ≥ ${pk.minW}×${pk.minH}px · count ${pk.count} (serves ${n0}) · names ${JSON.stringify(pk.names)}`
    );

    // Tick FIRST, then step the people count: the tick is keyed on the raw line.
    await click(".recipe-body .ingredients .tick-box");
    await click(people('.people-btn[data-people="more"]'));
    await sleep(250); // the announcement is deferred a beat so a re-announce is heard
    const up1 = await pageNow();
    report.check(
      "pressing + serves one more person: the count, the Serves stat and the first line all move",
      up1.count === String(n0 + 1) && up1.stat === String(n0 + 1) &&
        up1.first === textAt(n0 + 1) && up1.first !== firstRaw,
      `count ${up1.count} · Serves ${up1.stat} · “${firstRaw}” → “${up1.first}” (expected “${textAt(n0 + 1)}”)`
    );
    report.check(
      "a tick made before the people count changed is STILL TICKED",
      up1.ticked === true,
      `checked=${up1.ticked} after ${n0} → ${n0 + 1} people`
    );
    // The page rebuilt itself, destroying the button that was pressed. Focus must
    // come back to the same control, or a keyboard reader is dumped on <body>.
    report.check(
      "focus is back on the + button after the page rebuilds (not lost to the body)",
      up1.focus === "more",
      `document.activeElement = ${up1.focus}`
    );
    report.check(
      "the change is announced to a screen reader, from a region that outlives the rebuild",
      /Serving \d+ people/.test(up1.said) && up1.said.includes(scaleLabel(keyFor(n0 + 1))),
      `status region: “${up1.said}”`
    );
    // The real keyboard, not a click: Enter on the focused button.
    await press("Enter");
    const up2 = await pageNow();
    report.check(
      "the picker works from the keyboard: Enter on the focused + adds another person",
      up2.count === String(n0 + 2) && up2.focus === "more",
      `count ${up2.count} · focus ${up2.focus}`
    );

    // The two ways in are ONE scale: stepping to exactly twice the recipe lights
    // the 2× button, with no second spelling of "double" for anything downstream.
    await click('.scale-btn[data-scale="double"]');
    const dbl = await pageNow();
    await click(people('.people-btn[data-people="less"]'));
    await click(people('.people-btn[data-people="more"]'));
    const back = await pageNow();
    report.check(
      "picking 2× shows twice the people, and stepping − then + returns to 2× lit",
      dbl.count === String(n0 * 2) && dbl.on[0] === "2×" && back.count === String(n0 * 2) &&
        back.on[0] === "2×" && back.focus === "more",
      `2×: count ${dbl.count} on ${dbl.on} · after − + : count ${back.count} on ${back.on}`
    );

    // Cook mode must know. A fractional scale has no preset key, which is exactly
    // the shape in which a screen that only knew the four presets would fall back
    // to 1× and print a page that disagrees with the step under it (2026-08-17).
    await click(people('.people-btn[data-people="more"]'));
    const cookKey = keyFor(n0 * 2 + 1);
    await click(".cook-start");
    await untilPresent(async () => await evalPage(`!!document.querySelector(".cook-scale-mark")`), {
      label: "the scale badge in cook mode",
    });
    const badge = await evalPage(`document.querySelector(".cook-scale-mark")?.textContent ?? null`);
    report.check(
      "cook mode opens at the scale the people picker chose, and says so",
      badge === scaleLabel(cookKey),
      `badge “${badge}” (expected “${scaleLabel(cookKey)}” for ${n0 * 2 + 1} people)`
    );
    await press("Escape");
    await settle();

    // The limits: a quarter to four times the recipe. At the floor the − button
    // stays focusable (aria-disabled, not disabled) and a further press does nothing.
    await goto(url(peopleFixture));
    for (let i = 0; i < n0; i++) await click(people('.people-btn[data-people="less"]'));
    const floor = await evalPage(`(() => ({
      count: document.querySelector(".people-count")?.textContent,
      less: document.querySelector('.people-btn[data-people="less"]')?.getAttribute("aria-disabled"),
      focus: document.activeElement?.getAttribute("data-people"),
    }))()`);
    report.check(
      "the − button stops at the floor of the range and stays focusable",
      floor.count === String(range.min) && floor.less === "true" && floor.focus === "less",
      `count ${floor.count} (range ${range.min}–${range.max}) · aria-disabled=${floor.less} · focus=${floor.focus}`
    );

    // A people count at which NOTHING can be scaled (13 from a recipe for 12:
    // no kitchen fraction writes 13/12 of a cup). The picker must still be
    // there - it once vanished on the very press that took the reader there,
    // because it was offered only while some line moved - and every line is
    // marked as written rather than silently left.
    const stuck = items.flatMap((i) => {
      if (!hasServes(i) || count(i, "double", "scaled") < 1) return [];
      const r = peopleRange(i.serves);
      for (let p = i.serves + 1; p <= r.max; p++) {
        const sc = scaleFor(scaleKeyFor(scaleForPeople(i.serves, p)));
        const lines = ingredientBlocks(i.ingredients).flatMap((b) => b.lines);
        if (!lines.some((l) => scaleLineStatus(l.text, sc).status === "scaled")) return [{ item: i, p }];
      }
      return [];
    })[0];
    if (!stuck) throw new Error(`no recipe/people pair in ${COLLECTION} where nothing can scale`);
    await goto(url(stuck.item));
    for (let n = stuck.item.serves; n < stuck.p; n++) await click(people('.people-btn[data-people="more"]'));
    const gone = await evalPage(`({
      picker: document.querySelectorAll(".people-picker").length,
      row: document.querySelectorAll(".scale-row").length,
      count: document.querySelector(".people-count")?.textContent ?? null,
      hint: document.querySelector(".scale-hint")?.textContent ?? null,
    })`);
    // Only press − if it is there: a vanished picker must fail THIS assertion by
    // name, not abort the run with a missing-element error.
    if (gone.picker) await click(people('.people-btn[data-people="less"]'));
    const walked = await evalPage(`document.querySelector(".people-count")?.textContent ?? null`);
    report.check(
      "at a people count where no line can scale the controls stay, so the reader can step back",
      gone.picker === 1 && gone.row === 1 && gone.count === String(stuck.p) && walked === String(stuck.p - 1),
      `“${stuck.item.name}” at ${stuck.p} people: ${gone.picker} picker(s) · ${gone.row} scale row(s) · count ${gone.count} → back to ${walked}`
    );
    // …and at that count the page names the nearest counts that leave fewer
    // lines as written (250/060 part 2), worked out here from the same pure
    // function, so this asserts the WIRING: the right recipe lines, the right
    // count, the words on screen. Its sentence is built the way recipe.js builds it.
    const better = cleanerCounts(
      ingredientBlocks(stuck.item.ingredients).flatMap((b) => b.lines.map((l) => l.text)),
      stuck.item.serves,
      stuck.p
    );
    const near = better ? [better.below, better.above].filter((n) => n !== null) : [];
    const wantHint = near.length
      ? `At ${near.join(" or ")} people, ` +
        (better.best === 0 ? "no line is left as written." : `only ${better.best === 1 ? "1 line is" : `${better.best} lines are`} left as written.`)
      : null;
    report.check(
      "at a count that leaves lines as written, the page names the nearest cleaner counts",
      wantHint !== null && gone.hint === wantHint,
      `“${stuck.item.name}” at ${stuck.p} people: page says ${JSON.stringify(gone.hint)}, expected ${JSON.stringify(wantHint)}`
    );

    // "Makes" is a second, labelled fact beside "Serves", and a yield (prose) cannot
    // be restated at a scale, so at 2× it is kept as written and says so.
    await goto(url(yieldFixture));
    const y1 = await evalPage(`(() => {
      const cell = document.querySelector('[data-stat="yield"]');
      return {
        label: cell?.querySelector(".recipe-stat-label")?.textContent ?? null,
        value: cell?.querySelector(".recipe-stat-value")?.textContent ?? null,
        serves: document.querySelector('[data-stat="serves"] .recipe-stat-value')?.textContent ?? null,
        wide: !!cell && cell.getBoundingClientRect().width >
          1.5 * (document.querySelector('[data-stat="serves"]')?.getBoundingClientRect().width ?? 1e9),
      };
    })()`);
    await click('.scale-btn[data-scale="double"]');
    const y2 = await evalPage(`(() => {
      const cell = document.querySelector('[data-stat="yield"] .recipe-stat-value');
      return { text: cell?.textContent ?? null, mark: cell?.querySelector(".scale-mark")?.textContent ?? null,
        serves: document.querySelector('[data-stat="serves"] .recipe-stat-value')?.textContent ?? null };
    })()`);
    report.check(
      "Makes is its own labelled cell beside Serves, and at 2× the yield says it is as written",
      y1.label === "Makes" && y1.value === yieldFixture.yield && y1.serves === String(yieldFixture.serves) &&
        y1.wide && y2.mark === "as written" && (y2.text || "") === `${yieldFixture.yield} as written` &&
        y2.serves === String(yieldFixture.serves * 2),
      `“${yieldFixture.name}”: ${y1.label} “${y1.value}” · Serves ${y1.serves} · wide=${y1.wide} · at 2×: “${y2.text}” serves ${y2.serves}`
    );

    // Only a recipe that states a whole `serves` is offered the people picker.
    await goto(url(noServes), ".recipe-detail-page");
    const bare = await evalPage(`({
      picker: document.querySelectorAll(".people-picker").length,
      serves: document.querySelectorAll('[data-stat="serves"]').length,
    })`);
    report.check(
      "a recipe with no serves is offered no people picker and shows no Serves",
      bare.picker === 0 && bare.serves === 0,
      `“${noServes.name}”: ${bare.picker} picker(s) · ${bare.serves} Serves cell(s)`
    );

    // The base is our estimate on 19 recipes, and the picker is only as good as the
    // count it starts from: it says "about" in words, and says nothing of the kind
    // where the recipe states the count.
    const basisOf = async (item) => {
      await goto(url(item));
      return evalPage(`document.querySelector(".people-basis")?.textContent ?? null`);
    };
    const estBasis = await basisOf(estFixture);
    const stBasis = await basisOf(statedFixture);
    report.check(
      "an estimated base says “about” in words; a stated one does not",
      /Written for about \d+ people/.test(estBasis || "") && /Written for \d+ people/.test(stBasis || ""),
      `estimated “${estFixture.name}”: “${estBasis}” · stated “${statedFixture.name}”: “${stBasis}”`
    );

    // Light and dark both: the buttons' own text against their own background.
    await goto(url(peopleFixture));
    // Computed colours can come back in any CSS colour syntax (color-mix, oklch,
    // color()), so each is round-tripped through a canvas to plain sRGB first.
    const contrast = () => evalPage(`(() => {
      const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      const rgba = (css) => {
        ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = "#000"; ctx.fillStyle = css; ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255];
      };
      const lum = ([r, g, b]) => {
        const [R, G, B] = [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
        return 0.2126 * R + 0.7152 * G + 0.0722 * B;
      };
      const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      // The first non-transparent background at or above the element.
      const ground = (el) => {
        for (let n = el; n; n = n.parentElement) {
          const c = rgba(getComputedStyle(n).backgroundColor);
          if (c[3] > 0.99) return lum(c);
        }
        return 1;
      };
      const btn = document.querySelector(".people-btn");
      const cnt = document.querySelector(".people-count");
      const page = ground(document.body);
      return {
        btn: ratio(lum(rgba(getComputedStyle(btn).color)), ground(btn)),
        count: ratio(lum(rgba(getComputedStyle(cnt).color)), ground(cnt)),
        page,
      };
    })()`);
    // Light is EMULATED, never left to the OS: headless Chrome inherits the
    // machine's scheme, and macOS switches to Dark at night, so an unset
    // "light" reading measured dark twice and failed every evening (340/370).
    const light_ = [{ name: "prefers-color-scheme", value: "light" }];
    await cdp.send("Emulation.setEmulatedMedia", { features: light_ }, sessionId);
    await sleep(200);
    const light = await contrast();
    await cdp.send("Emulation.setEmulatedMedia",
      { features: [{ name: "prefers-color-scheme", value: "dark" }] }, sessionId);
    await sleep(200);
    const dark = await contrast();
    await cdp.send("Emulation.setEmulatedMedia", { features: light_ }, sessionId);
    report.check(
      "the picker is legible (≥ 4.5:1) in light AND in dark, and dark really switched",
      Math.min(light.btn, light.count, dark.btn, dark.count) >= 4.5 && dark.page !== light.page,
      `light ${light.btn.toFixed(1)}/${light.count.toFixed(1)} · dark ${dark.btn.toFixed(1)}/${dark.count.toFixed(1)} · page luminance ${light.page.toFixed(3)} → ${dark.page.toFixed(3)}`
    );

    // --- 7. The shopping list (17e, ADR 0124) -----------------------------
    //
    // The list is read from `faves.p.default.shopping.v1`: it is per person
    // since roadmap 250/120 (ADR 0178), and a fresh profile is "default".
    //
    // Everything here is out of a unit test's reach, and three of them fail
    // SILENTLY: a control the reader cannot get to, a list that disagrees with
    // the page and says nothing, and a tick that is wrong rather than missing.
    await rootFont(16);
    await size(NARROW);
    await goto(url(shopFixture));

    // A device that already has an order in it. Planted rather than built,
    // because a recipe page has no dish stepper to build one with — and the
    // claim being set up is about the STORE, not about how the order got there:
    // `createOrder`'s key became a parameter for this feature, and "the shopping
    // list emptied my order tally" is the failure that change could introduce.
    await evalPage(`localStorage.setItem("faves.order.v1", ${JSON.stringify(
      JSON.stringify([
        { venueId: "x", venueName: "X", currency: "NZD", phone: null, name: "Chips",
          price: 5, options: [], qty: 1, collected: false },
      ])
    )})`);

    // (a) Reachable, and a full tap target.
    await goto(url(shopFixture));
    const reach = await evalPage(`(() => {
      const btn = document.querySelector(".shop-add");
      const r = btn ? btn.getBoundingClientRect() : null;
      return { w: Math.round(r?.width ?? 0), h: Math.round(r?.height ?? 0) };
    })()`);
    report.check(
      "the shopping control is on the page and clears 44px",
      reach.w > 1 && reach.h >= 44,
      `button ${reach.w}×${reach.h}px`
    );

    // (b) Adding puts the recipe's WHOLE list on, at the scale on screen.
    const want1 = recipeLines(shopFixture, "one");
    await click(".shop-add");
    await settle();
    const added = await evalPage(`(() => {
      const btn = document.querySelector(".shop-add");
      const list = JSON.parse(localStorage.getItem("faves.p.default.shopping.v1") || "[]");
      return {
        n: list.length,
        names: list.map((i) => i.name),
        label: btn.textContent,
        pressed: btn.getAttribute("aria-pressed"),
      };
    })()`);
    report.check(
      "adding puts every ingredient on the list, at the amounts on screen, and the button says so",
      added.n === want1.length &&
        added.names.join("|") === want1.map((l) => l.text).join("|") &&
        added.pressed === "true" &&
        /On your shopping list/.test(added.label),
      `${added.n} of ${want1.length} lines · button “${added.label}” aria-pressed=${added.pressed}`
    );

    // (c) The sheet: grouped under the recipe, with a way back to it.
    await click("#overflow-btn");
    await click("#shopping-btn");
    await settle();
    const sheetView = await evalPage(`(() => {
      const rows = [...document.querySelectorAll(".shop-sheet .shop-line")];
      const h = (s) => Math.round(s.getBoundingClientRect().height);
      return {
        open: !!document.querySelector("dialog.shop-sheet")?.open,
        groups: document.querySelectorAll(".shop-sheet .order-group").length,
        heading: document.querySelector(".shop-sheet .shop-recipe-link")?.textContent ?? null,
        href: document.querySelector(".shop-sheet .shop-recipe-link")?.getAttribute("href") ?? null,
        rows: rows.length,
        texts: rows.map((li) => li.querySelector(".order-line-name").textContent),
        minDrop: Math.min(...rows.map((li) => h(li.querySelector(".shop-remove")))),
        minTick: Math.min(...rows.map((li) => h(li.querySelector(".order-collect-line")))),
        minGroupRemove: Math.min(
          ...[...document.querySelectorAll(".shop-sheet .shop-group-remove")].map(h)
        ),
        minClear: h(document.querySelector(".shop-sheet .order-clear")),
      };
    })()`);
    report.check(
      "the sheet lists them in ONE group under the recipe's name, with a link back to it",
      sheetView.open === true &&
        sheetView.groups === 1 &&
        sheetView.heading === shopFixture.name &&
        (sheetView.href || "").includes(`id=${COLLECTION}`) &&
        sheetView.rows === want1.length &&
        sheetView.texts.join("|") === want1.map((l) => l.text).join("|"),
      `${sheetView.groups} group(s), ${sheetView.rows} rows under “${sheetView.heading}” → ${sheetView.href}`
    );
    // Read one-handed in a supermarket, with a trolley in the other (CLAUDE.md:
    // every target ≥ 44px). The ✕ is the one that matters most — it deletes,
    // and it sits a thumb's width from the tick that does not.
    report.check(
      "every control in the sheet clears the 44px tap target",
      sheetView.minDrop >= 44 && sheetView.minTick >= 44 &&
        sheetView.minGroupRemove >= 44 && sheetView.minClear >= 44,
      `✕ ${sheetView.minDrop}px · tick row ${sheetView.minTick}px · ` +
        `remove ${sheetView.minGroupRemove}px · clear ${sheetView.minClear}px`
    );

    // Tick two lines: one whose amount will move at 2×, one whose will not.
    const want2 = recipeLines(shopFixture, "double");
    const movedAt = want1.findIndex((l, k) => l.text !== want2[k].text);
    const stillAt = want1.findIndex((l, k) => l.text === want2[k].text);
    await click(".shop-sheet .shop-line .order-collect-line", want1[movedAt].text);
    await click(".shop-sheet .shop-line .order-collect-line", want1[stillAt].text);
    await click(".shop-sheet .order-close");
    await settle();

    // (e) 🚩 THE HONESTY CASE. The reader is looking at 2× and their list holds
    // 1×. Nothing else on either screen would say so, and the failure lands in
    // a shop with neither screen open — so it is said in WORDS, never in the
    // amber alone (WCAG 1.4.1), and the way out is on the same line.
    await click(".scale-row .scale-btn:nth-child(3)"); // 2×
    await settle();
    const stale = await evalPage(`(() => {
      const upd = document.querySelector(".shop-update");
      return {
        stale: !!document.querySelector(".shop-row.is-stale"),
        updateShown: !!upd && !upd.hidden && Math.round(upd.getBoundingClientRect().height) >= 44,
        note: document.querySelector(".shop-note")?.textContent ?? null,
        live: document.querySelector(".shop-note")?.getAttribute("aria-live") ?? null,
        pressed: document.querySelector(".shop-add").getAttribute("aria-pressed"),
      };
    })()`);
    report.check(
      "scaling the page does not rewrite the list — it SAYS the two disagree, in words",
      stale.stale === true &&
        stale.updateShown === true &&
        /different amounts/.test(stale.note || "") &&
        stale.live === "polite" &&
        stale.pressed === "true",
      `is-stale=${stale.stale} · update shown=${stale.updateShown} · aria-live=${stale.live} · ` +
        `note: ${stale.note ? `“${stale.note}”` : "MISSING"}`
    );

    // (f) Updating brings the amounts over, and the disagreement goes away.
    await click(".shop-update");
    await settle();
    await click("#overflow-btn");
    await click("#shopping-btn");
    await settle();
    const updated = await evalPage(`(() => {
      const rows = [...document.querySelectorAll(".shop-sheet .shop-line")];
      return {
        texts: rows.map((li) => li.querySelector(".order-line-name").textContent),
        ticked: rows
          .filter((li) => li.querySelector(".order-check").checked)
          .map((li) => li.querySelector(".order-line-name").textContent),
        struck: rows.filter((li) => li.classList.contains("collected")).length,
      };
    })()`);
    report.check(
      "updating rewrites the amounts, in the recipe's own order",
      updated.texts.join("|") === want2.map((l) => l.text).join("|"),
      `got [${updated.texts.slice(0, 3).join(", ")}…] · wanted [${want2.slice(0, 3).map((l) => l.text).join(", ")}…]`
    );
    // 🔑 THE ONE THAT FAILS SILENTLY, and the twin of ADR 0076's tick rule one
    // screen over. A tick means "that is in my trolley". It is still true of a
    // line whose amount did not move and is a LIE about one that doubled — and
    // a wrong tick is worse than a missing one, because the shopper walks past
    // the shelf. Neither direction throws, logs or looks wrong on screen.
    report.check(
      "a tick survives an update where the amount did NOT move, and dies where it did",
      updated.ticked.length === 1 &&
        updated.ticked[0] === want2[stillAt].text &&
        updated.struck === 1,
      `ticked [${updated.ticked.join(", ")}] · expected only “${want2[stillAt].text}” ` +
        `(the moved line “${want1[movedAt].text}” → “${want2[movedAt].text}” must not be)`
    );

    // (d) EMPTYING, at all three sizes. A list you cannot empty is a trap, and
    // this app shipped that trap once already.
    await click(".shop-sheet .shop-line .shop-remove");
    await settle();
    const afterDrop = await evalPage(`document.querySelectorAll(".shop-sheet .shop-line").length`);
    await click(".shop-sheet .order-clear");
    await settle();
    const midClear = await evalPage(`(() => ({
      rows: document.querySelectorAll(".shop-sheet .shop-line").length,
      label: document.querySelector(".shop-sheet .order-clear").textContent,
    }))()`);
    report.check(
      "✕ takes one line off, and the FIRST tap of Clear empties nothing — it asks",
      afterDrop === want2.length - 1 && midClear.rows === afterDrop && /sure/i.test(midClear.label),
      `${want2.length} → ${afterDrop} after ✕ · after one Clear tap: ${midClear.rows} rows, ` +
        `button reads “${midClear.label}”`
    );
    // 🛑 GUARDED, and the guard is the point. If the tap above already emptied
    // the list then the Clear button is GONE — it hides on an empty list,
    // correctly — and a blind second click would stop the whole run on a
    // control that is not there, burying this verdict and every one after it
    // under a `FAIL UNSTABLE ELEMENT`. Measured: that is exactly what happened
    // when the confirm latch was break-probed out. So a broken guard is
    // REPORTED as unproven here, the same way a missing fixture is above,
    // rather than aborting the run that was about to describe it.
    let emptied = { rows: midClear.rows, empty: null, stored: -1, skipped: true };
    if (midClear.rows > 0) {
      await click(".shop-sheet .order-clear");
      await settle();
      emptied = await evalPage(`(() => ({
        rows: document.querySelectorAll(".shop-sheet .shop-line").length,
        empty: document.querySelector(".shop-sheet .order-empty")?.textContent ?? null,
        stored: JSON.parse(localStorage.getItem("faves.p.default.shopping.v1") || "[]").length,
        skipped: false,
      }))()`);
    }
    report.check(
      "the second tap empties it, and the empty sheet says how to fill it again",
      !emptied.skipped &&
        emptied.rows === 0 &&
        emptied.stored === 0 &&
        /Add to shopping list/.test(emptied.empty || ""),
      emptied.skipped
        ? "NOT PROVEN — the first tap had already emptied the list, so there was no second tap to make"
        : `${emptied.rows} rows, ${emptied.stored} stored · “${emptied.empty}”`
    );

    // (h) …and none of that touched the order tally sitting on the same device.
    const tally = await evalPage(`(() => {
      const fab = document.querySelector(".order-fab");
      return {
        stored: JSON.parse(localStorage.getItem("faves.order.v1") || "[]").length,
        fab: document.querySelector(".order-fab-count")?.textContent ?? null,
        hidden: !fab || fab.hidden,
      };
    })()`);
    report.check(
      "clearing the shopping list leaves the ORDER TALLY untouched — two shelves, one backend",
      tally.stored === 1 && tally.fab === "1" && tally.hidden === false,
      `faves.order.v1 holds ${tally.stored} line(s) · the order button reads “${tally.fab}” ` +
        `(hidden=${tally.hidden})`
    );

    // --- 8. Personal notes on a recipe (17e, ADR 0131) ---------------------
    //
    // Free text the reader wrote about their own cooking. Quiet when there is
    // nothing to say — no unit test can see whether a control READS as
    // optional rather than as a field demanding to be filled in. Rendered as
    // characters, never markup, the same property Theme 14c's order-line note
    // is proven against (tools/note_check.mjs) — proven again here because
    // this is a second, independent implementation of "render free text
    // safely", not a reuse of that one. And scoped to whoever is browsing: a
    // note is stored per profile (profiles.js SCOPED_BASE_KEYS), so the
    // isolation is a real claim about storage, not merely about what one
    // profile's page happens to show.
    await rootFont(16);
    await size(NARROW);
    await goto(url(groupFixture));

    const noteSnap = `(() => {
      const wrap = document.querySelector(".recipe-note");
      const btn = wrap ? wrap.querySelector(".recipe-note-btn") : null;
      const text = wrap ? wrap.querySelector(".recipe-note-text") : null;
      const input = wrap ? wrap.querySelector(".recipe-note-input") : null;
      const help = wrap ? wrap.querySelector(".recipe-note-help") : null;
      const box = (e) => (e ? { w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height) } : null);
      return {
        btnLabel: btn ? btn.textContent : null,
        btnBox: box(btn),
        noteText: text ? text.textContent : null,
        hasEditor: !!input,
        maxLength: input ? input.maxLength : null,
        help: help ? help.textContent : null,
        imgs: wrap ? wrap.querySelectorAll("img").length : -1,
        xssRan: window.__xss === 1,
      };
    })()`;

    // (a) quiet when there is nothing to say.
    let ns = await evalPage(noteSnap);
    report.check(
      "the note control is quiet when empty — just 'Add a note', a real 44px target, no note text at all",
      ns.btnLabel === "Add a note" && ns.noteText === null && ns.btnBox.h >= 44,
      `button “${ns.btnLabel}” ${JSON.stringify(ns.btnBox)} · note text: ${ns.noteText}`
    );

    // (b) the cap is stated AND enforced, then a save survives a REAL reload —
    // a re-render proves nothing (37c's own lesson, applied to a new store).
    await click(".recipe-note-btn");
    await settle();
    ns = await evalPage(noteSnap);
    report.check(
      "the editor states the character cap, and the field's own maxlength enforces it",
      ns.hasEditor && ns.maxLength === 240 && /240 characters/.test(ns.help || ""),
      `maxlength=${ns.maxLength} · help: “${ns.help}”`
    );
    await evalPage(`document.querySelector(".recipe-note-input").value = "  used half the sugar,   better  "; true`);
    await click(".recipe-note-save");
    await settle();
    await goto(url(groupFixture)); // a real navigation, a real read out of localStorage
    ns = await evalPage(noteSnap);
    report.check(
      "a saved note survives a real page reload, whitespace normalised, and the button now offers to edit it",
      ns.noteText === "✎ Your note: used half the sugar, better" && ns.btnLabel === "Edit note",
      `note: “${ns.noteText}” · button “${ns.btnLabel}”`
    );

    // (c) a crafted note is characters, never markup — the same property
    // note_check.mjs proves for the order-line note, proven again here because
    // this is a second, independent renderer.
    await click(".recipe-note-btn");
    await evalPage(`document.querySelector(".recipe-note-input").value = "<img src=x onerror=window.__xss=1>"; true`);
    await click(".recipe-note-save");
    await settle();
    ns = await evalPage(noteSnap);
    report.check(
      "a note crafted with markup renders as characters — zero <img> elements, and nothing ran",
      ns.imgs === 0 && !ns.xssRan && (ns.noteText || "").includes("<img src=x onerror=window.__xss=1>"),
      `${ns.imgs} img(s) · xssRan=${ns.xssRan} · “${ns.noteText}”`
    );

    // (d) belongs to whoever is browsing. A brand-new profile must see none of
    // it, and switching back must bring it straight back — the pair that would
    // betray a one-way scope (device_check.mjs's own reasoning for testing
    // both directions of a profile switch).
    await click("#overflow-btn");
    await click("#settings-btn");
    await click(".settings-row", "using Faves");
    await click('.profile-btn[data-act="add"]');
    await click("#profile-name-input");
    await cdp.send("Input.insertText", { text: "Guest" }, sessionId);
    await click(".profile-btn-primary");
    await settle();
    ns = await evalPage(noteSnap);
    const guestQuiet = ns.btnLabel === "Add a note" && ns.noteText === null;

    await click(".profile-list .profile-chip", "Me");
    await settle();
    await click(".settings-sheet .settings-close");
    await settle();
    ns = await evalPage(noteSnap);
    // "Me"'s note is whatever (c) left behind — the crafted string, since it
    // ran immediately before this block. The claim under test is SCOPING, not
    // content, so this checks the note that is actually on disk for "Me" came
    // back untouched, rather than an earlier value this step deliberately
    // overwrote.
    report.check(
      "a note belongs to whoever is browsing — a new profile sees none of it, and switching back restores it",
      guestQuiet && ns.noteText === "✎ Your note: <img src=x onerror=window.__xss=1>",
      `new profile: quiet=${guestQuiet} · back as Me: “${ns.noteText}”`
    );

    // --- 9. The hero and the side column (ADR 0125) -----------------------
    //
    // The owner's reference layout: photo beside the title block, a stats panel
    // (Prep · Cook · Serves · Difficulty), and the ingredients as a column
    // beside the method. Everything is measured off rendered boxes at WIDE and
    // NARROW. What the stats panel may never do is show OUR number bare, so the
    // estimate marks are counted against the module's own verdict on the data.
    const HERO = `(() => {
      const box = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top + scrollY), bottom: Math.round(r.bottom + scrollY), width: Math.round(r.width) };
      };
      const img = document.querySelector(".recipe-hero .recipe-photo");
      const cells = [...document.querySelectorAll(".recipe-stats .recipe-stat")];
      return {
        photo: box(img),
        photoLoaded: !!img && img.complete && img.naturalWidth > 0,
        title: box(document.querySelector(".recipe-hero .menu-title")),
        ingHead: box(document.querySelector(".recipe-ingredients .recipe-head")),
        methodHead: box(document.querySelector(".recipe-method .recipe-head")),
        ingredients: box(document.querySelector(".recipe-ingredients")),
        method: box(document.querySelector(".recipe-method")),
        cells: cells.map((c) => ({
          label: c.querySelector("dt")?.textContent,
          value: c.querySelector("dd")?.firstChild?.textContent,
          est: !!c.querySelector(".recipe-stat-est"),
          left: Math.round(c.getBoundingClientRect().left),
        })),
        key: !!document.querySelector(".recipe-stats-key"),
        docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    })()`;
    const hero = () => evalPage(HERO);
    const statsAgree = (h, item) => {
      const want = recipeStats(item);
      return (
        h.cells.length === want.length &&
        // No value carries an "est." marker, estimated or not (ADR 0135).
        want.every((c, k) => h.cells[k].label === c.label && h.cells[k].value === c.value && h.cells[k].est === false) &&
        // The key line under the panel was removed (owner, 2026-09-28): it
        // must be gone whether or not anything is estimated.
        h.key === false
      );
    };
    const cellText = (h) => h.cells.map((c) => `${c.label} ${c.value}${c.est ? " est." : ""}`).join(" · ") + (h.key ? " + key line" : "");

    await rootFont(16);
    if (!photoFixture) {
      for (const label of ["WIDE photo beside title", "photo loaded", "NARROW photo above title"]) {
        report.check(`${label}: NOT PROVEN — no recipe in the corpus carries a photo`, false, "no fixture");
      }
    } else {
      await goto(url(photoFixture));
      await size(WIDE);
      const hw = await hero();
      report.check(
        `${WIDE}px: the photo stands BESIDE the title block, the title to its right`,
        !!hw.photo && !!hw.title && hw.title.left >= hw.photo.right && hw.title.top < hw.photo.bottom,
        `“${photoFixture.name}”: photo x ${hw.photo?.left}–${hw.photo?.right}, title at x ${hw.title?.left} y ${hw.title?.top}`
      );
      report.check(
        "the photo actually loads — a hero with a broken image is worse than none",
        hw.photoLoaded,
        `${photoFixture.image} · complete+naturalWidth: ${hw.photoLoaded}`
      );
      report.check(
        `${WIDE}px: a recipe whose numbers are all the recipe's own shows no "est." and no key line`,
        statsAgree(hw, photoFixture) && !hw.cells.some((c) => c.est),
        cellText(hw)
      );
      await size(NARROW);
      const hn = await hero();
      report.check(
        `${NARROW}px: the photo leads, full width, above the title — and nothing scrolls sideways`,
        !!hn.photo && !!hn.title && hn.photo.bottom <= hn.title.top && hn.docOverflow <= 0,
        `photo y ${hn.photo?.top}–${hn.photo?.bottom} (${hn.photo?.width}px wide), title y ${hn.title?.top} · overflow ${hn.docOverflow}px`
      );
    }

    // The no-photo control, and the estimate labelling.
    await goto(url(groupFixture));
    await size(WIDE);
    const g9 = await hero();
    report.check(
      `${WIDE}px: a recipe with no photo draws no image box, and its title starts at the column's edge`,
      !groupFixture.image && !g9.photo && !!g9.title && !!g9.ingredients && Math.abs(g9.title.left - g9.ingredients.left) <= 1,
      `“${groupFixture.name}”: title x ${g9.title?.left}, ingredients x ${g9.ingredients?.left}`
    );
    report.check(
      `${WIDE}px: the ingredients stand BESIDE the method, their headings level`,
      !!g9.ingredients && !!g9.method && g9.ingredients.right <= g9.method.left &&
        !!g9.ingHead && !!g9.methodHead && Math.abs(g9.ingHead.top - g9.methodHead.top) <= 2,
      `ingredients x ${g9.ingredients?.left}–${g9.ingredients?.right}, method from x ${g9.method?.left} · ` +
        `headings at y ${g9.ingHead?.top} / ${g9.methodHead?.top}`
    );
    const g9l = await layout();
    report.check(
      `${WIDE}px: in the side column every ingredient list is ONE column, long ones included`,
      g9l.lists.length > 0 && g9l.lists.every((l) => l.cols === 1) && g9l.lists.some((l) => l.lines >= 6),
      g9l.lists.map((l) => `${l.lines} lines → ${l.cols} column(s)`).join(" | ")
    );
    if (!estimatedFixture) {
      report.check("an estimated value is marked est.: NOT PROVEN — no fixture", false, "no fixture");
      report.check("the stats panel is two by two on a phone: NOT PROVEN — no fixture", false, "no fixture");
    } else {
      await goto(url(estimatedFixture));
      await size(WIDE);
      const he = await hero();
      report.check(
        "a value the recipe did not give is shown plainly — no \"est.\" and no key line (owner, ADR 0135)",
        statsAgree(he, estimatedFixture) && recipeStats(estimatedFixture).some((c) => c.estimated) &&
          he.cells.every((c) => !c.est) && !he.key,
        `“${estimatedFixture.name}”: ${cellText(he)}`
      );
      await size(NARROW);
      const hp = await hero();
      report.check(
        `${NARROW}px: a four-cell stats panel is two by two — no orphan cell`,
        hp.cells.length !== 4 || new Set(hp.cells.map((c) => c.left)).size === 2,
        `${hp.cells.length} cells at x ${[...new Set(hp.cells.map((c) => c.left))].join("/")}`
      );
    }

    report.check(
      "no uncaught page exception anywhere in the run",
      thrown.length === 0,
      thrown.length ? thrown.join("\n        ") : "none"
    );

    // --- 9b. Recipe quantities in the reader's measures (18b, ADR 0170) -----
    //
    // Four claims no unit test can see. The reader's region reaches the page
    // through the SETTINGS and the timezone, not through `convertLine`'s own
    // argument, so a wiring slip leaves every conversion test green. A tick must
    // survive a change of units exactly as it survives a change of scale — the
    // same silent failure, from the same cause (keying on the render). A line the
    // converter refuses must be marked in words, never left looking converted. And
    // Britain must NOT be converted: it is the case a one-word units setting got
    // wrong twice (ADR 0087), and the cheapest regression for this feature to make.
    await rootFont(16);
    await size(NARROW);
    const rawLines = ingredientBlocks(unitsFixture.ingredients).flatMap((b) => b.lines).map((l) => l.text);
    const usLines = rawLines.map((t) => usLine(t).text);
    const shownLines = () =>
      evalPage(`[...document.querySelectorAll(".recipe-body .ingredients .tick-text")].map((e) => e.textContent)`);
    const firstTicked = () => evalPage(`!!document.querySelector(".recipe-body .ingredients .tick-box")?.checked`);
    const setUnits = (word) =>
      evalPage(`import("/js/settings.js").then((m) => { m.settings.set({ units: ${JSON.stringify(word)} }); return true; })`);

    await setZone("Pacific/Auckland");
    await goto(url(unitsFixture));
    report.check(
      "a New Zealand reader sees every ingredient line exactly as the recipe wrote it",
      (await shownLines()).join("|") === rawLines.join("|"),
      `${rawLines.length} lines · first “${rawLines[0]}”`
    );
    // Tick line one, on NZ measures. Ticks outlive a page load and an earlier
    // section may have ticked this same recipe's first line, so it is made ticked
    // rather than toggled — a bare click here would UNtick it and the assertions
    // below would fail for a reason that is the harness's, not the page's.
    if (!(await firstTicked())) await click(".recipe-body .ingredients .tick-box");

    // The reader's region moves to the US: a real reload, as arriving there would be.
    await setZone("America/Chicago");
    await goto(url(unitsFixture));
    const us = await shownLines();
    report.check(
      "a reader in the US sees the same lines in US measures, all of them, as the module says",
      us.join("|") === usLines.join("|") && usLines.some((t, i) => t !== rawLines[i]),
      `“${rawLines[0]}” → “${us[0]}” · ${usLines.filter((t, i) => t !== rawLines[i]).length} of ${rawLines.length} lines changed`
    );
    // 🔑 THE ONE THAT FAILS SILENTLY. `line.key` is the raw text, so the tick
    // hashes something no unit change touches (checklist.js: "HASH THE DATA,
    // NEVER THE RENDER").
    report.check(
      "a tick made on NZ measures is STILL TICKED after the reader's units change to US",
      (await firstTicked()) === true,
      `checkbox checked=${await firstTicked()} after NZ → US, text now “${us[0]}”`
    );

    // And live, with the page open: the Settings store repaints it (no reload).
    await setUnits("metric");
    await settle();
    const backMetric = await shownLines();
    report.check(
      "choosing Metric repaints the open page to the recipe's own words, and the tick stays",
      backMetric.join("|") === rawLines.join("|") && (await firstTicked()) === true,
      `first “${backMetric[0]}” · ticked=${await firstTicked()}`
    );
    await setUnits("imperial");
    await settle();
    const liveUs = await shownLines();
    report.check(
      "choosing US customary repaints it in US measures, and the tick stays",
      liveUs.join("|") === usLines.join("|") && (await firstTicked()) === true,
      `first “${liveUs[0]}” · ticked=${await firstTicked()}`
    );
    await setUnits("local");

    // Scale and units compose, in that order, and the tick survives both at once.
    await goto(url(unitsFixture));
    await click(".scale-row .scale-btn:nth-child(3)"); // 2×
    await settle();
    const firstUs = firstLineOf(unitsFixture);
    const wantUs2 = usLine(scaleLineStatus(firstUs.text, scaleFor("double")).text).text;
    const gotUs2 = (await shownLines())[0];
    report.check(
      "2× and US measures compose: the scaler runs first, the US spelling is taken once from its result",
      gotUs2 === wantUs2 && gotUs2 !== usLines[0],
      `“${firstUs.text}” → ×2 → “${gotUs2}” (expected “${wantUs2}”; at 1× it reads “${usLines[0]}”)`
    );
    report.check(
      "…and the tick made at 1× on NZ measures survives the scale AND the units",
      (await firstTicked()) === true,
      `checkbox checked=${await firstTicked()}`
    );

    // The shopping list is read in a shop, so it carries the reader's measures too.
    await goto(url(unitsFixture));
    await evalPage(`localStorage.removeItem("faves.p.default.shopping.v1")`);
    await goto(url(unitsFixture));
    const wantShop = recipeLines(unitsFixture, "one", IMPERIAL_USAGE).map((l) => l.text);
    await click(".shop-add");
    await settle();
    const shopped = await evalPage(`JSON.parse(localStorage.getItem("faves.p.default.shopping.v1") || "[]").map((i) => i.name)`);
    report.check(
      "adding a recipe to the shopping list on US measures writes the US amounts",
      shopped.join("|") === wantShop.join("|") && wantShop.some((t, i) => t !== rawLines[i]),
      `${shopped.length} of ${wantShop.length} lines · first “${shopped[0]}”`
    );
    await evalPage(`localStorage.removeItem("faves.p.default.shopping.v1")`);

    // A line with no honest US spelling: marked, in words, with its own count.
    const refused = unconvertedIn(unconvertedFixture);
    await goto(url(unconvertedFixture));
    const marked = await evalPage(`(() => ({
      lis: document.querySelectorAll(".recipe-body .ingredients li.is-unscaled").length,
      words: [...document.querySelectorAll(".recipe-body .scale-mark")].map((e) => e.textContent),
      note: document.querySelector(".recipe-body .scale-note")?.textContent ?? null,
    }))()`);
    report.check(
      "every line the US converter refused is marked “as written”, in words, and counted in a note",
      marked.lis === refused && marked.words.length === refused &&
        marked.words.every((w) => w === "as written") && /no tidy US measure/.test(marked.note || ""),
      `${marked.lis} marked of ${refused} refused · note ${marked.note ? `“${marked.note}”` : "MISSING"}`
    );
    await setZone("Pacific/Auckland");
    await goto(url(unconvertedFixture));
    const nzMarks = await evalPage(`document.querySelectorAll(".recipe-body .ingredients li.is-unscaled").length`);
    report.check(
      "…and a New Zealand reader of the same recipe sees none, because nothing was refused",
      nzMarks === 0,
      `${nzMarks} marked`
    );

    // Britain: miles on the road, °C in the oven, grams in the bowl — nothing converted.
    await setZone("Europe/London");
    await goto(url(unitsFixture));
    const gb = await shownLines();
    report.check(
      "a reader in Britain sees the lines as written: the kitchen is metric there, though the road is not",
      gb.join("|") === rawLines.join("|"),
      `first “${gb[0]}” (the US reads “${usLines[0]}”)`
    );
    await setZone("Pacific/Auckland");

    // --- 9c. Measures inside the method (18e (a), ADR 0172) ---------------------
    // The step's words are built in recipe.js, not in the module the unit tests
    // cover, so a surface that kept calling the temperature rewrite alone would
    // leave every test green and a US reader holding a 20 cm tin.
    const rawSteps = stepsFixture.steps;
    const usSteps = rawSteps.map((st) => convertStep(st, IMPERIAL_USAGE));
    const changedAt = rawSteps.findIndex((st) => convertStepMeasures(st, IMPERIAL_USAGE) !== st);
    // The steps WITHOUT the amounts written into them (17c, ADR 0179): what is left
    // must still be the recipe's own words, so everything below holds the page to the
    // stored step and not to a second run of the module that added them. Section 9e
    // is about the amounts themselves.
    const bareStep = `(e) => {
      const c = e.cloneNode(true);
      for (const a of c.querySelectorAll(".step-amount")) {
        if (a.nextSibling?.nodeType === 3) a.nextSibling.data = a.nextSibling.data.replace(/^ /, "");
        a.remove();
      }
      return c.textContent;
    }`;
    const shownSteps = () => evalPage(`[...document.querySelectorAll(".recipe-body .method .tick-text")].map(${bareStep})`);
    const stepTicked = () =>
      evalPage(`!!document.querySelectorAll(".recipe-body .method .tick-box")[${changedAt}]?.checked`);
    await setZone("Pacific/Auckland");
    await goto(url(stepsFixture));
    report.check(
      "a New Zealand reader sees every method step exactly as the recipe wrote it, tin and all",
      (await shownSteps()).join("|") === rawSteps.join("|"),
      `${rawSteps.length} steps · step ${changedAt + 1} “${rawSteps[changedAt]}”`
    );
    // Ticked rather than toggled, as for the ingredient line above.
    if (!(await stepTicked())) await click(`.recipe-body .method > li:nth-child(${changedAt + 1}) .tick-box`);
    await setZone("America/Chicago");
    await goto(url(stepsFixture));
    const usShown = await shownSteps();
    report.check(
      "a reader in the US sees each step with its measures and oven in US units, exactly as the module says",
      usShown.join("|") === usSteps.join("|") && usShown[changedAt] !== rawSteps[changedAt],
      `step ${changedAt + 1}: “${rawSteps[changedAt]}” → “${usShown[changedAt]}” · ` +
        `${usShown.filter((t, i) => t !== rawSteps[i]).length} of ${rawSteps.length} steps differ`
    );
    report.check(
      "a step ticked on New Zealand measures is STILL TICKED once its words are in inches",
      (await stepTicked()) === true,
      `step ${changedAt + 1} checked=${await stepTicked()}`
    );
    await setUnits("metric");
    await settle();
    report.check(
      "choosing Metric repaints the open method to the recipe's own words",
      (await shownSteps()).join("|") === rawSteps.join("|"),
      `step ${changedAt + 1} reads “${(await shownSteps())[changedAt]}”`
    );
    await setUnits("imperial");
    await settle();
    report.check(
      "choosing US customary repaints it in US units again",
      (await shownSteps()).join("|") === usSteps.join("|"),
      `step ${changedAt + 1} reads “${(await shownSteps())[changedAt]}”`
    );
    await setUnits("local");
    await setZone("Pacific/Auckland");

    // --- 9d. A scaled recipe suggests a tin beside its own words (17h, ADR 0175) --
    // The arithmetic is unit-tested; what only a browser shows is that the PAGE
    // calls the one function, that the recipe's own words are still there beside
    // the suggestion, and that 1× is left alone. Expectations are the hand-worked
    // figures (20 cm x √2 = 28.3, so 28; 8 ramekins x 2), not a run of the module.
    const lava = items.find((i) => i.name === "Chocolate Lava Cakes");
    const orange = items.find((i) => i.name === "Orange Yoghurt Cake");
    if (!lava?.vessels || !orange?.vessels) throw new Error("17h needs the lava cakes and the orange cake, each with `vessels`, in " + COLLECTION);
    const stepsAt = async (item, scaleKey) => {
      await goto(url(item));
      if (scaleKey) await click(`.scale-btn[data-scale="${scaleKey}"]`);
      return shownSteps();
    };
    const lava1 = await stepsAt(lava);
    report.check(
      "at 1× the lava cakes' method is exactly the recipe's own words: no suggestion, nothing extra",
      lava1.join("|") === lava.steps.join("|"),
      `${lava1.length} steps, none changed`
    );
    const lava2 = await stepsAt(lava, "double");
    const ramekinStep = lava2.find((t) => t.includes("ovenproof ramekins")) || "";
    report.check(
      "at 2× the ramekin step keeps “8 ovenproof ramekins” and adds “16 ramekins” beside it",
      ramekinStep.includes("8 ovenproof ramekins (at 2×: 16 ramekins)"),
      `“${ramekinStep.slice(0, 110)}…”`
    );
    report.check(
      "…and that is the only step that changed: every time and cue is still the recipe's own",
      lava2.filter((t, i) => t !== lava.steps[i]).length === 1,
      `${lava2.filter((t, i) => t !== lava.steps[i]).length} of ${lava2.length} steps differ`
    );
    const orange1 = await stepsAt(orange);
    report.check(
      "at 1× a recipe that names a sized tin reads exactly as written",
      orange1.join("|") === orange.steps.join("|"),
      `“${orange1[0]}”`
    );
    const orange2 = await stepsAt(orange, "double");
    report.check(
      "at 2× the 20cm tin keeps its words and gains “a 28cm tin, or two 20cm tins”",
      orange2[0] === "Prepare a 20cm cake tin or loaf tin (at 2×: a 28cm tin, or two 20cm tins).",
      `“${orange2[0]}”`
    );
    const orangeHalf = await stepsAt(orange, "half");
    report.check(
      "at ½× no owned tin is within 10% of the area and the recipe names no doneness test, so it says nothing",
      orangeHalf.join("|") === orange.steps.join("|"),
      `“${orangeHalf[0]}”`
    );
    await setZone("America/Chicago");
    const orangeUs = await stepsAt(orange, "double");
    report.check(
      "a reader in the US gets the same suggestion in inches, by the tin rounding of 18e",
      orangeUs[0] === "Prepare an 8-inch cake tin or loaf tin (at 2×: an 11-inch tin, or two 8-inch tins).",
      `“${orangeUs[0]}”`
    );
    await setZone("Pacific/Auckland");

    // --- 9e. The amount of an ingredient, inside the step that uses it (17c, ADR 0179) --
    // Which steps get one is unit-tested over the whole corpus. Here: that the page
    // calls it, at the scale the reader chose, that it is set apart, and that a step
    // about HALF of something says nothing. Expectations are read off the recipe.
    const methodText = () => evalPage(`[...document.querySelectorAll(".recipe-body .method .tick-text")].map((e) => e.textContent)`);
    await goto(url(orange));
    const cream1 = (await methodText())[1];
    report.check(
      "a step says how much of what it names: “Cream the 125g butter, 1 tablespoon orange rind and 1 cup sugar”",
      cream1.startsWith("Cream the 125g butter, 1 tablespoon orange rind and 1 cup sugar until light"),
      `“${cream1}”`
    );
    const apart = await evalPage(`(() => {
      const a = document.querySelector(".recipe-body .method .step-amount");
      if (!a) return null;
      const [x, y] = [getComputedStyle(a), getComputedStyle(a.parentElement)];
      return { weight: [Number(x.fontWeight), Number(y.fontWeight)], size: x.fontSize === y.fontSize, colour: x.color === y.color };
    })()`);
    report.check(
      "…set apart by weight alone: same size, same colour, so it still reads as the sentence",
      !!apart && apart.weight[0] > apart.weight[1] && apart.size && apart.colour,
      JSON.stringify(apart)
    );
    const halves = (await methodText())[2];
    report.check(
      "a step that uses HALF the flour is given no figure, because the whole amount would be wrong",
      halves === orange.steps[2] && /half/.test(halves),
      `“${halves}”`
    );
    await click('.scale-btn[data-scale="double"]');
    const cream2 = (await methodText())[1];
    report.check(
      "at 2× the step's figures double with the list",
      cream2.startsWith("Cream the 250g butter, 2 tablespoons orange rind and 2 cups sugar until light"),
      `“${cream2}”`
    );
    const waffles = items.find((i) => i.name === "Liège Waffles");
    if (!waffles) throw new Error("9e needs the Liège Waffles, whose first step states its own “1 cup of flour”, in " + COLLECTION);
    await goto(url(waffles));
    await click('.scale-btn[data-scale="double"]');
    const dough = (await methodText())[0];
    report.check(
      "an amount the step states for itself follows the scale too: “1 cup of flour” is “2 cups of flour” at 2×",
      dough.includes("2 cups of flour") && !dough.includes("1 cup of flour"),
      `“${dough}”`
    );

    // The summary below is only honest if the run reached the end of the list
    // it set out to check. A harness error exits 2 before ever getting here;
    // this catches the quieter version, where a branch was skipped and the wall
    // of PASS lines looks complete.
    const ran = report.passed + report.failed;
    report.check(
      `all ${EXPECTED_ASSERTIONS} assertions actually ran`,
      ran + 1 === EXPECTED_ASSERTIONS,
      `${ran + 1} of ${EXPECTED_ASSERTIONS} — a short run is a failed run, not a pass`
    );

    // --- 10. The list row's time is prep + cook (roadmap 36a) ----------------
    // Owner ruling 2026-09-28. `time` on five bakes is the oven time alone, so
    // the list said "~22 min" for a 27-minute brownie. The arithmetic is unit-
    // tested; what only a browser can show is that the ROW uses it.
    await goto(`${base}/restaurant.html?id=${COLLECTION}`, ".dish-meta");
    const rowMeta = (name) => evalPage(`(() => {
      for (const m of document.querySelectorAll(".dish-meta")) {
        const row = m.closest("li, article, section > div") || m.parentElement;
        if (row && row.textContent.includes(${JSON.stringify(name)})) {
          // What is PAINTED (no .sr-only) and what is SPOKEN (no aria-hidden)
          // differ on purpose since ADR 0141: "~27 min" on screen, "about 27
          // min" to a screen reader. textContent alone would read "~about".
          const text = (drop) => {
            const c = m.cloneNode(true);
            for (const n of c.querySelectorAll(drop)) n.remove();
            return c.textContent;
          };
          return { seen: text(".sr-only"), heard: text("[aria-hidden='true']") };
        }
      }
      return null;
    })()`);
    const brownieMeta = await rowMeta("B's Dope-As Brownie");
    report.check(
      "a bake's list row shows prep + cook, not the oven time alone — marked \"~\" on screen, \"about\" when spoken",
      brownieMeta !== null && brownieMeta.seen.includes("~27 min") && !brownieMeta.seen.includes("about") &&
        brownieMeta.heard.includes("about 27 min") && !brownieMeta.heard.includes("~") &&
        !brownieMeta.seen.includes("22 min"),
      `row reads ${JSON.stringify(brownieMeta)}`
    );
    // Control: prep with no cook must NOT become a half-total ("15 min").
    const soupMeta = await rowMeta("Slow-Cooked Chicken Noodle");
    report.check(
      "a recipe missing either half shows no invented total",
      soupMeta === null || !/\b15 min\b/.test(soupMeta.seen),
      `row reads ${JSON.stringify(soupMeta)}`
    );

    // --- 11. Provenance sits behind the ⓘ beside the name (owner, 2026-09-28)
    // Chosen by the DATA, not by name: the first recipe carrying a source link.
    // The control is a recipe with no credit, which must grow no ⓘ at all.
    const credited = items.find((i) => i.attribution && i.attributionUrl);
    const uncredited = items.find((i) => !i.attribution);
    const creditState = () => evalPage(`(() => {
      const group = document.querySelector(".menu-title-group");
      const btn = group?.querySelector(".caveat-btn");
      const note = group?.querySelector(".caveat-note");
      const a = note?.querySelector("a");
      return {
        btn: !!btn, open: !!note?.classList.contains("is-open"),
        href: a?.getAttribute("href") ?? null, text: note?.textContent ?? null,
        outside: [...document.querySelectorAll(".recipe-credit")].filter((c) => !note?.contains(c)).length,
      };
    })()`);
    await goto(url(credited), ".menu-title-group");
    await click(".menu-title-group .caveat-btn");
    const cr = await creditState();
    report.check(
      "a recipe's source credit opens from the ⓘ beside its name, linking the original",
      cr.btn && cr.open && cr.href === credited.attributionUrl &&
        cr.text === credited.attribution && cr.outside === 0,
      `“${credited.name}”: ${JSON.stringify(cr)}`
    );
    await goto(url(uncredited), ".menu-title-group");
    const un = await creditState();
    report.check(
      "…and a recipe with no credit grows no ⓘ",
      !un.btn,
      `“${uncredited.name}”: ${JSON.stringify(un)}`
    );

    // --- 12. The three actions share ONE row (owner, 2026-09-28) ------------
    // They were stacked down the page at three different widths. Measured at
    // the wide layout, where there is room for all three: one top edge.
    await goto(url(credited), ".recipe-actions");
    await size(WIDE);
    const actions = await evalPage(`["cook-start", "shop-add", "recipe-note-btn"].map((c) => {
      const b = document.querySelector(".recipe-actions ." + c)?.getBoundingClientRect();
      return b ? Math.round(b.top + b.height / 2) : null;
    })`);
    report.check(
      `${WIDE}px: Start cooking, the shopping list and the note sit on one row`,
      actions.every((y) => y !== null) && new Set(actions).size === 1,
      `button midlines ${JSON.stringify(actions)}`
    );

    // --- 13. The tag row: order and labelled collapse (roadmap 350/020) -----
    // Owner-ruled 2026-09-28. Fixture chosen by the DATA: the recipe with the
    // most chip tags, with its alphabetically LAST allergen flagged — so
    // "flagged first" is visible (alphabetical alone would put it last) and
    // the collapse has something to hide.
    const tagged = [...items].sort((a, b) =>
      (b.tags || []).filter(isChipTag).length - (a.tags || []).filter(isChipTag).length)[0];
    const chipTags = (tagged.tags || []).filter(isChipTag);
    const flag = chipTags.filter(isAllergen).sort((a, b) => tagLabel(a).localeCompare(tagLabel(b))).at(-1);
    await evalPage(`localStorage.setItem("faves.p.default.settings.v1",
      JSON.stringify({ diet: { dietary: [], avoid: [${JSON.stringify(flag)}] } }))`);
    await goto(url(tagged), ".dish-tags");
    const tagRowState = () => evalPage(`(() => {
      const r = document.querySelector(".recipe-detail-page .dish-tags");
      const more = r?.querySelector(".tag-more");
      return { chips: [...(r?.querySelectorAll(".tag:not(.tag-more)") || [])].map((c) => c.textContent),
        more: more ? more.textContent : null, expanded: more?.getAttribute("aria-expanded") ?? null };
    })()`);
    const tagFolded = await tagRowState();
    report.check(
      "the reader's own allergen leads the row, loud, even though it sorts last alphabetically",
      chipTags.length > TAG_SHOW_ALL && tagFolded.chips[0] === `⚠ ${ALLERGEN[flag]}`,
      `“${tagged.name}”, ${chipTags.length} tags, flagged ${flag}: ${JSON.stringify(tagFolded)}`
    );
    report.check(
      `past ${TAG_SHOW_ALL} chips the row collapses to ${TAG_LIMIT} behind a control that SAYS what it hides`,
      tagFolded.chips.length === TAG_LIMIT && tagFolded.expanded === "false" &&
        /^(⚠ \+\d+ allergens?|\+\d+ more)/.test(tagFolded.more ?? "") &&
        // …and says ⚠ exactly when an allergen is among the hidden.
        (tagFolded.more ?? "").startsWith("⚠") === (chipTags.filter(isAllergen).length > TAG_LIMIT),
      JSON.stringify(tagFolded)
    );
    await click(".recipe-detail-page .tag-more");
    const tagOpened = await tagRowState();
    report.check(
      "…and one tap shows every tag, with the control now offering to fold them",
      tagOpened.chips.length === chipTags.length && tagOpened.expanded === "true" && tagOpened.more === "Show fewer",
      JSON.stringify(tagOpened)
    );
    // 22d reached the recipe page with the shared module: an allergen this
    // reader did NOT flag is dulled and drops "Contains", as on the menu.
    report.check(
      "an allergen the reader did not flag drops “Contains” on the recipe page too (22d)",
      tagOpened.chips.filter((c) => c.startsWith("⚠")).slice(1).every((c) => !/Contains/.test(c)),
      JSON.stringify(tagOpened.chips)
    );
    // Tap a chip for WHY (roadmap 350/020): the tip quotes the ingredient
    // lines the tagger matched — the dish's own tagNotes, word for word.
    const [noteTag, noteText] = Object.entries(tagged.tagNotes || {})[0] || [];
    const tipSel = `.recipe-detail-page .tag-tip-btn[aria-controls$="-${noteTag}"]`;
    await click(tipSel);
    const tip = await evalPage(`(() => {
      const b = document.querySelector(${JSON.stringify(tipSel)});
      const n = b && document.getElementById(b.getAttribute("aria-controls"));
      return { expanded: b?.getAttribute("aria-expanded"), open: !!n?.classList.contains("is-open"),
        text: n?.textContent ?? null, name: b?.getAttribute("aria-label") ?? null };
    })()`);
    report.check(
      "tapping an allergen chip opens a tip quoting what caused it — the recipe's own ingredient lines",
      !!noteText && noteText.startsWith("From the ingredients:") && tip.open && tip.expanded === "true" &&
        (tip.text ?? "").includes(noteText),
      `${noteTag}: ${JSON.stringify(tip)}`
    );
    await evalPage(`localStorage.removeItem("faves.p.default.settings.v1")`);

    // --- 14. The "may contain" tier (ADR 0136) --------------------------------
    // Owner rulings 110/020 and 350/020 (2026-09-28): trace is NEVER a tag. It
    // is a line in every tip, and a chip only for a reader who FLAGGED it —
    // dashed, "May contain …", never folded away — and it never lights the
    // dish row's accent. Fixture by the DATA: the first recipe carrying trace.
    const traced = items.find((i) => traceEntries(i).length);
    const tFlag = traceEntries(traced ?? {})[0]?.tag;
    const tSource = traceEntries(traced ?? {})[0]?.source;
    const tWord = tFlag ? ALLERGEN[tFlag].replace(/^Contains /, "").toLowerCase() : "";
    const setAvoid = (list) => evalPage(`localStorage.setItem("faves.p.default.settings.v1",
      JSON.stringify({ diet: { dietary: [], avoid: ${JSON.stringify(list)} } }))`);
    // Reads the WHOLE row: the fold is opened first, so an assertion of absence
    // cannot pass on a chip that is merely hidden behind "+N".
    const traceRow = (scope) => evalPage(`(async () => {
      const r = document.querySelector(${JSON.stringify(scope)} + " .dish-tags");
      const folded = [...(r?.querySelectorAll(".tag:not(.tag-more)") || [])].map((c) => c.textContent);
      const more = r?.querySelector(".tag-more");
      if (more && more.getAttribute("aria-expanded") === "false") more.click();
      await new Promise((ok) => requestAnimationFrame(() => ok()));
      const chips = [...(r?.querySelectorAll(".tag:not(.tag-more)") || [])];
      const first = chips.find((c) => !c.classList.contains("tag-trace"));
      const tipOf = (b) => b ? document.getElementById(b.getAttribute("aria-controls"))?.textContent ?? null : null;
      const trace = r?.querySelector(".tag-trace");
      return { folded, all: chips.map((c) => c.textContent), traceChip: trace?.textContent ?? null,
        traceTip: tipOf(trace), firstTip: tipOf(first) };
    })()`);
    await setAvoid([]);
    await goto(url(traced), ".dish-tags");
    const tUn = await traceRow(".recipe-detail-page");
    report.check(
      "a traced allergen the reader did NOT flag is no chip at all — not even behind the fold",
      !!tFlag && tUn.traceChip === null && !tUn.all.some((c) => new RegExp(tWord, "i").test(c)),
      `“${traced?.name}” trace ${JSON.stringify(traceEntries(traced ?? {}))}: ${JSON.stringify(tUn.all)}`
    );
    report.check(
      "…and every tip on the dish still says it: 'May contain traces of …' with its source",
      (tUn.firstTip ?? "").includes(`May contain traces of`) && (tUn.firstTip ?? "").includes(tSource || "∅") &&
        new RegExp(tWord).test(tUn.firstTip ?? ""),
      JSON.stringify(tUn.firstTip)
    );
    await setAvoid([tFlag]);
    await goto(url(traced), ".dish-tags");
    const tFl = await traceRow(".recipe-detail-page");
    report.check(
      "a traced allergen the reader FLAGGED gets a 'May contain' chip, on the FOLDED row, and never 'Contains'",
      tFl.traceChip === `⚠ May contain ${tWord}` && tFl.folded.includes(tFl.traceChip) &&
        !tFl.all.includes(`⚠ ${ALLERGEN[tFlag]}`),
      JSON.stringify(tFl)
    );
    report.check(
      "…whose tip names the source and says it is a warning, not an ingredient",
      (tFl.traceTip ?? "").startsWith("You avoid ") && (tFl.traceTip ?? "").includes(tSource || "∅") &&
        (tFl.traceTip ?? "").includes("Not an ingredient") &&
        // …and names its source ONCE (owner, 2026-09-29: the old tip said
        // "Whittaker's label" twice and made the point three times).
        (tFl.traceTip ?? "").split(tSource || "∅").length === 2,
      JSON.stringify(tFl.traceTip)
    );
    // The collection list draws the same row through menu.js. The row accent
    // (`dish-flagged`) is PRESENT-only by ruling, so a trace must not light it.
    await goto(`${base}/restaurant.html?id=${COLLECTION}`, ".dish-meta");
    const listRow = `#dish-${traced.dishId ?? slug(traced.name)}`;
    const tList = await traceRow(listRow);
    const accent = await evalPage(`document.querySelector(${JSON.stringify(listRow)})?.classList.contains("dish-flagged") ?? null`);
    report.check(
      "on the collection list the same chip shows, and the row's warning accent stays OFF (present-only)",
      tList.traceChip === `⚠ May contain ${tWord}` && accent === false,
      `${JSON.stringify(tList.all)} dish-flagged=${accent}`
    );
    await evalPage(`localStorage.removeItem("faves.p.default.settings.v1")`);

    // --- 15. Ingredients as PARTS (22e step 4, ADR 0138) -----------------------
    // A line carrying its own tags is a fixed, pre-selected option composed by
    // addons.js composeTags at data.js's load seam. Fixture by the DATA: the
    // first recipe with a part that brings an allergen the dish does not carry
    // itself, and the first line with a note.
    const partOf = (i) => ingredientBlocks(i.ingredients).flatMap((b) => b.lines)
      .find((l) => (l.tags || []).some((t) => isAllergen(t) && !(i.ownTags || []).includes(t)));
    const parted = items.find((i) => partOf(i));
    const pLine = parted && partOf(parted);
    const pTag = pLine?.tags.find((t) => isAllergen(t) && !(parted.ownTags || []).includes(t));
    const noted = items.find((i) => ingredientBlocks(i.ingredients).some((b) => b.lines.some((l) => l.note)));
    const nLine = noted && ingredientBlocks(noted.ingredients).flatMap((b) => b.lines).find((l) => l.note);
    await setAvoid([]);
    await goto(url(parted), ".dish-tags");
    const pRow = await traceRow(".recipe-detail-page");
    const pWord = pTag ? ALLERGEN[pTag].replace(/^Contains /, "") : "∅";
    const pChip = await evalPage(`(() => {
      const b = [...document.querySelectorAll(".recipe-detail-page .dish-tags .tag-tip-btn")]
        .find((x) => x.textContent === ${JSON.stringify(`⚠ ${pWord}`)});
      return b ? document.getElementById(b.getAttribute("aria-controls"))?.textContent ?? "" : null;
    })()`);
    report.check(
      "an allergen only an INGREDIENT carries is on the recipe's row, and its tip names that ingredient",
      // Named WITHOUT its amount (owner, 2026-09-29) — and the amount must be
      // gone, not merely the name present, or a tip still quoting "250g …"
      // passes an `includes` on the bare name.
      !!pTag && pRow.all.includes(`⚠ ${pWord}`) &&
        (pChip ?? "").includes(`From the ingredients: ${ingredientName(pLine.text)}`) &&
        (ingredientName(pLine.text) === pLine.text || !(pChip ?? "").includes(pLine.text)),
      `“${parted?.name}” part “${pLine?.text}” → ${pTag}: ${JSON.stringify({ all: pRow.all, tip: pChip })}`
    );
    // The same composition must reach menu.js — the row accent is the loudest
    // signal on a list, and a part's allergen the list missed would be silent.
    await setAvoid([pTag]);
    await goto(`${base}/restaurant.html?id=${COLLECTION}`, ".dish-meta");
    const pList = `#dish-${parted.dishId ?? slug(parted.name)}`;
    const pListRow = await traceRow(pList);
    const pAccent = await evalPage(`document.querySelector(${JSON.stringify(pList)})?.classList.contains("dish-flagged") ?? null`);
    report.check(
      "…and on the collection list, flagged, it is loud AND lights the row's accent (composition at the load seam)",
      pListRow.all.includes(`⚠ ${ALLERGEN[pTag]}`) && pAccent === true,
      `${JSON.stringify(pListRow.all)} dish-flagged=${pAccent}`
    );
    await setAvoid([]);
    // The note: an ⓘ at the end of its line, disclosure()'s behaviour, and a
    // tap that must NOT tick the line it sits on.
    await goto(url(noted), ".recipe-body .ingredients .tick");
    const noteSel = ".recipe-body .ingredients li.has-note .ingredient-note-btn";
    const nBefore = await evalPage(`document.querySelector(${JSON.stringify(noteSel)})?.closest("li")?.querySelector(".tick-box")?.checked ?? null`);
    await click(noteSel);
    const nState = await evalPage(`(() => {
      const b = document.querySelector(${JSON.stringify(noteSel)});
      const n = b && document.getElementById(b.getAttribute("aria-controls"));
      const li = b?.closest("li");
      return { count: document.querySelectorAll(${JSON.stringify(noteSel)}).length,
        line: li?.querySelector(".tick-text")?.textContent ?? null, open: !!n?.classList.contains("is-open"),
        text: n?.textContent ?? null, ticked: li?.querySelector(".tick-box")?.checked ?? null };
    })()`);
    const nWant = ingredientNoteText(nLine);
    report.check(
      "an ingredient's note opens from the ⓘ on its own line — and tapping it does not tick the line",
      !!nWant && nState.open && nState.text === nWant && nState.line === nLine.text &&
        nBefore === false && nState.ticked === false,
      `“${noted?.name}”: ${JSON.stringify(nState)}`
    );
    report.check(
      "…and only lines that carry a note grow an ⓘ",
      nState.count === ingredientBlocks(noted.ingredients).flatMap((b) => b.lines).filter((l) => l.note).length,
      `${nState.count} ⓘ`
    );
    // A part keys its tick on its TEXT, like any line: tick it, scale, still ticked.
    const partBox = `.recipe-body .ingredients li.has-note .tick-box`;
    await click(partBox);
    if (await evalPage(`!!document.querySelector(".scale-row .scale-btn:nth-child(3)")`)) {
      await click(".scale-row .scale-btn:nth-child(3)"); // 2×
    }
    const stillTicked = await evalPage(`document.querySelector(${JSON.stringify(partBox)})?.checked ?? null`);
    report.check(
      "an object ingredient line ticks, and its tick survives a scale change (keyed on its text)",
      stillTicked === true,
      `ticked=${stillTicked}`
    );
    await click(partBox); // leave it as found
    await evalPage(`localStorage.removeItem("faves.p.default.settings.v1")`);

    return report.summary(SITE) ? 0 : 1;
  } finally {
    cdp?.close();
    await stopChrome(chrome?.proc, { keepProfile: opts.keepProfile });
    server.closeAllConnections?.();
    await new Promise((r) => server.close(r));
    if (opts.keepProfile) console.log(`Chrome profile kept at ${profileDir}`);
  }
}

let values;
try {
  ({ values } = parseArgs({
    options: {
      dish: { type: "string" },
      port: { type: "string", default: "0" },
      headed: { type: "boolean", default: false },
      "keep-profile": { type: "boolean", default: false },
      verbose: { type: "boolean", short: "v", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  }));
} catch (err) {
  console.error(`error: ${err.message} (try --help)`);
  process.exit(2);
}
if (values.help) {
  console.log(HELP);
  process.exit(0);
}
const port = Number(values.port);
if (!Number.isInteger(port) || port < 0) {
  console.error("error: --port needs a whole number");
  process.exit(2);
}
try {
  process.exit(
    await run({
      dish: values.dish ?? null,
      port,
      headed: values.headed,
      keepProfile: values["keep-profile"],
      verbose: values.verbose,
    })
  );
} catch (err) {
  // Classified in ONE place (lib/browser.mjs's exitFromError): a missing element
  // is the SITE, and exits 1 naming what it wanted; anything else is the harness,
  // and exits 2 so the two never blur. This used to be decided here, per tool —
  // which is how the exit-1 verdict was quietly swallowed in eight of fifteen.
  exitFromError(err);
}
