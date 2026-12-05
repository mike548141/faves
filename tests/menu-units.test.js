// A restaurant dish's own measures, BESIDE the menu's words, in the reader's units
// (ROADMAP 260/060, ADR 0173). Every expected figure in the hand-worked tests was
// computed from the definitions in the ADR (1 in = 2.54 cm, 1 US fl oz = 29.5735 ml,
// 1 oz = 28.3495 g, 1 lb = 453.592 g, 1 US qt = 946.353 ml), not copied from a run.
// The corpus tests read every dish of every restaurant in site/data/restaurants/.

import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

import { convertDishText, convertMenuMeasures, dishText, venueText } from "../site/js/menu-units.js";
import { IMPERIAL_USAGE, METRIC_USAGE } from "../site/js/units.js";
import { localUnits } from "../site/js/locale.js";

const US = IMPERIAL_USAGE;
const NZ = METRIC_USAGE;
const nz = (text, item = {}, field = "desc") => convertDishText(item, field, text, NZ).text;
const us = (text, item = {}, field = "desc") => convertDishText(item, field, text, US).text;

// --- The corpus: every name and description a restaurant menu draws -------------------

const DIR = new URL("../site/data/restaurants/", import.meta.url);
/** [venue, dish item, field, text] for every dish name and description of every non-recipe venue. */
function corpus() {
  const rows = [];
  for (const f of readdirSync(DIR).filter((n) => n.endsWith(".json")).sort()) {
    const venue = JSON.parse(readFileSync(new URL(f, DIR), "utf8"));
    if (venue.kind === "recipes") continue;
    for (const section of venue.menu ?? []) {
      for (const item of section.items ?? []) {
        for (const field of ["name", "desc"]) if (typeof item[field] === "string") rows.push([f.replace(/\.json$/, ""), item, field, item[field]]);
      }
    }
  }
  return rows;
}
const ROWS = corpus();

/**
 * [venue, kind, id, text] for the other texts a menu draws with the reader's figure beside
 * them (ADR 0176): a section's heading and notes, a dish's `unit` ("per 100 g"), and an
 * add-on option's label. NOT a dish's image `alt` (an accessible name, left raw) and not a
 * group's name (no corpus group carries a measure; the picker draws it as written).
 */
function otherCorpus() {
  const rows = [];
  for (const f of readdirSync(DIR).filter((n) => n.endsWith(".json")).sort()) {
    const venue = JSON.parse(readFileSync(new URL(f, DIR), "utf8"));
    if (venue.kind === "recipes") continue;
    const v = f.replace(/\.json$/, "");
    for (const section of venue.menu ?? []) {
      rows.push([v, "heading", section.sectionId, section.section]);
      rows.push([v, "note", section.sectionId, section.note]);
      rows.push([v, "available note", section.sectionId, section.available?.note]);
      for (const item of section.items ?? []) rows.push([v, "unit", item.dishId, item.unit]);
    }
    for (const group of venue.addOnGroups ?? []) {
      for (const option of group.options ?? []) rows.push([v, "option", `${group.id}/${option.id}`, option.name]);
    }
  }
  return rows.filter((r) => typeof r[3] === "string");
}
const OTHER = otherCorpus();
const otherChanges = (units, text) => convertMenuMeasures(text, units).changes;
const FIXTURE = new URL("./fixtures/menu-units-changes.json", import.meta.url);

/** The reader's full change list as stable text: one line per inserted figure. */
function changeList(units) {
  const lines = [];
  for (const [venue, item, field, text] of ROWS) {
    for (const c of convertDishText(item, field, text, units).changes) {
      lines.push(`${venue} · ${item.dishId} · ${field}: ${c.measure.trim()}${c.insert}`);
    }
  }
  // The dish lines above are unchanged from ADR 0173; the other surfaces follow them.
  for (const [venue, kind, id, text] of OTHER) {
    for (const c of otherChanges(units, text)) lines.push(`${venue} · ${id} · ${kind}: ${c.measure.trim()}${c.insert}`);
  }
  return lines;
}

test("the corpus is what these tests were written against", () => {
  assert.ok(ROWS.length >= 2000, `only ${ROWS.length} texts found: the walk is broken, not the data`);
});

