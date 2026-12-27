// Measures inside a recipe's METHOD STEPS, in the reader's cooking units
// (ROADMAP 18e part (a); ADR 0172, extending ADR 0170's ingredient lines and
// ADR 0029's oven temperatures).
//
// A step is free prose: "Prepare a 20cm cake tin", "Roll out to about 4–5mm",
// "Place the milk, yeast and 1 cup of flour in a bowl". For a reader whose
// cooking units are US customary these measures are rewritten at render time and
// nowhere else — the stored step, its tick key, the cook-mode timers, the
// allergen tagger and the search index all still read the raw text.
//
// ── THE DISCIPLINE (18c's, and the reason this file is small) ──
// The rewrite is a regex that finds ONE shape — a number (or a range, or an
// "A x B" pair), then a measure word that ENDS there — and replaces exactly the
// matched characters. Every character outside a match is copied across by slice,
// so a string that holds no measure comes back byte-identical, and tests/step-units
// proves it against every step of every recipe in the corpus. A metric reader (and
// GB, ADR 0170 §3) never reaches the regex: the early return hands back the very
// string it was given.
//
// ── WITHIN ONE DIMENSION, BY FORMULA ONLY (owner, 2026-12-03) ──
// volume to volume, weight to weight, length to length. Volume and weight reuse
// cooking-units.js's own `spell`, so a step and the ingredient line it came from
// agree to the character ("1 cup of flour" beside "1 cup plain flour"). Length is
// new here, below. No density, no per-ingredient figure, nothing looked up.
//
// ── WHAT IS DELIBERATELY NOT DONE ──
//   • Nothing is scaled HERE. A step's own "1 cup" is scaled by step-amounts.js (17c,
//     ADR 0179) and a tin by vessels.js (ADR 0175), and both ran before this:
//     scale FIRST and convert after (ADR 0170 §4), exactly as ingredient lines do.
//   • A measure with no honest US spelling (5 g of salt, 1 mm, a range whose ends
//     fall in different vessels) is left as written — never a guess.
//   • "°C" is not here: units.js `convertTemperatures` owns it, and `convertStep`
//     below is the one function every surface calls so none can forget a half.

import { unitUsage, convertTemperatures } from "./units.js";
import { readQuantity, rational, formatRational } from "./quantity.js";
import { measure, spell } from "./cooking-units.js";

const INCH_CM = 2.54;
// Inches in one of each length word. mm and cm are the only lengths a method
// step writes in; "m" is deliberately absent ("5m" can be minutes).
const LENGTH = {
  mm: 1 / (INCH_CM * 10),
  cm: 1 / INCH_CM,
  millimetre: 1 / (INCH_CM * 10),
  millimeter: 1 / (INCH_CM * 10),
  centimetre: 1 / INCH_CM,
  centimeter: 1 / INCH_CM,
};

const VULGAR = "½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞";
// quantity.js's QTY, unanchored: the same six shapes, in the same order of preference.
// Exported with NOT_TAIL so menu-units.js (ADR 0173) reads a number exactly as a
// step does: one definition of "a number that is not the tail of something else".
export const NUM = `(?:\\d+\\s*[${VULGAR}]|\\d+\\s+\\d+\\/\\d+|[${VULGAR}]|\\d+\\/\\d+|\\d+\\.\\d+|\\d+)`;
const UNIT_WORD = "kg|g|ml|l|litres?|liters?|cups?|tbsp|tablespoons?|tsp|teaspoons?|cm|mm|centimet(?:re|er)s?|millimet(?:re|er)s?";
// A number must not be the tail of something else ("1.5", "3/4", "$2", "4–5" is
// matched from the 4, never from the 5), and a unit must END there ("2 garlic" is
// not "2 g", "3 minutes" is not "3 m").
export const NOT_TAIL = "(?<![\\w.,/$£+–-])";
const SPAN_SRC =
  `${NOT_TAIL}(${NUM})(?:(\\s*(?:[–-]|to)\\s*|\\s*[x×]\\s*)(${NUM}))?\\s*(${UNIT_WORD})(?![A-Za-z])`;
// A metric amount in brackets straight after one ("1 cup (250 ml)").
const BRACKET = /^\s*\(\s*(\d+(?:\.\d+)?)\s*(kg|g|ml|l|cm|mm)\s*\)/i;

