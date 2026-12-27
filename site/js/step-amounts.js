// "Add the sugar" → "add the ¾ cup sugar": the amount of an ingredient, written
// into the method step that uses it (roadmap 17c, 250/030; ADR 0179).
//
// The owner's ask, 2026-08-09: a step should not send the reader back up the page
// to find out how much. Nothing in the data links a step to an ingredient, so the
// link is READ from the words, and the whole of this file is about when not to.
//
// THE BIAS IS THE OPPOSITE OF cook.js's, ON PURPOSE. The cook-mode panel lists
// what a step may need and errs towards showing, because a missing line there is
// a failure and a spare one a blemish. An amount written into an instruction is a
// claim: "add the 2 cups flour" where the step wanted half of it ruins the dish.
// So an amount is written only when every test below passes, and a step it cannot
// be sure of reads exactly as the author wrote it. A miss costs a glance at the
// ingredients; a wrong amount costs dinner.
//
// An amount is written beside an ingredient's name when ALL of these hold:
//   • the line has one amount the scaler can rewrite at the chosen scale
//     (quantity.js `scaleLineStatus` says "scaled") — so a step never prints a
//     figure the ingredient list marks "as written";
//   • the words name that line and no other ("sugar" with brown and white listed
//     names neither);
//   • the recipe names it ONCE, in one step. Twice means it is split, reused or
//     referred back to, and nothing here can say how it divides (36b's question);
//   • the sentence holds no word of part or remainder ("half", "the rest");
//   • the name stands alone: "egg mixture" and "egg whites" are not eggs;
//   • a counted thing agrees: three eggs are not written into "add the egg".
//
// A step that STATES an amount of its own ("1 cup of flour" out of 2¾) is scaled
// with the recipe instead, by the same scaler, or left alone if it cannot be. At
// 2× it used to say 1 cup under a doubled list (ADR 0172 §7 named the gap).

import { readQuantity, scaleLineStatus } from "./quantity.js";

// Private-use characters that bracket a written amount while the step is still a
// string, so unit conversion can run over the finished sentence and the page can
// still find what to set apart. `plainStep` and `stepParts` are the only ways out.
const OPEN = "\uE000";
const CLOSE = "\uE001";

const MEASURE = "kg|g|ml|l|litres?|liters?|cups?|tbsp|tablespoons?|tsp|teaspoons?";
// A container reads as prose only with "of": "3 cloves of garlic".
const CONTAINER = "cans?|tins?|packets?|cloves?|jars?|bunch(?:es)?|punnets?|sheets?";
const UNIT = new RegExp(`^\\s*(${MEASURE}|${CONTAINER})(?![A-Za-z])`, "i");
const HOLDS_UNIT = new RegExp(`\\b(?:${MEASURE}|${CONTAINER}|x)\\b`, "i");
const IS_CONTAINER = new RegExp(`^(?:${CONTAINER})$`, "i");

const words = (s) => [...String(s ?? "").matchAll(/[\p{L}]+(?:['’][\p{L}]+)*/gu)].map((m) => ({
  raw: m[0], at: m.index, end: m.index + m[0].length, key: stem(m[0]),
}));
const stem = (w) => {
  const s = w.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return s.length > 3 ? s.replace(/(?:(?<=o|sh|ch|x|ss)es|(?<!s)s)$/, "") : s;
};
const set = (s) => new Set(s.split(/\s+/).map(stem));

// Words that describe a line's state, not what it is. They may stand between the
// amount and the name ("the 2 tbsp melted butter") but never identify anything.
const STATE = set(`melted softened sifted grated chopped sliced diced crushed peeled beaten whisked
  warmed warm cold hot cooked roasted toasted ground fresh freshly finely roughly loosely packed
  large medium small free range level heaped good quality plain natural dry dried active lukewarm`);
const FILLER = set("of the a an approx about around");
// Any of these in a sentence and it is about PART of something.
const PARTIAL = set(`half halves third thirds quarter quarters remaining remainder rest some little
  more extra another few most reserve reserved reserving additional again bit both each every either`);
// "Do not add the salt yet", within a few words in front of the name.
const REFUSED = set("not no any without except never");
// Jobs an ingredient does a second time in small: a dusted bench, a greased tin.
// The recipe's flour is not the flour on the bench, and only the job says so.
const IN_PASSING = set(`dust dusted dusting grease greased greasing brush brushed knead kneading coat coated coating
  season seasoned seasoning sprinkle sprinkled sprinkling garnish serve taste needed`);
const NUMBER_WORDS = set("one two three four five six seven eight nine ten eleven twelve dozen a an");
// Straight after the name, one of these means the name has ended. A closed list:
// anything else ("mixture", "whites", "wedges", "sauce") makes it another thing.
const ENDS = set(`and or in into to with until together over on onto for one two then at from as but by
  while evenly well gently slowly through along plus if so when before after under a`);
// …or punctuation, but never a bracket or a figure that says something about it.
const NAME_ENDS_HERE = /^\s*(?:$|[,.;:!)]|[–—](?!\d))/;
// "until the cream thickens", "pour over the noodles": the thing is already in the
// pan and is being talked about, not added.
const TALKED_ABOUT = set("until when once while over around if before after without of from as per under");

