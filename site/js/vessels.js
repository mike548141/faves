// A scaled recipe needs a different tin (ROADMAP 17h, ADR 0175).
//
// The 17a scaler (ADR 0076) scales ingredient lines. A step that names "a 20cm
// cake tin" read the same at 2×, so a reader doubling the cake was told to pour
// twice the batter into the same tin, and every cooking time (which is only right
// at the SAME DEPTH) silently went wrong with it.
//
// ── A VESSEL IS DATA, NOT A REGEX ON THE STEP ──
// A recipe that names a sized tin, or a count of vessels, carries
//   vessels: [{ text, shape, size | count, noun, unit?, doneness? }]
// `text` is the exact words in the method that name it. A step the data does not
// mention is never touched: "a large bowl", "a wok", "a tin" get no record and so
// no suggestion, because a guessed size is noise. The record is keyed by its WORDS,
// not by a step number, so inserting a step cannot point a suggestion at the wrong
// one (ADR 0103's lesson about branches named by position), and so cook mode,
// which drops blank steps, and the recipe page agree without sharing an index.
//
// ── WHAT IT SHOWS ──
// At any scale but 1× the vessel's own words stay and a bracket is added BESIDE
// them, never instead:
//   "Prepare a 20cm cake tin or loaf tin (at 2×: a 28cm tin, or two 20cm tins)."
//   "Grease 8 ovenproof ramekins (at 2×: 16 ramekins) with the melted butter…"
// The suggestion is written in the recipe's own units and the WHOLE step then goes
// through `convertStep` (ADR 0172), so a US reader's suggestion is in inches by
// the same tin rounding, and the two halves can never disagree about a unit.
//
// ── THE ARITHMETIC ──
// Volume scales with area at the same depth, so a tin scaled by `f` wants `f` times
// the AREA: a round tin's diameter grows by √f (20 cm to about 28 cm at 2×), a
// square's side likewise, a rectangle's area by f. The answer is rounded to a size
// people own (OWNED, below) and offered only if its area is within AREA_TOLERANCE
// of what is needed. Past that the honest options are the recipe's own tin used
// `f` times (a whole number of tins, 2× and up), or the same tin deeper (1×–1½×
// only, never past what a tin can hold) or shallower, each ONLY where the recipe
// states its own doneness test, because depth is what the cooking time rests on
// and a changed depth means the clock no longer governs.
//
// ── WHAT IS DELIBERATELY NOT DONE ──
//   • No cooking time is shown, changed or computed (17i, the owner's open item,
//     and ADR 0076). The words are "check early" and "it will take longer", which
//     is the direction data/cooking-times/ supports, never a number of minutes.
//   • No suggestion where it cannot be stated honestly: no owned size within the
//     tolerance, no whole number of tins, no cue. The step then shows as written.
//   • Nothing at 1×, and nothing for a scale within AREA_TOLERANCE of 1× for an
//     area vessel: a tin 5% too small is the tin.
//   • A count is scaled by count (8 ramekins is 16 at 2×) and only to a whole
//     number: 21 patty tins at 1½× is 31½, which is not a number of tins.

import { convertStep } from "./step-units.js";
import { plainStep, stepParts } from "./step-amounts.js";
import { formatRational } from "./quantity.js";

/** The tin sizes people own, in the unit a recipe is written in. */
export const OWNED = {
  cm: {
    round: [15, 18, 20, 23, 25, 26, 28, 30],
    square: [18, 20, 23, 25],
    rect: [[18, 28], [20, 30], [23, 33], [25, 35]],
  },
  in: {
    round: [6, 7, 8, 9, 10, 11, 12],
    square: [7, 8, 9, 10],
    rect: [[7, 11], [9, 13], [10, 15]],
  },
};

/** A suggested tin's AREA may be this far from what the scale needs. */
export const AREA_TOLERANCE = 0.1;
/** "The same tin, deeper" is offered up to this scale: a doubled batter would not fit. */
export const DEEPER_MAX = 1.5;

