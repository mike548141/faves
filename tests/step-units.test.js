// Measures inside method steps, for a US-customary reader (ROADMAP 18e (a),
// ADR 0172). Every expected figure was worked out by hand from the rules in the
// ADR (1 in = 2.54 cm exactly; the US cup and ounce as in ADR 0170), not copied
// from a run. CORPUS marks a step taken verbatim from site/data/restaurants/.

import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

import { convertStep, convertStepDetailed, convertStepMeasures } from "../site/js/step-units.js";
import { convertLine } from "../site/js/cooking-units.js";
import { convertTemperatures, IMPERIAL_USAGE, METRIC_USAGE } from "../site/js/units.js";
import { localUnits } from "../site/js/locale.js";

const US = IMPERIAL_USAGE;
const to = (text, units = US) => convertStepMeasures(text, units);

// --- Every step of every recipe the app renders -----------------------------------

const DIR = new URL("../site/data/restaurants/", import.meta.url);
/** [file, dish name, step index, step] for every method step in the shipped data. */
function corpus() {
  const rows = [];
  for (const f of readdirSync(DIR).filter((n) => n.endsWith(".json")).sort()) {
    const walk = (o, name) => {
      if (Array.isArray(o)) return o.forEach((v) => walk(v, name));
      if (!o || typeof o !== "object") return;
      if (Array.isArray(o.steps)) o.steps.forEach((s, i) => typeof s === "string" && rows.push([f, o.name ?? name, i, s]));
      for (const v of Object.values(o)) walk(v, o.name ?? name);
    };
    walk(JSON.parse(readFileSync(new URL(f, DIR), "utf8")), f);
  }
  return rows;
}
const STEPS = corpus();

test("the corpus is what these tests were written against", () => {
  assert.ok(STEPS.length >= 100, `only ${STEPS.length} steps found: the walk is broken, not the data`);
});

test("a metric, NZ, GB or no-signal reader gets every step of the corpus back BYTE-IDENTICAL", () => {
  const gb = localUnits({ timezone: "Europe/London", languages: ["en-GB"] });
  const nz = localUnits({ timezone: "Pacific/Auckland", languages: ["en-NZ"] });
  for (const units of [METRIC_USAGE, "metric", undefined, gb, nz, localUnits({ timezone: null, languages: [undefined] })]) {
    for (const [file, name, i, step] of STEPS) {
      assert.equal(convertStepMeasures(step, units), step, `${file} ${name} step ${i + 1}`);
      assert.equal(convertStepDetailed(step, units).changes.length, 0);
    }
  }
});

test("a US reader: only the listed measure substrings differ, in every step of the corpus", (t) => {
  const changed = [];
  for (const [file, name, i, step] of STEPS) {
    const { text, changes } = convertStepDetailed(step, US);
    // Put each rewritten span back, left to right: what is left must be the
    // original EXACTLY. That is the proof that nothing outside a listed span moved.
    let rebuilt = text;
    let cursor = 0;
    for (const { from, to: shown } of changes) {
      const at = rebuilt.indexOf(shown, cursor);
      assert.ok(at >= 0, `${name} step ${i + 1}: "${shown}" not found in its own output`);
      rebuilt = rebuilt.slice(0, at) + from + rebuilt.slice(at + shown.length);
      cursor = at + from.length;
    }
    assert.equal(rebuilt, step, `${name} step ${i + 1} changed outside its listed spans`);
    for (const c of changes) changed.push(`${name} step ${i + 1}: "${c.from}" → "${c.to}"`);
  }
  t.diagnostic(`${STEPS.length} steps; ${changed.length} measures rewritten:\n  ${changed.join("\n  ")}`);
  // Hand-checked: 20 cm = 7.874 in, within 1.6% of a whole 8 (a tin); 4 mm = 0.157 in
  // and 5 mm = 0.197 in are both 3 sixteenths (a ruler reading); 20 x 20 cm sits
  // inside "square serving dish (about…" so it is a tin, 8 x 8; 7 cm = 2.756 in is
  // 2¾ to the eighth; 0.5 cm = 0.197 in is 3/16. "1 cup of flour" is in the
  // corpus too and reads "1 cup" either way (an NZ cup is 1.057 US cups, which a
  // cup measure can only write as 1), so it is not a change. The waffles' other
  // 1¾ is 1.849 US cups, 1⅞ to the eighth, and the two still add up to the line
  // (2¾ is 2.906, 2⅞).
  assert.deepEqual(changed, [
    'Gingerbread Cookies step 6: "4–5mm" → "3/16 inch"',
    'Liège Waffles step 2: "1¾ cups" → "1⅞ cups"',
    'Orange Yoghurt Cake step 1: "a 20cm" → "an 8-inch"',
    'Tiramisu step 1: "20 x 20cm" → "8 x 8 inches"',
    'Chocolate Lava Cakes step 1: "7cm" → "2¾ inches"',
    'Chocolate Lava Cakes step 4: "0.5cm" → "3/16 inch"',
  ]);
});