test("only the listed figures differ, and taking them out gives the raw text back, for a NZ and a US reader", () => {
  for (const units of [NZ, US]) {
    for (const [venue, item, field, text] of ROWS) {
      const { text: shown, changes } = convertDishText(item, field, text, units);
      // Delete each insertion from the output, right to left: what is left must be the
      // original EXACTLY. That is "beside, never instead" proved for every dish.
      let rebuilt = shown;
      let delta = 0;
      const placed = changes.map((c) => ({ ...c, out: c.at + delta, ...(delta += c.insert.length, {}) }));
      for (const c of placed.reverse()) {
        assert.equal(rebuilt.slice(c.out, c.out + c.insert.length), c.insert, `${venue} ${item.dishId} ${field}: insertion not where it says`);
        rebuilt = rebuilt.slice(0, c.out) + rebuilt.slice(c.out + c.insert.length);
      }
      assert.equal(rebuilt, text, `${venue} ${item.dishId} ${field} changed outside its listed insertions`);
      for (const c of changes) assert.match(c.insert, /^ [(\[][^()[\]]+[)\]]$/, "an insertion is one bracketed figure");
      // The raw text is also still a prefix-by-slices of the output: nothing was reworded.
      if (!changes.length) assert.equal(shown, text);
    }
  }
});

test("the other surfaces: taking the insertions out gives the raw heading, note, unit and option label back", () => {
  assert.ok(OTHER.length >= 1000, `only ${OTHER.length} texts found: the walk is broken, not the data`);
  for (const units of [NZ, US]) {
    for (const [venue, kind, id, text] of OTHER) {
      const { text: shown, changes } = convertMenuMeasures(text, units);
      let rebuilt = shown;
      let delta = 0;
      const placed = changes.map((c) => ({ ...c, out: c.at + delta, ...(delta += c.insert.length, {}) }));
      for (const c of placed.reverse()) rebuilt = rebuilt.slice(0, c.out) + rebuilt.slice(c.out + c.insert.length);
      assert.equal(rebuilt, text, `${venue} ${id} ${kind} changed outside its listed insertions`);
      assert.equal(venueText(text, units), shown, "venueText is the same rewrite as the dish's");
    }
  }
});

test("a measure already in the reader's units is never converted", () => {
  // The NZ reader's changes are ONLY imperial measures; the US reader's ONLY metric ones.
  const imperialWord = /(?:inch|oz|ounce|lbs?\b|pound|quart|qt\b)/i;
  for (const [venue, item, field, text] of ROWS) {
    for (const c of convertDishText(item, field, text, NZ).changes) assert.match(c.measure, imperialWord, `${venue} ${item.dishId}: ${c.measure} is the NZ reader's own`);
    for (const c of convertDishText(item, field, text, US).changes) assert.doesNotMatch(c.measure, imperialWord, `${venue} ${item.dishId}: ${c.measure} is the US reader's own`);
  }
  for (const [venue, kind, id, text] of OTHER) {
    for (const c of otherChanges(NZ, text)) assert.match(c.measure, imperialWord, `${venue} ${id} ${kind}: ${c.measure} is the NZ reader's own`);
    for (const c of otherChanges(US, text)) assert.doesNotMatch(c.measure, imperialWord, `${venue} ${id} ${kind}: ${c.measure} is the US reader's own`);
  }
});

test("every non-US reader gets the NZ reader's list, and a stale or unknown units value reads as metric", () => {
  const want = changeList(NZ);
  const gb = localUnits({ timezone: "Europe/London", languages: ["en-GB"] });
  const nzl = localUnits({ timezone: "Pacific/Auckland", languages: ["en-NZ"] });
  for (const units of [gb, nzl, "metric", undefined, "nonsense", localUnits({ timezone: null, languages: [undefined] })]) {
    assert.deepEqual(changeList(units), want);
  }
  assert.deepEqual(changeList("imperial"), changeList(US));
});

test("the full change list for each reader, asserted exactly: a new menu measure fails until a person reads it", (t) => {
  const nzList = changeList(NZ);
  const usList = changeList(US);
  t.diagnostic(`${ROWS.length} texts; NZ reader ${nzList.length} figures, US reader ${usList.length} figures`);
  if (process.env.MENU_UNITS_UPDATE === "1") {
    writeFileSync(FIXTURE, `${JSON.stringify({ nz: nzList, us: usList }, null, 1)}\n`);
  }
  const want = JSON.parse(readFileSync(FIXTURE, "utf8"));
  assert.deepEqual(nzList, want.nz);
  assert.deepEqual(usList, want.us);
});

