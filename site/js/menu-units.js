// Measures a restaurant dish uses to describe itself, shown in the reader's
// units BESIDE the menu's own words (ROADMAP 18f; ADR 0173, extending ADR 0172's
// method steps and ADR 0170's ingredient lines).
//
//   NZ reader   "12 inch"        → "12 inch (30 cm)"       "Huskee Keep Cup 8oz" → "… 8oz (240 ml)"
//   US reader   "Coke 330ml"     → "Coke 330ml (11 fl oz)" "150g patty"         → "150g (5¼ oz) patty"
//
// ── BESIDE, NEVER INSTEAD (owner, 2026-12-05) ──
// The order is placed in the venue's words: a reader who asks for "the 30 cm" is
// not understood. So the menu's own characters are never touched: the figure is
// INSERTED after the measure, and tests/menu-units proves for every dish in the
// corpus that taking the insertions out gives the raw text back exactly.
//
// ── ONLY WHAT IS NOT ALREADY THE READER'S ──
// The gate is the reader's `cooking` usage (units.js, ADR 0087), the same one that
// governs ingredient lines: a metric reader gets the imperial measures converted,
// a US reader gets the metric ones, and a measure already in the reader's units is
// left alone. A pizza's diameter is a food size, not a road distance, so lengths
// follow `cooking` too and a GB reader (cooking: metric, ADR 0170) sees `12 inch
// (30 cm)` and nothing on a metric menu.
//
// ── THE EXCEPTION IS DATA, PER DISH ──
// `dish.measure`: "name" means the measure IS the dish's name (McDonald's Quarter
// Pounder) and the NAME is never converted; "fluid" means a bare `oz` in this dish
// is a fluid ounce (a cup), where without it `oz` is the weight ounce. There is
// deliberately no list of brand names here: a list goes wrong silently.
//
// ── WITHIN ONE DIMENSION, BY FORMULA, NOTHING LOOKED UP (owner, 2026-12-03) ──
// length to length, weight to weight, volume to volume. US definitions throughout
// (the owner's own example is 8 oz = 240 ml). "pint" is NOT converted: a NZ pub's
// pint is 570 ml and a tub of ice cream's is 473, and a conversion that can be 20%
// out is worse than none. "cup" and spoons are not converted either — on a menu
// "cup" is a vessel ("Takeaway Cup"), never a measure. A bare `m` is not converted
// either (minutes); the word `metre` is, for a US reader (ADR 0176).
//
// ── ROUNDING, STATED ──
//   to metric   two significant figures: 8 oz → 240 ml, 12 inch → 30 cm, 1 qt → 950 ml
//   to US       length: step-units.js's `spellInches` (a ruler reading, 30 cm → 12 inches)
//               weight: ounces by cooking-units.js's `spell` (the SAME ounces as an
//                       ingredient line), and from 16 oz up decimal pounds ("2.2 lb")
//               volume: US FLUID OUNCES (what a US label says), not cups: to ¼ under
//                       4 fl oz, ½ under 16, whole above, and gallons from 128.
//   A figure with no honest spelling (5 g would be ¼ oz, 42% out) is left unconverted.
//
// ── WHERE IT IS DRAWN (ADR 0173 §7, extended by ADR 0176) ──
// A dish's name and description, a section's heading and notes, a dish's `per 100 g`
// unit, and an add-on option's label in the picker (menu.js, addons-ui.js: the two
// modules tests/menu-units.test.js allows to import this one).
//
// Pure, render-time and nowhere else: the stored name, the order line, the share
// text, the search index and the allergen tagger all still read the raw text.

import { unitUsage } from "./units.js";
import { rational, formatRational, readQuantity } from "./quantity.js";
import { spell, measure } from "./cooking-units.js";
import { NUM, NOT_TAIL, spellInches } from "./step-units.js";

const G_PER_OZ = 28.349523125;
const ML_PER_FLOZ = 29.5735295625;
const CM_PER_INCH = 2.54;