test("temperatures in a step are still units.js's: measures alone leave °C, convertStep does both", () => {
  const oven = "Pour into a tin and bake at 190°C for 25 minutes.";
  assert.equal(to(oven), oven);
  assert.equal(convertStep("Bake in a 20cm tin at 180°C.", US), "Bake in an 8-inch tin at 355°F.");
  assert.equal(convertStep("Bake in a 20cm tin at 180°C.", METRIC_USAGE), "Bake in a 20cm tin at 180°C.");
  for (const [, , , step] of STEPS) {
    assert.equal(convertStep(step, US), convertTemperatures(convertStepMeasures(step, US), US));
  }
});

// --- Tins: a dimension a US cook owns in whole inches ------------------------------

test("a tin in cm is the whole-inch tin a US cook owns", () => {
  // cm / 2.54, nearest whole inch: 15→5.91, 18→7.09, 20→7.87, 22→8.66, 23→9.06,
  // 24→9.45, 25→9.84, 26→10.24, 28→11.02, 30→11.81.
  const want = { 15: 6, 18: 7, 20: 8, 22: 9, 23: 9, 24: 9, 25: 10, 26: 10, 28: 11, 30: 12 };
  for (const [cm, inch] of Object.entries(want)) {
    assert.equal(to(`Line a ${cm}cm cake tin.`).replace(/^Line an? /, ""), `${inch}-inch cake tin.`, `${cm} cm`);
  }
  assert.equal(to("Prepare a 20 cm springform tin."), "Prepare an 8-inch springform tin.", "a space before the unit reads the same");
  assert.equal(to("a 25cm round baking pan"), "a 10-inch round baking pan");
});

test("a tin that is not within 6% of a whole inch is taken to the half, not forced", () => {
  // 19 cm = 7.48 in: 7 would be 6.4% small. Half inches are the generic ruler.
  assert.equal(to("a 19cm tin"), "a 7½-inch tin");
});

test("a rectangular tin keeps both sides, and a range of tins stays a range", () => {
  // 30 x 20 cm = 11.81 x 7.87 → 12 x 8; 33 x 23 = 12.99 x 9.06 → 13 x 9.
  assert.equal(to("a 30 x 20cm baking tray"), "a 12 x 8 inches baking tray");
  assert.equal(to("a 33x23cm roasting dish"), "a 13x9 inches roasting dish");
  assert.equal(to("a 20–23cm tin"), "an 8–9-inch tin");
});

test("the article follows the figure: an 8-inch, a 9-inch, a 3¼-inch ring", () => {
  assert.equal(to("A 20cm tin"), "An 8-inch tin");
  assert.equal(to("Use an 8cm ring"), "Use a 3¼-inch ring");
  assert.equal(to("Use a 23cm tin"), "Use a 9-inch tin");
  assert.equal(to("Use a 28cm tin"), "Use an 11-inch tin");
});

// --- Other lengths: a ruler reading --------------------------------------------------

test("a thickness is a ruler reading: sixteenths under an inch, and 4–5 mm is one figure", () => {
  // 3 mm 0.118 → ⅛; 4 mm → 3/16 (0.157×16 = 2.52); 6 mm 0.236 → ¼ (3.78→4); 10 mm 0.394 → ⅜ (6.3→6).
  assert.equal(to("Roll to 3mm."), "Roll to ⅛ inch.");
  assert.equal(to("Roll to about 4–5mm and cut."), "Roll to about 3/16 inch and cut.");
  assert.equal(to("Roll to 6mm."), "Roll to ¼ inch.");
  assert.equal(to("Roll to 1cm."), "Roll to ⅜ inch.");
  assert.equal(to("Slice 5–10mm thick."), "Slice 3/16–⅜ inch thick.");
});