test("the NZ reader's list, read by hand: six pizzas' two sizes, four cups, nothing for the burger", () => {
  // 12 in = 30.48 cm, 16 in = 40.64 cm, two significant figures; 6/8/12 US fl oz = 177.4,
  // 236.6, 354.9 ml, two significant figures. Quarter Pounder is marked a name.
  const list = changeList(NZ);
  assert.equal(list.filter((l) => l.startsWith("abrakebabra")).length, 12);
  assert.equal(list.filter((l) => l.includes("12 inch (30 cm)")).length, 6);
  assert.equal(list.filter((l) => l.includes("16 inch (41 cm)")).length, 6);
  assert.ok(list.some((l) => l.endsWith("huskee-keep-cup-6oz · name: 6oz (180 ml)")));
  assert.ok(list.some((l) => l.endsWith("huskee-keep-cup-8oz · name: 8oz (240 ml)")));
  assert.ok(list.some((l) => l.endsWith("huskee-keep-cup-12oz · name: 12oz (350 ml)")));
  assert.ok(list.some((l) => l.endsWith("takeaway-6oz · name: 6oz (180 ml)")));
  assert.ok(!list.some((l) => /pounder/i.test(l)), "a name is never converted");
});

// --- Hand-worked conversions ----------------------------------------------------------

test("the owner's examples: a quart, a 12 inch pizza, an 8oz cup, and a Quarter Pounder that stays", () => {
  assert.equal(nz("Waffles and a quart of ice cream"), "Waffles and a quart (950 ml) of ice cream"); // 946.35 ml
  assert.equal(nz("Turkish pizza. 12 inch $18.00; 16 inch $27.00."), "Turkish pizza. 12 inch (30 cm) $18.00; 16 inch (41 cm) $27.00.");
  assert.equal(nz("Flat white 8oz", { measure: "fluid" }, "name"), "Flat white 8oz (240 ml)");
  assert.equal(nz("Quarter Pounder", {}, "name"), "Quarter Pounder (110 g)", "unmarked, the parser WOULD convert it");
  assert.equal(nz("Quarter Pounder", { measure: "name" }, "name"), "Quarter Pounder");
});

test("a bare oz is the weight ounce unless the dish says fluid", () => {
  assert.equal(nz("8oz sirloin"), "8oz (230 g) sirloin"); // 226.8 g
  assert.equal(nz("8oz cup", { measure: "fluid" }), "8oz (240 ml) cup");
  assert.equal(nz("8 fl oz glass"), "8 fl oz (240 ml) glass", "fl oz needs no marker");
  assert.equal(nz("8 ounces of cream"), "8 ounces (230 g) of cream");
});

test("a marker is scoped: 'name' spares the NAME only, the description still converts", () => {
  const item = { measure: "name" };
  assert.equal(dishText(item, "name", "Quarter Pounder", NZ), "Quarter Pounder");
  assert.equal(dishText(item, "desc", "A quarter pound patty", NZ), "A quarter pound (110 g) patty");
});

test("a US reader: metric measures get a US figure beside, within one dimension", () => {
  // 330 ml = 11.16 fl oz → 11; 250 ml = 8.45 → 8½; 1.5 L = 50.7 → 51; 1 L = 33.8 → 34; 75 ml = 2.54 → 2½;
  // 100 ml = 3.38 → 3½ (quarters below 4); 600 ml = 20.3 → 20 (whole from 16).
  assert.equal(us("Coke 330ml", {}, "name"), "Coke 330ml (11 fl oz)");
  assert.equal(us("a 250ml drink"), "a 250ml (8½ fl oz) drink");
  assert.equal(us("Coke 1.5L", {}, "name"), "Coke 1.5L (51 fl oz)");
  assert.equal(us("Water 1L", {}, "name"), "Water 1L (34 fl oz)");
  assert.equal(us("Oporto. 75ml."), "Oporto. 75ml (2½ fl oz).");
  assert.equal(us("Mini Tub 100ml", {}, "name"), "Mini Tub 100ml (3½ fl oz)");
  assert.equal(us("a 600ml bottle"), "a 600ml (20 fl oz) bottle");
  // 150 g = 5.29 oz → 5¼ (ingredient lines' own ladder); 250 g = 8.82 → 9; 350 g = 12.35 → 12½;
  // 1 kg = 35.27 oz = 2.2 lb; 454 g is a pound; 10 g = 0.35 oz → ⅜.
  assert.equal(us("150g patty"), "150g (5¼ oz) patty");
  assert.equal(us("250gm Lamb rump", {}, "name"), "250gm (9 oz) Lamb rump");
  assert.equal(us("350g chicken"), "350g (12½ oz) chicken");
  assert.equal(us("1kg of pork ribs"), "1kg (2.2 lb) of pork ribs");
  assert.equal(us("a 454g block"), "a 454g (1 lb) block");
  assert.equal(us("caviar 10g", {}, "name"), "caviar 10g (⅜ oz)");
  // 30 cm = 11.81 in → 12 (halves to 12 in); 2 cm = 0.787 in → 12.6 sixteenths → 13/16 (a ruler).
  assert.equal(us("a 30 cm pizza"), "a 30 cm (12 inches) pizza");
  assert.equal(us("2cm thick"), "2cm (13/16 inch) thick");
});