// Every unit word a menu measure may end in. `sys` is the system it belongs to,
// `dim` what it measures, `per` how many of the base (cm, g, ml) one is. `word`
// marks a unit spelled out in full, the only kind a word-number may precede ("a
// quart", never "a g"); `oz` is resolved per dish (fluid or weight).
const UNITS = [
  ["mm", "metric", "length", 0.1],
  ["cm", "metric", "length", 1], ["centimet(?:re|er)s?", "metric", "length", 1, true],
  // Spelled out in full ONLY (ADR 0176): a bare `m` is minutes as often as metres, and
  // the one corpus use is "a metre box". It is a US reader's figure; a metric reader's own.
  ["met(?:re|er)s?", "metric", "length", 100, true],
  ["kg", "metric", "weight", 1000], ["kilos?", "metric", "weight", 1000, true], ["kilograms?", "metric", "weight", 1000, true],
  ["gms?", "metric", "weight", 1], ["g", "metric", "weight", 1], ["grams?", "metric", "weight", 1],
  ["ml", "metric", "volume", 1],
  ["l", "metric", "volume", 1000], ["litres?", "metric", "volume", 1000, true], ["liters?", "metric", "volume", 1000, true],
  ["inch(?:es)?", "imperial", "length", CM_PER_INCH, true],
  ["fl\\.?\\s*oz", "imperial", "volume", ML_PER_FLOZ], ["fluid\\s+ounces?", "imperial", "volume", ML_PER_FLOZ, true],
  ["oz", "imperial", "oz", 1], ["ounces?", "imperial", "oz", 1, true],
  ["lbs?", "imperial", "weight", 453.59237], ["pounds?", "imperial", "weight", 453.59237, true],
  // "Quarter Pounder": a pounder is a thing of a pound, which is how the burger got its name.
  ["pounders?", "imperial", "weight", 453.59237, true],
  ["quarts?", "imperial", "volume", 946.352946, true], ["qts?", "imperial", "volume", 946.352946],
].map(([src, sys, dim, per, word = false]) => ({ re: new RegExp(`^(?:${src})$`, "i"), src, sys, dim, per, word }));
const unitOf = (w) => UNITS.find((u) => u.re.test(w.replace(/\s+/g, " ")));
// Longest first, so "fl oz" is read before "oz" and "kilograms" before "kilo".
const UNIT_SRC = UNITS.map((u) => u.src).sort((a, b) => b.length - a.length).join("|");

// A number written as a word, which only a spelled-out unit may follow.
const WORD_QTY = {
  "half an": [1, 2], "half a": [1, 2], "a quarter": [1, 4], quarter: [1, 4], half: [1, 2],
  a: [1, 1], an: [1, 1], one: [1, 1], two: [2, 1], three: [3, 1], four: [4, 1],
};
const WORD_SRC = Object.keys(WORD_QTY).sort((a, b) => b.length - a.length).join("|");

// "<digits><space or hyphen><unit>" or "<word><space or hyphen><spelled unit>".
const SPAN = new RegExp(
  `${NOT_TAIL}(?:(${NUM})[\\s-]*(${UNIT_SRC})|(${WORD_SRC})[\\s-]+(${UNIT_SRC}))(?![A-Za-z])`,
  "gi"
);
// A measure already given beside ("8oz (240ml)") is the venue's own beside-figure.
const GIVEN_BESIDE = new RegExp(`^\\s*[(\\[]\\s*(?:about\\s+|approx\\.?\\s+|~)?(?:${NUM})\\s*(?:${UNIT_SRC})(?![A-Za-z])`, "i");
const COUNT_BEFORE = /\d\s*[x×]\s*$/i;
const RANGE_OR_SLASH_AFTER = /^\s*(?:[–/-]|to\s)\s*\d/i;
// …and the far end of one ("12 inch – 16 inch"), which is skipped with the near end.
const RANGE_BEFORE = new RegExp(`(?:${NUM})\\s*(?:${UNIT_SRC})?\\s*[–/-]\\s*$`, "i");

// --- Writing a figure ------------------------------------------------------------

/** `x` to two significant figures, as the number a menu would print. */
function twoSf(x) {
  const mag = 10 ** (Math.floor(Math.log10(x)) - 1);
  return Math.round(x / mag) * mag;
}
const plain = (v) => String(Number(v.toPrecision(12)));

function toMetric(dim, base) {
  if (dim === "length") return `${plain(twoSf(base))} cm`;
  if (dim === "weight") {
    const g = twoSf(base);
    return g >= 1000 ? `${plain(twoSf(g / 1000))} kg` : `${plain(g)} g`;
  }
  const ml = twoSf(base);
  return ml >= 1000 ? `${plain(twoSf(ml / 1000))} L` : `${plain(ml)} ml`;
}

/** A multiple of 1/`per` as a recipe glyph ("5¼"), or null when it rounds to nothing. */
function glyphs(x, per) {
  const n = Math.round(x * per);
  return n > 0 ? formatRational(rational(n, per)) : null;
}

function flOz(ml) {
  const oz = ml / ML_PER_FLOZ;
  if (oz >= 128) return `${plain(Math.round((oz / 128) * 10) / 10)} gal`;
  const text = oz < 4 ? glyphs(oz, 4) : oz < 16 ? glyphs(oz, 2) : String(Math.round(oz));
  return text && `${text} fl oz`;
}