/** What one ingredient line is called and how much of it there is, or null. */
function readLine(text, scale) {
  const { text: shown, status } = scaleLineStatus(text, scale);
  if (status !== "scaled") return null;
  const q = readQuantity(shown);
  if (!q) return null;
  const rest = shown.slice(q.raw.length);
  const unit = UNIT.exec(rest);
  // "1 x 9-inch pie crust", "3rd": an amount this cannot say in a sentence. Nor
  // "1 small packet dried yeast": "the 1 yeast" is not what it says.
  if (!unit && (!/^\s+\p{L}/u.test(rest) || HOLDS_UNIT.test(rest.split(",")[0]))) return null;
  const amount = !unit ? q.raw : q.raw + unit[0] + (IS_CONTAINER.test(unit[1]) ? " of" : "");
  return { amount, counted: !unit, one: q.value.n === q.value.d };
}

/** The words that name a line: before the first comma, amounts and state gone. */
function nameOf(text) {
  const q = readQuantity(text);
  let head = q ? text.slice(q.raw.length) : text;
  head = head.replace(UNIT, "").replace(/\([^)]*\)/g, " ").split(",")[0];
  // "maple syrup or honey", "half and half": two things, or a name with a joining
  // word in it. Which one the step means is the reader's choice, not ours.
  const plain = !/\b(?:or|and|plus|with)\b|[&/]/i.test(head);
  const named = words(head).map((w) => w.key).filter((w) => !FILLER.has(w) && !STATE.has(w));
  return { named, plain, last: named.at(-1) ?? null };
}

/**
 * Every place `line` may be named in `step`: the run of its own words ending on its
 * noun. "Pearled sugar" is not a mention of the cane sugar: the word in front of the
 * run belongs to another line and not to this one.
 */
function mentions(line, tokens, others) {
  const found = [];
  tokens.forEach((t, i) => {
    if (t.key !== line.last) return;
    let from = i;
    while (from > 0 && line.named.includes(tokens[from - 1].key) && tokens[from - 1].gapAfter === " ") from--;
    const front = from > 0 && tokens[from - 1].gapAfter === " " ? tokens[from - 1].key : null;
    if (front && others.some((o) => o.last === line.last && o.named.includes(front))) return;
    found.push({ i, from, said: tokens.slice(from, i + 1).map((x) => x.key) });
  });
  return found;
}

const tokensOf = (step) => {
  const list = words(step);
  list.forEach((t, i) => {
    t.gapAfter = step.slice(t.end, list[i + 1]?.at ?? step.length);
    t.starts = i === 0 || /[.!?:;]/.test(list[i - 1].gapAfter);
  });
  let sentence = 0;
  for (const t of list) t.sentence = t.starts ? ++sentence : sentence;
  return list;
};

// "1 cup of flour", "200 g flour": an amount the step states for itself.
const STATED = new RegExp(
  `(?<![\\w.,/$£+–-])(\\d+\\s*[½⅓⅔¼¾⅛⅜⅝⅞]|[½⅓⅔¼¾⅛⅜⅝⅞]|\\d+\\.\\d+|\\d+)(\\s*(?:${MEASURE})(?![A-Za-z])(?:\\s+of)?(?:\\s+the)?\\s+)`,
  "gi"
);

/**
 * Every step with its amounts written in, still a string per step. `lines` are the
 * ingredient lines' own texts. At a scale that is null everything is left alone.
 */