export const SHAPES = ["round", "square", "rect", "count"];
const NUMBER_WORDS = ["", "one", "two", "three", "four"];
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const posNum = (v) => typeof v === "number" && Number.isFinite(v) && v > 0;

/**
 * A vessel record checked and normalised, or null. It reaches here from published
 * data and from a personal recipe in localStorage or sync, so nothing is trusted:
 * a record that is not exactly well formed is no record at all, and its step then
 * shows as written (ADR 0076).
 */
export function readVessel(v) {
  if (!isObj(v) || typeof v.text !== "string" || !v.text || !SHAPES.includes(v.shape)) return null;
  if (typeof v.noun !== "string" || !v.noun.trim()) return null;
  // The recipe's own test ("until a skewer comes out clean"), never a time: a cue
  // with a figure in it is a clock in disguise, and 17i's rules govern those.
  const doneness = typeof v.doneness === "string" && v.doneness.trim() && !/\d/.test(v.doneness) ? v.doneness.trim() : null;
  if (v.shape === "count") {
    if (!Number.isInteger(v.count) || v.count < 2) return null;
    return { text: v.text, shape: "count", count: v.count, noun: v.noun.trim(), doneness: null };
  }
  const unit = v.unit === undefined ? "cm" : v.unit;
  if (!OWNED[unit]) return null;
  const want = v.shape === "rect" ? 2 : 1;
  if (!Array.isArray(v.size) || v.size.length !== want || !v.size.every(posNum)) return null;
  return { text: v.text, shape: v.shape, size: v.size.slice(), unit, noun: v.noun.trim(), doneness };
}

const sizeText = (n) => String(Math.round(n * 100) / 100);
const plural = (noun) => (/(?:s|x|ch|sh)$/.test(noun) ? `${noun}es` : `${noun}s`);
// "an 8cm", "an 11-inch", "an 18cm", but "a 28cm", "a 10-inch". It is the sound of
// the first figure, and convertStep re-derives the article for a US reader.
const article = (figure) => (/^(?:8|11|18)(?!\d)/.test(figure) ? "an" : "a");

/** The figures of one tin as a recipe writes them: "20cm", "23 x 33cm", "10-inch". */
function figures(size, unit, shape) {
  const parts = size.map(sizeText);
  if (unit === "in") return shape === "rect" ? `${parts.join(" x ")} inch` : `${parts[0]}-inch`;
  return `${parts.join(" x ")}cm`;
}

/** One tin in words: "a 28cm tin", "a 23cm square dish", "two 20cm tins". */
function tinPhrase(size, unit, shape, noun, n = 1) {
  const f = figures(size, unit, shape);
  const shaped = shape === "square" ? `${f} square` : f;
  return n === 1 ? `${article(f)} ${shaped} ${noun}` : `${NUMBER_WORDS[n]} ${shaped} ${plural(noun)}`;
}

const areaOf = (size, shape) => (shape === "rect" ? size[0] * size[1] : size[0] * size[0]);

/**
 * The owned size whose area is nearest to `factor` times the vessel's, if it is
 * within the tolerance and is not the vessel's own size; else null.
 */
export function nearestOwned(vessel, factor) {
  const { size, unit, shape } = vessel;
  const want = areaOf(size, shape) * factor;
  let best = null;
  for (const cand of OWNED[unit][shape]) {
    const c = Array.isArray(cand) ? cand : [cand];
    if (c.length === size.length && c.every((x, i) => x === size[i])) continue;
    const err = Math.abs(areaOf(c, shape) / want - 1);
    if (err <= AREA_TOLERANCE && (!best || err < best.err)) best = { size: c, err };
  }
  return best ? best.size : null;
}

/** The scale as the label a reader chose it by: "2×", "1½×", "5/4×". */
const labelOf = (scale) => `${formatRational(scale) ?? `${scale.n}/${scale.d}`}×`;