// What a length IS, so it is converted to the right kind of inch. A tin is a
// thing a US cook owns in whole inches; any other length is a ruler reading.
const TIN_NOUN = "(?:sauce)?pans?|tins?|dish(?:es)?|trays?|moulds?|molds?|springform|bundt|skillets?|casseroles?";
const TIN_AFTER = new RegExp(`^\\s*(?:[A-Za-z-]+\\s+){0,2}?(?:${TIN_NOUN})\\b`, "i");
const TIN_BEFORE = new RegExp(`(?:${TIN_NOUN})\\s*\\(\\s*(?:about|approx\\.?|approximately|around)?\\s*$`, "i");
// What a length is ATTRIBUTIVE to (260/070): "a 20cm cake", "cut 2.5cm pieces" are
// "an 8-inch cake", "1-inch pieces" — a modifier takes the hyphenated singular —
// where "7cm across" and "4–5mm and cut" are "2¾ inches across", "3/16 inch and".
// The test is the word that comes next. A word that can follow a length WITHOUT
// being the thing it measures (a preposition, a conjunction, an adverb, a bare
// dimension adjective, a verb form in -ing/-ed) leaves the length plain; any other
// word is taken as the noun it modifies. The two errors are not equal: a missed
// noun reads "a 3¼ inches ring" (clumsy, still true), a taken non-noun would read
// "⅛-inch using a pin" (wrong), so the list errs towards leaving a length plain.
const POSTPOSITIVE = new Set(
  ("across along apart around at away by deep diameter each for from high in into is it long of on " +
    "or and but per so then thick thin tall to up with when until while if as than wide").split(" ")
);
// The nouns in -ing that a length can modify ("an 8-inch ring", "a 1-inch filling");
// every other -ing word after a length is a verb ("to 3mm using a pin").
const ING_NOUN = /^(?:ring|icing|filling|topping|pudding|frosting|dressing|stuffing|string|spring|wing|casing)s?$/;
const NEXT_WORD = /^\s+([A-Za-z]+)/;
const nounFollows = (after) => {
  const w = NEXT_WORD.exec(after)?.[1].toLowerCase();
  return !!w && !POSTPOSITIVE.has(w) && !(/(?:ing|ed)$/.test(w) && !ING_NOUN.test(w));
};

// A figure the author already wrote in the reader's own measures, with a metric
// restatement of it in brackets straight after: "10 inch (25cm)", "8 oz (225g)".
// Converting the bracket would read "10 inch (10 inches)": the head already says
// it, so the bracket is LEFT AS WRITTEN (260/070). Leaving, not dropping: nothing
// the author wrote is deleted unless a measure replaced it, and the metric figure
// is harmless beside a unit the reader already reads.
const IMPERIAL_HEAD = new RegExp(
  `(?:\\d|[${VULGAR}])\\s*-?\\s*(?:inch(?:es)?|in|"|″|fl\\.?\\s*oz|oz|ounces?|lbs?|pounds?|pints?|pt|quarts?|qt|gallons?)` +
    `\\s*\\(\\s*(?:about|approx\\.?|approximately|around)?\\s*$`,
  "i"
);

// A tin is only taken to a whole inch if that is within this of the truth. 20 cm
// (7.87 in → 8) is 1.7% off; the worst a whole inch can be at a 7.6 cm (3 in)
// tin is 17%, which is why the rule is bounded and not unconditional.
const TIN_ERR = 0.06;

const dimOf = (word) => {
  const w = word.toLowerCase();
  if (LENGTH[w] !== undefined) return "length";
  return measure(word).dim;
};

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/** `x` inches as a spelling and the value it spells, or null when it has none. */
export function spellInches(x, tin) {
  if (!(x > 0)) return null;
  if (tin && x >= 3) {
    const whole = Math.round(x);
    if (Math.abs(whole - x) / x <= TIN_ERR) return { text: String(whole), value: whole };
  }
  // Under an inch a ruler is in sixteenths, so 4–5 mm is 3/16 and a thickness is
  // never rounded to nothing. Past that the grid coarsens with the size, so the
  // snapped figure is never more than ~6% from the true one: eighths to 3 in,
  // quarters to 6, halves to 12, whole inches beyond.
  const per = x < 1 ? 16 : x < 3 ? 8 : x < 6 ? 4 : x < 12 ? 2 : 1;
  const n = Math.round(x * per);
  // Under 1/8 inch (about 3 mm) a sixteenth is not an honest spelling: 1 mm would
  // be 1/16 and 59% too thick. Such a figure is left as written.
  if (n < (x < 1 ? 2 : 1)) return null;
  const value = n / per;
  const whole = Math.floor(n / per);
  const rem = n - whole * per;
  if (!rem) return { text: String(whole), value };
  const g = gcd(rem, per);
  const num = rem / g;
  const den = per / g;
  // formatRational writes only the fractions a recipe prints; 3/16 is not one, so
  // it is spelled plainly rather than invented as a glyph that does not exist.
  const glyph = den <= 8 ? formatRational(rational(num, den)) : `${num}/${den}`;
  return { text: whole ? `${whole}${den <= 8 ? "" : " "}${glyph}` : glyph, value };
}

/** One number (a rational) of a length word, in inches as text. */
function inchesOf(r, word, tin) {
  return spellInches((r.n / r.d) * LENGTH[word.toLowerCase()], tin);
}

const same = (u, v) => u.replace(/s$/i, "") === v.replace(/s$/i, "");
const splitUnit = (s) => {
  const i = s.lastIndexOf(" ");
  return [s.slice(0, i), s.slice(i + 1)];
};