test("spelled-out units and word-numbers: a litre, half a kilo, a pound", () => {
  assert.equal(us("A litre jug"), "A litre (34 fl oz) jug");
  assert.equal(us("Half a kilo of marinated ribs"), "Half a kilo (1.1 lb) of marinated ribs"); // 500 g = 17.6 oz
  assert.equal(nz("half a pound of fries"), "half a pound (230 g) of fries"); // 226.8 g
  assert.equal(nz("two pounds of mussels"), "two pounds (910 g) of mussels"); // 907.2 g
  assert.equal(nz("a half gallon"), "a half gallon", "gallon is not a unit it knows: left as written");
  assert.equal(nz("a gram"), "a gram", "a metric word-number is not the NZ reader's to convert");
});

test("a measure with no honest spelling is left as written, never rounded to nothing", () => {
  assert.equal(us("a 5g sachet"), "a 5g sachet", "5 g is 0.18 oz: ¼ would be 42% out");
});

test("a bracket the menu already wrote beside the figure is not doubled", () => {
  assert.equal(nz("8oz (240ml) cup", { measure: "fluid" }), "8oz (240ml) cup");
  assert.equal(us("Pint (473ml)", {}, "name"), "Pint (473ml [16 fl oz])", "a figure INSIDE a bracket takes a square one");
  assert.equal(us("Caviar (10g or 14g)", {}, "name"), "Caviar (10g [⅜ oz] or 14g [½ oz])");
});

test("not a measure of its own: a count, a range, a slash pair", () => {
  assert.equal(us("2 x 400g tins"), "2 x 400g tins");
  assert.equal(us("10g–14g"), "10g–14g");
  assert.equal(us("285ml/425ml on tap"), "285ml/425ml on tap");
  assert.equal(nz("12 inch – 16 inch"), "12 inch – 16 inch");
  assert.equal(nz("10-12 inch"), "10-12 inch");
});

test("words that look like a measure are not one", () => {
  for (const s of [
    "Takeaway Cup", "a cup of tea", "soft serve in a cup", "Pint glass", "a pint of lager", "2 garlic cloves", "1841 slaw", "5 large eggs",
    "a 5m walk", "ready in 5m", "Glenkinchie 12yr old", "$18.00", "99% fat free", "L&P", "Half Baked", "an inchworm", "1 gallery",
  ]) {
    assert.equal(nz(s), s, `${s} (NZ)`);
    assert.equal(us(s), s.replace("a litre-less"), `${s} (US)`);
  }
});

test("a hyphen between figure and unit is read: 12-inch", () => {
  assert.equal(nz("a 12-inch pizza"), "a 12-inch (30 cm) pizza");
});

test("a non-string, and a dish with no marker, are handled", () => {
  assert.deepEqual(convertMenuMeasures(undefined, US), { text: undefined, changes: [] });
  assert.equal(dishText(undefined, "name", "Coke 330ml", US), "Coke 330ml (11 fl oz)");
});

// --- The marker is real: it changes something, and it is the only thing that does ---------