/**
 * What to say beside a vessel at `scale` (`{n, d}`, as quantity.js's scaleFor
 * returns it), or null when there is nothing honest to say. Pure: no units here,
 * the recipe's own.
 */
export function suggest(vessel, scale) {
  if (!vessel || !scale || !(scale.n > 0) || !(scale.d > 0)) return null;
  if (scale.n === scale.d) return null;
  const factor = scale.n / scale.d;
  const label = labelOf(scale);

  if (vessel.shape === "count") {
    const total = (vessel.count * scale.n) / scale.d;
    return Number.isInteger(total) && total >= 1 ? `at ${label}: ${total} ${vessel.noun}` : null;
  }

  // A tin 10% too small or too big is the tin: no suggestion is the honest one.
  if (Math.abs(factor - 1) <= AREA_TOLERANCE) return null;

  const { size, unit, shape, noun, doneness } = vessel;
  const options = [];
  const owned = nearestOwned(vessel, factor);
  if (owned) options.push(tinPhrase(owned, unit, shape, noun));
  // A whole number of the recipe's own tins, at 2× and up. It keeps the depth, so
  // every time and cue in the recipe stays right for each tin.
  if (scale.d === 1 && scale.n >= 2 && scale.n < NUMBER_WORDS.length) {
    options.push(tinPhrase(size, unit, shape, noun, scale.n));
  }
  if (doneness && factor > 1 && factor <= DEEPER_MAX && !owned) {
    options.push(`the same ${noun}, deeper — fill it no more than two-thirds, expect it to take longer, and keep going ${doneness}`);
  }
  if (doneness && factor < 1 && !owned) {
    options.push(`the same ${noun}, shallower — check early, then keep going ${doneness}`);
  }
  return options.length ? `at ${label}: ${options.join(", or ")}` : null;
}

/**
 * `step` with each vessel it names followed by its suggestion, in the recipe's own
 * units and not yet converted. A vessel whose words are not in the step exactly
 * once is skipped, so an edited step can never take a suggestion to the wrong place.
 */
export function stepWithVessels(step, vessels, scale) {
  if (typeof step !== "string" || !Array.isArray(vessels) || !vessels.length) return step;
  const found = [];
  for (const raw of vessels) {
    const v = readVessel(raw);
    if (!v) continue;
    const at = step.indexOf(v.text);
    if (at < 0 || step.indexOf(v.text, at + 1) >= 0) continue;
    const say = suggest(v, scale);
    if (say) found.push({ end: at + v.text.length, say });
  }
  let out = step;
  // Right to left, so an earlier insertion cannot move a later one.
  for (const { end, say } of found.sort((a, b) => b.end - a.end)) {
    // "patty tins (makes 21)" takes the suggestion inside its own bracket.
    out = out[end - 1] === ")" ? `${out.slice(0, end - 1)}; ${say})${out.slice(end)}` : `${out.slice(0, end)} (${say})${out.slice(end)}`;
  }
  return out;
}

/**
 * A method step as the reader should see it: the vessel suggestion for the scale
 * they chose, then measures and oven temperature in their units. The one function
 * the recipe page, cook mode, what it speaks and its notification call, so none of
 * them can disagree about a step. At 1× it is exactly `convertStep`.
 *
 * @param {string} step the step as stored, or as step-amounts.js wrote amounts into it
 * @param {*} units `settings.get().units`
 * @param {{vessels?: object[], scale?: {n: number, d: number}}} [opts]
 */
const rendered = (step, units, { vessels, scale } = {}) =>
  convertStep(stepWithVessels(step, vessels, scale), units);

/** The step as one plain string: spoken, announced, put in a notification. */
export const showStep = (step, units, opts) => plainStep(rendered(step, units, opts));

/** The same step in pieces, so a screen can set the written-in amounts apart. */
export const showStepParts = (step, units, opts) => stepParts(rendered(step, units, opts));