/**
 * The replacement for one matched span, or null to leave it as written.
 * `after`/`before` are the text either side, which is how a tin is recognised.
 */
function rewrite([a, sep, b, unit], before, after) {
  const A = readQuantity(a);
  const B = b ? readQuantity(b) : null;
  if (!A || A.raw !== a || (b && (!B || B.raw !== b))) return null;
  // A metric bracket restating an imperial head is not ours to convert (260/070).
  if (IMPERIAL_HEAD.test(before)) return null;
  const dim = dimOf(unit);
  const isPair = sep && /[x×]/i.test(sep);

  // "2 x 400g": the first figure is a COUNT. Only the amount that carries the
  // unit is a measure, so only it is converted.
  if (isPair && dim !== "length") {
    const one = dim === "weight" || dim === "volume" ? spell(B.value, measure(unit), unit) : null;
    return one ? `${a}${sep}${one}` : null;
  }

  if (dim === "length") {
    const tin = TIN_AFTER.test(after) || TIN_BEFORE.test(before);
    const attributive = !isPair && /^\s/.test(after) && !/^\s*\(/.test(after) && (TIN_AFTER.test(after) || nounFollows(after));
    const sa = inchesOf(A.value, unit, tin);
    const sb = B ? inchesOf(B.value, unit, tin) : null;
    if (!sa || (B && !sb)) return null;
    const top = sb ? Math.max(sa.value, sb.value) : sa.value;
    const word = attributive ? "-inch" : ` ${top > 1 ? "inches" : "inch"}`;
    // "4–5mm" is 3/16 at both ends: one figure, not "3/16–3/16".
    if (sb && !isPair && sa.text === sb.text) return `${sa.text}${word}`;
    return `${sa.text}${sb ? sep + sb.text : ""}${word}`;
  }

  const m = measure(unit);
  const ta = spell(A.value, m, unit);
  if (!B) return ta;
  const tb = spell(B.value, m, unit);
  if (!ta || !tb) return null;
  const [na, ua] = splitUnit(ta);
  const [nb, ub] = splitUnit(tb);
  // A range keeps ONE unit, so both ends must land in the same vessel; "1 lb 4 oz"
  // and a 50–100 ml that spans the tablespoon and the cup are left as written.
  if (!same(ua, ub) || /\blb\b/.test(ta + tb)) return null;
  return na === nb ? tb : `${na}${sep}${tb}`;
}

/**
 * `text` (one method step) with every measure in the reader's cooking units, and
 * the list of what changed. `units` is whatever `settings.get().units` holds.
 *
 * @returns {{text: string, changes: {from: string, to: string}[]}}
 */
export function convertStepDetailed(text, units) {
  if (typeof text !== "string" || unitUsage(units).cooking !== "imperial") return { text, changes: [] };
  const re = new RegExp(SPAN_SRC, "gi");
  const changes = [];
  let out = "";
  let pos = 0;
  for (let m; (m = re.exec(text)); ) {
    const start = m.index;
    let end = start + m[0].length;
    const to = rewrite([m[1], m[2], m[3], m[4]], text.slice(0, start), text.slice(end));
    if (to == null) continue;
    // A bracket of the SAME kind said the same thing in the author's metric, and
    // after conversion the head says it in the reader's ("1 cup (250 ml)" must
    // not become "1 cup (1 cup)"). A bracket of another kind is its own measure.
    const br = BRACKET.exec(text.slice(end));
    if (br && same(dimOf(br[2]), dimOf(m[4]))) {
      end += br[0].length;
      re.lastIndex = end;
    }
    // "a 20cm tin" is "an 8-inch tin": the article is the one word outside the
    // measure that depends on it, so it travels with it (and "an 8cm" becomes "a 3¼").
    let lead = start;
    let article = "";
    const art = /(^|[^A-Za-z])([Aa]n?) $/.exec(text.slice(pos, start));
    if (art && to !== text.slice(start, end)) {
      const want = /^(?:8|11|18|8\d(?!\d)|⅛)/.test(to) ? "an" : "a";
      if (art[2].toLowerCase() !== want) {
        lead = start - art[2].length - 1;
        article = art[2][0] === "A" ? `A${want.slice(1)}` : want;
      }
    }
    const shown = lead < start ? `${article} ${to}` : to;
    out += text.slice(pos, lead) + shown;
    pos = end;
    const from = text.slice(lead, end);
    if (from !== shown) changes.push({ from, to: shown });
  }
  return pos ? { text: out + text.slice(pos), changes } : { text, changes };
}

/** `convertStepDetailed`'s text alone. */
export const convertStepMeasures = (text, units) => convertStepDetailed(text, units).text;

/**
 * A method step as the reader should see it: measures AND oven temperature, in
 * their units. Every surface that draws a step calls this and nothing else, so
 * the recipe page, cook mode, what cook mode speaks and the collection preview
 * cannot disagree about one.
 */
export const convertStep = (text, units) => convertTemperatures(convertStepMeasures(text, units), units);