test("past an inch the grid coarsens, so a figure is never far from the truth", () => {
  // 2.5 cm = 0.984 → 16/16 = 1 inch; 7 cm 2.756 → 2¾ (eighths); 12 cm 4.72 → 4¾ (quarters);
  // 20 cm 7.87 → 8 (halves); 40 cm 15.75 → 16 (whole).
  assert.equal(to("cut 2.5cm pieces"), "cut 1-inch pieces");
  assert.equal(to("about 7cm across"), "about 2¾ inches across");
  assert.equal(to("about 12cm across"), "about 4¾ inches across");
  assert.equal(to("a 20cm square, cut in half"), "an 8-inch square, cut in half");
  assert.equal(to("about 40cm long"), "about 16 inches long");
});

test("a length with no honest spelling is left as written", () => {
  assert.equal(to("a 1mm slice"), "a 1mm slice", "1 mm is 0.039 in: a sixteenth would be 59% thick");
  assert.equal(to("a 2mm slice"), "a 2mm slice");
});

// --- 260/070: the three shapes the step rewrite used to leave odd ---------------------

test("260/070 (1) a length that modifies a noun is -inch, tin word or not; one that does not is plain", () => {
  // The noun after the figure is what decides it, not whether it is a tin.
  assert.equal(to("Bake a 20cm cake."), "Bake an 8-inch cake.");
  assert.equal(to("Roll into a 20cm round."), "Roll into an 8-inch round.");
  assert.equal(to("Cut into 2.5cm pieces."), "Cut into 1-inch pieces.");
  assert.equal(to("Use a 4cm cutter."), "Use a 1⅝-inch cutter.");
  assert.equal(to("Fill an 8cm ring."), "Fill a 3¼-inch ring.", "-ing nouns are nouns");
  assert.equal(to("a 5–7cm cutter"), "a 2–2¾-inch cutter", "a range modifies too");
  // …and the other side: a figure followed by a preposition, an adverb, a dimension
  // word, a conjunction or a verb form is a measurement, not a modifier.
  assert.equal(to("about 7cm across"), "about 2¾ inches across");
  assert.equal(to("Roll to about 4–5mm and cut."), "Roll to about 3/16 inch and cut.");
  assert.equal(to("Slice 5–10mm thick."), "Slice 3/16–⅜ inch thick.");
  assert.equal(to("Roll out to 3mm using a pin."), "Roll out to ⅛ inch using a pin.", "a verb is not the noun measured");
  assert.equal(to("Roll to 6mm."), "Roll to ¼ inch.", "nothing follows");
  assert.equal(to("Make it 5cm, then cut"), "Make it 2 inches, then cut", "a comma ends the phrase");
  assert.equal(to("a 7cm long strip"), "a 2¾ inches long strip");
  assert.equal(to("Cut 2cm of the end."), "Cut 13/16 inch of the end.");
});

test("260/070 (2) a metric bracket restating an imperial figure is left as written, never converted", () => {
  for (const s of [
    "Line a 10 inch (25cm) cake pan.", "Line a 10-inch (25cm) cake pan.", "Line a 10 inch (about 25cm) pan.",
    "Roll to ½ inch (1cm) thick.", "Add 8 oz (225g) butter.", "Add 2 lb (900g) of potatoes.", "Add 1 pint (500ml) of cream.",
  ]) {
    assert.equal(to(s), s, s);
  }
  // The head is still never LOST: a bracket is not read as a head, and a metric
  // head with an imperial-looking word elsewhere still converts.
  assert.equal(to("Use a 20cm tin (8 inch)."), "Use an 8-inch tin (8 inch).");
  assert.equal(to("Stir in (25cm) tin"), "Stir in (10 inches) tin", "'in' without a figure is a preposition, not an inch");
  // Nothing outside the bracket moves either: a temperature and a metric head beside it.
  assert.equal(convertStep("Bake in a 10 inch (25cm) pan at 180°C.", US), "Bake in a 10 inch (25cm) pan at 355°F.");
});

test("260/070 (3) cook mode's timer notification is built through convertStep", () => {
  // The notification is a system alert drawn outside the page and is observable in
  // cook_check (12c, a US zone ring); this is the source half, so the call cannot be
  // taken out without a unit test going red on a machine with no browser.
  const src = readFileSync(new URL("../site/js/cook-ui.js", import.meta.url), "utf8");
  assert.match(src, /body: `\$\{s\.label\}\. \$\{shown\(s\.index, settings\.get\(\)\.units\)\}`/);
  assert.doesNotMatch(src, /body: `\$\{s\.label\}\. \$\{steps\[s\.index\]\}`/);
});

// --- Volume and weight: the SAME answer as the ingredient line --------------------------