test("every marked dish in the corpus would be converted without its marker", () => {
  const marked = ROWS.filter(([, item, field]) => item.measure && field === "name");
  assert.ok(marked.length >= 6, "the corpus marks names today; if none, this test proves nothing");
  for (const [venue, item, , text] of marked) {
    const bare = { ...item };
    delete bare.measure;
    const without = convertDishText(bare, "name", text, NZ).changes.length;
    assert.ok(without > 0, `${venue} ${item.dishId}: measure=${item.measure} marks a name nothing would convert`);
    if (item.measure === "name") assert.equal(convertDishText(item, "name", text, NZ).changes.length, 0, `${venue} ${item.dishId}`);
  }
});

test("the dishes marked a name are the burgers, and a fluid marker flips oz from grams to ml", () => {
  const names = ROWS.filter(([, item, field]) => item.measure === "name" && field === "name").map(([v, item]) => `${v}/${item.dishId}`);
  assert.deepEqual(names, ["mcdonalds/quarter-pounder", "mcdonalds/double-quarter-pounder"]);
  for (const [venue, item, field, text] of ROWS.filter(([, item, f]) => item.measure === "fluid" && f === "name")) {
    const { changes } = convertDishText(item, field, text, NZ);
    assert.ok(changes.length && changes.every((c) => /ml\)$/.test(c.insert)), `${venue} ${item.dishId}: fluid reads ml`);
    const bare = { ...item };
    delete bare.measure;
    assert.ok(convertDishText(bare, field, text, NZ).changes.every((c) => /g\)$/.test(c.insert)), `${venue} ${item.dishId}: unmarked reads grams`);
  }
});

// --- The other surfaces (ADR 0176): heading, note, unit, option label -------------------------

test("a section heading and its notes carry the figure beside the venue's words", () => {
  // 330 ml = 11.16 fl oz → 11. The heading sits in a bracket already, so the figure takes a square one.
  assert.equal(venueText("Beer (330ml)", US), "Beer (330ml [11 fl oz])");
  assert.equal(venueText("Beer (330ml)", NZ), "Beer (330ml)");
  // 125 ml = 4.23 fl oz → 4; 285ml/425ml is a slash pair and stays whole (ADR 0173 §1).
  assert.equal(venueText("125ml glass. Happy Hour 4pm–6pm.", US), "125ml (4 fl oz) glass. Happy Hour 4pm–6pm.");
  assert.equal(venueText("285ml/425ml sizes on tap; 330ml bottles & cans.", US), "285ml/425ml sizes on tap; 330ml (11 fl oz) bottles & cans.");
  assert.equal(venueText("Served in a 12 inch dish", NZ), "Served in a 12 inch (30 cm) dish");
});

test("'per 100 g' is read as a US reader's 3½ oz and a NZ reader's own words", () => {
  // 100 g = 3.527 oz; cooking-units' ladder prints it as 3½.
  assert.equal(venueText("per 100 g", US), "per 100 g (3½ oz)");
  assert.equal(venueText("per 100 g", NZ), "per 100 g");
  assert.equal(venueText("each", US), "each");
  assert.equal(venueText("per person", US), "per person");
});

test("an add-on option label converts the way a description does, and `fluid` carries over from its dish", () => {
  // 500 ml = 16.9 fl oz → 17; 1 L = 33.8 → 34; 425 ml = 14.4 → 14½; 570 ml = 19.3 → 19.
  assert.equal(venueText("500ml", US), "500ml (17 fl oz)");
  assert.equal(venueText("1L", US), "1L (34 fl oz)");
  assert.equal(venueText("425ml", US), "425ml (14½ fl oz)");
  assert.equal(venueText("570ml", US), "570ml (19 fl oz)");
  assert.equal(venueText("500ml", NZ), "500ml");
  assert.equal(venueText("16 inch", NZ), "16 inch (41 cm)");
  assert.equal(venueText("8oz", NZ, { measure: "fluid" }), "8oz (240 ml)");
  assert.equal(venueText("8oz", NZ, {}), "8oz (230 g)");
  // A label with no measure (every other option in the corpus) is returned untouched.
  assert.equal(venueText("Extra cheese", US), "Extra cheese");
  assert.equal(venueText("$24 size", US), "$24 size");
});

test("the metre: the spelled-out word converts for a US reader only; a bare m never does", () => {
  // 1 m = 39.37 in → 39 on the ruler grid (whole inches from 12).
  assert.equal(us("served in a metre box"), "served in a metre (39 inches) box");
  assert.equal(us("two metres of sausage"), "two metres (79 inches) of sausage"); // 78.74
  assert.equal(nz("served in a metre box"), "served in a metre box", "a metre is the NZ reader's own");
  for (const s of ["5m", "ready in 5m", "a 5 m walk", "Mile End", "a kilometre", "10 millimetres"]) {
    assert.equal(us(s), s, s);
    assert.equal(nz(s), s, s);
  }
});