function weightUs(g) {
  const oz = g / G_PER_OZ;
  if (oz >= 16) return `${plain(Math.round((oz / 16) * 10) / 10)} lb`;
  // The very ounce an ingredient line prints: one ladder, never two.
  return spell(rational(Math.round(g * 1000), 1000), measure("g"), "g");
}

function lengthUs(cm) {
  const s = spellInches(cm / CM_PER_INCH, false);
  return s && `${s.text} ${s.value > 1 ? "inches" : "inch"}`;
}

/** What to write beside a measure, or null to leave it alone. */
function beside(unit, value, readerImperial, fluid) {
  const dim = unit.dim === "oz" ? (fluid ? "volume" : "weight") : unit.dim;
  const per = unit.dim === "oz" ? (fluid ? ML_PER_FLOZ : G_PER_OZ) : unit.per;
  const base = value * per;
  if (!(base > 0)) return null;
  if (readerImperial) {
    if (unit.sys !== "metric") return null;
    return dim === "length" ? lengthUs(base) : dim === "weight" ? weightUs(base) : flOz(base);
  }
  return unit.sys === "imperial" ? toMetric(dim, base) : null;
}

// --- The operation -----------------------------------------------------------------

/**
 * `text` (a dish's name or description) with the reader's figure inserted beside
 * every measure that is not already in the reader's units.
 *
 * @param {{fluid?: boolean}} [opts] `fluid`: a bare `oz` here is a fluid ounce.
 * @returns {{text: string, changes: {at: number, insert: string, measure: string}[]}}
 *   `at` indexes the RAW text; taking each `insert` out of `text` gives it back.
 */
export function convertMenuMeasures(text, units, opts = {}) {
  if (typeof text !== "string") return { text, changes: [] };
  const imperial = unitUsage(units).cooking === "imperial";
  const changes = [];
  let out = "";
  let pos = 0;
  for (const m of text.matchAll(SPAN)) {
    const [whole, digits, unitW, word, wordUnit] = m;
    const end = m.index + whole.length;
    const after = text.slice(end);
    // Not a measure of its own: a count ("2 x 400g"), one end of a range or a slash
    // pair ("10g–14g", "285ml/425ml": half-converting them is worse than neither),
    // or a figure the menu already gave beside ("8oz (240ml)").
    const before = text.slice(0, m.index);
    if (COUNT_BEFORE.test(before) || RANGE_BEFORE.test(before) || RANGE_OR_SLASH_AFTER.test(after) || GIVEN_BESIDE.test(after)) continue;
    const unit = unitOf(unitW ?? wordUnit);
    if (!unit || (word && !unit.word)) continue;
    let value;
    if (digits) {
      const q = readQuantity(digits);
      if (!q || q.raw !== digits) continue;
      value = q.value.n / q.value.d;
    } else {
      const [n, d] = WORD_QTY[word.toLowerCase().replace(/\s+/g, " ")];
      value = n / d;
    }
    const figure = beside(unit, value, imperial, opts.fluid === true);
    if (!figure) continue;
    // Inside brackets the insertion is square ("Pint (473ml [16 fl oz])"), so a
    // bracket never nests another of its own kind.
    const open = before.lastIndexOf("(") > before.lastIndexOf(")");
    const insert = open ? ` [${figure}]` : ` (${figure})`;
    out += text.slice(pos, end) + insert;
    pos = end;
    changes.push({ at: end, insert, measure: whole });
  }
  return pos ? { text: out + text.slice(pos), changes } : { text, changes };
}

/**
 * A dish's `field` ("name" or "desc") as the menu should draw it. `item.measure`
 * is the per-dish exception: "name" leaves the NAME alone, "fluid" reads `oz` as
 * a fluid ounce. The one function every menu surface that draws a dish calls.
 */
export function convertDishText(item, field, text, units) {
  const measureKind = item?.measure;
  if (field === "name" && measureKind === "name") return { text, changes: [] };
  return convertMenuMeasures(text, units, { fluid: measureKind === "fluid" });
}

/** `convertDishText`'s text alone, for the surfaces that do not list changes. */
export const dishText = (item, field, text, units) => convertDishText(item, field, text, units).text;

/**
 * Text that is not one dish's name or description (a section heading, a section
 * note, a dish's `unit`, an add-on option's label), as the menu should draw it.
 * `item` is the dish the text is drawn for, where there is one: its `measure:
 * "fluid"` makes a bare `oz` in an option label a fluid ounce, as it does in its
 * own description. A `measure: "name"` is about the dish's NAME and never reaches here.
 */
export function venueText(text, units, item) {
  return convertMenuMeasures(text, units, { fluid: item?.measure === "fluid" }).text;
}