export function stepsWithAmounts(steps, lines, scale) {
  const list = Array.isArray(steps) ? steps : [];
  if (!scale || !Array.isArray(lines)) return [...list];
  const named = lines.filter((l) => typeof l === "string").map((text) => ({ ...nameOf(text), text }));
  const read = list.map((s) => (typeof s === "string" ? tokensOf(s) : []));
  const edits = list.map(() => []);

  // The one line a run of words can mean, or null.
  const meant = (said) => {
    const fits = named.filter((l) => l.last === said.at(-1) && said.every((w) => l.named.includes(w)));
    return fits.length === 1 ? fits[0] : null;
  };

  for (const line of named) {
    if (!line.last || !line.plain) continue;
    const where = read.flatMap((tokens, s) => mentions(line, tokens, named).map((m) => ({ ...m, s, tokens })));
    if (where.length !== 1) continue;
    const { s, i, tokens, said } = where[0];
    let { from } = where[0];
    if (meant(said) !== line) continue;
    const sentence = tokens.filter((t) => t.sentence === tokens[i].sentence);
    if (sentence.some((t) => PARTIAL.has(t.key) || IN_PASSING.has(t.key))) continue;
    // The state words the step repeats belong inside: "the ¼ cup melted butter".
    while (from > 0 && STATE.has(tokens[from - 1].key) && tokens[from - 1].gapAfter === " ") from--;
    if (tokens[from].starts) continue; // "Butter the tin", "Cream the …": a verb
    const next = tokens[i + 1];
    const gap = tokens[i].gapAfter;
    if (gap === " " ? next && !ENDS.has(next.key) : !NAME_ENDS_HERE.test(gap)) continue;
    const before = tokens.slice(Math.max(0, from - 2), from).filter((t) => t.sentence === tokens[i].sentence);
    const governs = before.at(-1)?.key === "the" ? before.at(-2) : before.at(-1);
    if (governs && TALKED_ABOUT.has(governs.key)) continue;
    // A figure already stands in front of it: the step has said its own amount.
    if (/[\d½⅓⅔¼¾⅛⅜⅝⅞]\s*$/.test(list[s].slice(0, tokens[from].at))) continue;
    if (tokens.slice(Math.max(0, from - 4), from).some((t) => t.sentence === tokens[i].sentence && REFUSED.has(t.key))) continue;
    if (NUMBER_WORDS.has(before.at(-1)?.key)) continue;
    const amount = readLine(line.text, scale);
    if (!amount) continue;
    const plural = tokens[i].raw.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "") !== tokens[i].key;
    if (amount.counted && plural === amount.one) continue;
    edits[s].push({ at: tokens[from].at, end: tokens[from].at, put: `${OPEN}${amount.amount}${CLOSE} ` });
  }

  // Amounts the steps state for themselves follow the scale too.
  if (scale.n !== scale.d) {
    list.forEach((step, s) => {
      if (typeof step !== "string") return;
      for (const m of step.matchAll(STATED)) {
        const start = m.index + m[0].length;
        const first = read[s].findIndex((t) => t.at === start);
        if (first < 0) continue;
        const run = [];
        for (let k = first; k < read[s].length; k++) {
          if (!named.some((l) => l.named.includes(read[s][k].key))) break;
          run.push(read[s][k].key);
          if (read[s][k].gapAfter !== " ") break;
        }
        if (!run.length || !meant(run)) continue;
        const { text, status } = scaleLineStatus(m[0].trimEnd(), scale);
        if (status !== "scaled") continue;
        edits[s].push({ at: m.index, end: m.index + m[0].trimEnd().length, put: `${OPEN}${text}${CLOSE}` });
      }
    });
  }

  return list.map((step, s) => {
    let out = step;
    for (const e of edits[s].sort((a, b) => b.at - a.at)) out = out.slice(0, e.at) + e.put + out.slice(e.end);
    return out;
  });
}

/** The step as a sentence: what is spoken, announced and put in a notification. */
export const plainStep = (marked) => String(marked ?? "").replaceAll(OPEN, "").replaceAll(CLOSE, "");

/** The step in pieces, so a screen can set the written amounts apart. */
export function stepParts(marked) {
  return String(marked ?? "").split(/(\uE000[^\uE001]*\uE001)/).filter(Boolean)
    .map((p) => (p[0] === OPEN ? { text: p.slice(1, -1), amount: true } : { text: p, amount: false }));
}