// --- The surfaces: which modules draw the converted text ------------------------------------

const readJs = (f) => readFileSync(new URL(`../site/js/${f}`, import.meta.url), "utf8");
/** The modules allowed to import the converter, and why (ADR 0173 §7, ADR 0176 §3). */
const MAY_DRAW = new Set(["menu.js", "addons-ui.js"]);

test("the menu and the add-on picker DRAW the converted text, and nothing else reads the converter", () => {
  assert.match(readJs("menu.js"), /import \{ dishText, venueText \} from "\.\/menu-units\.js"/);
  assert.match(readJs("addons-ui.js"), /import \{ venueText \} from "\.\/menu-units\.js"/);
  // The order line, the cart, saved orders, the share link and text, the search index and
  // the allergen vocabulary are the venue's words (the order is placed in them).
  for (const f of readdirSync(new URL("../site/js/", import.meta.url)).filter((n) => n.endsWith(".js") && n !== "menu-units.js" && !MAY_DRAW.has(n))) {
    assert.doesNotMatch(readJs(f), /from "\.\/menu-units\.js"/, `${f} must read the raw dish text`);
  }
  const menu = readJs("menu.js");
  // The heart, rating, cart entry and aria labels are built from item.name, never from the shown text.
  assert.match(menu, /name: item\.name,/);
  assert.doesNotMatch(menu, /name: leadText/);
  assert.doesNotMatch(menu, /dataset\.name = foldSearchText\(leadText/);
});

test("the picker converts an option's DRAWN label and nothing it records: not the value, the selection or the order line", () => {
  const src = readJs("addons-ui.js");
  // Exactly three places draw an option's name (the variant radio, the sauce checkbox, its swap
  // variant); each goes through shownLabel and no other call to venueText exists.
  const drawn = src.match(/textContent: shownLabel\([^)]*\)/g) ?? [];
  assert.equal(drawn.length, 3, "three drawn option labels");
  assert.equal((src.match(/venueText\(/g) ?? []).length, 1, "venueText is called in exactly one place: shownLabel");
  // What the order is built from stays the venue's words.
  assert.match(src, /value: entry\.name,/);
  assert.match(src, /value: option\.name,/);
  assert.match(src, /selection\.push\(\{ group: group\.id, id: optionId\(option\), name: option\.name,/);
  assert.match(src, /name: variantLabel\(group, option, fmt\),/);
  assert.doesNotMatch(src, /name: shownLabel|value: shownLabel|name: venueText|value: venueText/);
});

test("the cart, the order line, saved orders and the share text never see a converted figure", () => {
  // Their text comes from the stored selection (raw names) and the venue's record, and none of
  // them imports the converter (the test above). The unit price on a cart line is the closed
  // vocabulary's own words (dish-rules UNITS), not menu.js's drawn text.
  const cart = readJs("cart-ui.js");
  assert.match(cart, /UNITS\[rules\.unit\]\.say/);
  assert.doesNotMatch(cart, /venueText|dishText|menu-units/);
  for (const f of ["cart.js", "saved-orders.js", "saved-orders-ui.js", "saved-recall.js", "addons.js", "order-finish.js", "order-finish-ui.js", "share-core.js", "share-codec.js", "share-ui.js"]) {
    assert.doesNotMatch(readJs(f), /venueText|dishText|menu-units/, `${f} reads the raw words`);
  }
});

test("menu.js draws the heading, the jump chip, the notes and the unit through the one converter, and not the anchor", () => {
  const menu = readJs("menu.js");
  assert.match(menu, /const secShow = \(t\) => \(isRecipeKind\(r\) \? t : venueText\(t, sectionUnits\)\)/);
  assert.match(menu, /const id = `section-\$\{section\.sectionId \|\| slug\(section\.section\)\}`/, "the anchor comes from the stored id, never from drawn text");
  assert.match(menu, /textContent: secShow\(n\.trim\(\)\)/);
  assert.match(menu, /venueText\(unitWords\(item\), settings\.get\(\)\.units\)/);
});