test("a step and the ingredient line it came from agree on a volume or a weight", () => {
  for (const amount of ["1 cup", "1½ cups", "2¼ cups", "250ml", "500ml", "60 ml", "15ml", "2L", "100g", "225g", "250g", "500g", "1kg", "½ cup", "3 tbsp", "5 tsp"]) {
    const line = convertLine(`${amount} plain flour`, US);
    assert.equal(line.status, "converted", amount);
    assert.equal(to(`Add ${amount} of flour now.`), `Add ${line.text.replace(/ plain flour$/, "")} of flour now.`, amount);
  }
});

test("CORPUS: '1 cup of flour' is the same cup the ingredient line reads", () => {
  const step = STEPS.find(([, , , s]) => s.includes("1 cup of flour"))[3];
  assert.equal(to(step), step); // 250 ml = 1.057 US cups, written 1 cup
  assert.equal(convertLine("1 cup plain flour", US).text, "1 cup plain flour");
});

test("a range in one vessel stays a range; one that spans two is left as written", () => {
  assert.equal(to("Add 1–1½ cups of water"), "Add 1–1⅝ cups of water");
  assert.equal(to("a 1.5–2L ovenproof dish"), "a 1½–2 qt ovenproof dish");
  assert.equal(to("Pour 50–100ml"), "Pour 50–100ml", "3⅓ tbsp to ⅜ cup: two vessels");
  assert.equal(to("Weigh 500–600g"), "Weigh 500–600g", "pounds and ounces do not make a range");
});

test("a count before a measure is not converted: 2 x 400g", () => {
  assert.equal(to("Add 2 x 400g tins of tomatoes"), "Add 2 x 14 oz tins of tomatoes");
});

test("a bracket of the same kind goes, one of another kind is converted", () => {
  assert.equal(to("Add 1½ cups (375ml) of milk"), "Add 1⅝ cups of milk");
  assert.equal(to("Add 3 tbsp (45g) butter"), "Add 3 tbsp (1½ oz) butter");
});

// --- What is NOT a measure --------------------------------------------------------------

test("words, times, money and counts that look like a measure are not touched", () => {
  for (const s of [
    "Cook for 5 minutes, then rest 10–12 minutes.", "Add 2 garlic cloves and 3 large eggs.", "a $2 coin and £5 note",
    "Pour into a 10-inch cake pan.", "in 30-second bursts", "Preheat to 180°C (bake).", "makes 21", "5 gallons",
    "1/2 the dough", "step 3 of 9", "Serves 4–6 people", "Rest 2 hours, then 1 more",
  ]) {
    assert.equal(to(s), s, s);
  }
});

test("a measure word must END: 'g' is not the start of 'garlic', 'l' not of 'lemon'", () => {
  assert.equal(to("2 garlic, 1 lemon, 3 limes, 5 mixed"), "2 garlic, 1 lemon, 3 limes, 5 mixed");
});

test("a non-string or an unknown units value is returned as it came", () => {
  assert.equal(convertStepMeasures(undefined, US), undefined);
  assert.equal(convertStepMeasures(7, US), 7);
  assert.equal(to("a 20cm tin", "imperial"), "an 8-inch tin");
  assert.equal(to("a 20cm tin", "nonsense"), "a 20cm tin");
});

// --- The surfaces cannot bypass it ------------------------------------------------------

test("every surface that draws a method step goes through convertStep, directly or through showStep", () => {
  const read = (f) => readFileSync(new URL(`../site/js/${f}`, import.meta.url), "utf8");
  // The collection preview has no scale control, so it needs no tin suggestion and
  // calls convertStep itself; the recipe page and cook mode go through vessels.js's
  // showStep (ADR 0175), which is convertStep plus the suggestion. Neither may
  // call convertTemperatures on a step alone: that is how a surface would keep °F
  // and lose inches.
  const via = { "menu.js": /import \{ convertStep \} from "\.\/step-units\.js"/, "recipe.js": /import \{ showStepParts \} from "\.\/vessels\.js"/, "cook-ui.js": /import \{ showStep, showStepParts \} from "\.\/vessels\.js"/ };
  for (const [f, importLine] of Object.entries(via)) {
    const src = read(f);
    assert.match(src, importLine, f);
    assert.doesNotMatch(src, /convertTemperatures\((?:step|steps\[)/, `${f} still converts a step's temperature alone`);
    if (f !== "menu.js") assert.doesNotMatch(src, /\bconvertStep\(/, `${f} bypasses showStep`);
  }
  assert.match(read("vessels.js"), /convertStep\(stepWithVessels\(step, vessels, scale\), units\)/);
});
