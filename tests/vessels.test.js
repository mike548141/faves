// A scaled recipe needs a different tin (ROADMAP 17h, ADR 0175). Every expected
// figure was worked out by hand from the rule in the ADR, not copied from a run:
// area scales with the factor, so a round tin's diameter grows by its square root
// (20 cm at 2× needs 28.28 cm, whose nearest owned tin is 28: 784/800 of the area).

import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

import { suggest, readVessel, stepWithVessels, showStep, nearestOwned, OWNED } from "../site/js/vessels.js";
import { convertStep } from "../site/js/step-units.js";
import { rational, scaleFor } from "../site/js/quantity.js";
import { IMPERIAL_USAGE as US, METRIC_USAGE as NZ } from "../site/js/units.js";

const S = (n, d = 1) => rational(n, d);
const TIN = { text: "a 20cm cake tin", shape: "round", size: [20], noun: "tin" };
const say = (v, n, d) => suggest(readVessel(v), S(n, d));

// --- The arithmetic ---------------------------------------------------------------------

test("a round tin's DIAMETER grows by the square root of the scale, rounded to a tin people own", () => {
  // 2×: 20 x √2 = 28.28 -> 28 (area 1.96 of the original, 2% under).
  assert.equal(say(TIN, 2), "at 2×: a 28cm tin, or two 20cm tins");
  // 1.5×: 24.49 -> 25 (area 1.5625, 4% over); 26 would be 12.7% over, outside the band.
  assert.equal(say(TIN, 3, 2), "at 1½×: a 25cm tin");
  // 5/4×: 22.36 -> 23 (area 1.3225, 5.8% over).
  assert.equal(say(TIN, 5, 4), "at 1¼×: a 23cm tin");
  // ¾×: 17.32 -> 18 (area 0.81, 8% over).
  assert.equal(say(TIN, 3, 4), "at ¾×: an 18cm tin");
});

test("3× has no owned tin (34.6 cm), so the answer is three of the recipe's own", () => {
  assert.equal(say(TIN, 3), "at 3×: three 20cm tins");
  assert.equal(say(TIN, 4), "at 4×: four 20cm tins", "40 cm is not a tin either");
});

test("½× of a 20 cm tin has no owned tin within 10% of the area, and no cue to lean on: nothing", () => {
  // 14.1 cm needed; 15 cm is 12.5% over the area. Said plainly rather than rounded off.
  assert.equal(say(TIN, 1, 2), null);
  assert.equal(nearestOwned(readVessel(TIN), 0.5), null);
});

test("a recipe's own doneness test earns 'shallower' at ½×, never a clock", () => {
  const cue = { ...TIN, doneness: "until a skewer comes out clean" };
  assert.equal(say(cue, 1, 2), "at ½×: the same tin, shallower — check early, then keep going until a skewer comes out clean");
  // A cue with a figure in it is a clock in disguise and is dropped, so no suggestion.
  assert.equal(say({ ...TIN, doneness: "for 40 minutes" }, 1, 2), null);
});

test("'deeper' is the last resort, only up to 1½×, and only with the recipe's own cue", () => {
  const small = { text: "a 15cm tin", shape: "round", size: [15], noun: "tin", doneness: "until a skewer comes out clean" };
  // 15 cm at 1¼× needs 16.8; 18 cm is 15% over the area, so nothing is owned.
  assert.equal(nearestOwned(readVessel(small), 1.25), null);
  assert.equal(say(small, 5, 4), "at 1¼×: the same tin, deeper — fill it no more than two-thirds, expect it to take longer, and keep going until a skewer comes out clean");
  assert.equal(say({ ...small, doneness: undefined }, 5, 4), null, "no cue, no suggestion");
  assert.equal(say(small, 2), "at 2×: two 15cm tins", "past 1½× a doubled batter would not fit, so never 'deeper'");
});

test("a square tin: side grows by the square root, sizes are the square ones", () => {
  const sq = { text: "a 20cm square dish", shape: "square", size: [20], noun: "dish" };
  assert.equal(say(sq, 3, 2), "at 1½×: a 25cm square dish", "24.5 cm needed, 25 is 4% over");
  assert.equal(say(sq, 2), "at 2×: two 20cm square dishes", "28.3 cm needed; 25 is 22% under, 23 more so");
});

test("a rectangle matches the AREA, keeping no aspect it does not own", () => {
  const rect = { text: "a 20 x 30cm tin", shape: "rect", size: [20, 30], noun: "tin" };
  // 600 cm² x 1.25 = 750; 23 x 33 = 759 (1.2% over).
  assert.equal(say(rect, 5, 4), "at 1¼×: a 23 x 33cm tin");
  assert.equal(say(rect, 2), "at 2×: two 20 x 30cm tins");
});

test("a recipe written in inches suggests in inches, from the inch table", () => {
  const pan = { text: "a 10-inch cake pan", shape: "round", size: [10], unit: "in", noun: "pan" };
  assert.equal(say(pan, 3, 2), "at 1½×: a 12-inch pan", "12.25 in needed, 12 is 4% under");
  assert.equal(say(pan, 1, 2), "at ½×: a 7-inch pan", "7.07 in needed");
  assert.equal(say(pan, 2), "at 2×: two 10-inch pans", "14.1 in is no tin");
  assert.deepEqual(OWNED.in.round, [6, 7, 8, 9, 10, 11, 12]);
});

test("a COUNT scales by count, and only to a whole number", () => {
  const ram = { text: "8 ovenproof ramekins", shape: "count", count: 8, noun: "ramekins" };
  assert.equal(say(ram, 2), "at 2×: 16 ramekins");
  assert.equal(say(ram, 3), "at 3×: 24 ramekins");
  assert.equal(say(ram, 1, 2), "at ½×: 4 ramekins");
  assert.equal(say(ram, 3, 2), "at 1½×: 12 ramekins");
  assert.equal(say(ram, 5, 4), "at 1¼×: 10 ramekins");
  assert.equal(say(ram, 21, 20), null, "8.4 ramekins is not a number of ramekins");
  const patty = { text: "patty tins (makes 21)", shape: "count", count: 21, noun: "patty tins" };
  assert.equal(say(patty, 2), "at 2×: 42 patty tins");
  assert.equal(say(patty, 3, 2), null, "31½");
  assert.equal(say(patty, 1, 2), null, "10½");
});

test("nothing at 1×, and an area vessel within 10% of 1× is already the right tin", () => {
  assert.equal(say(TIN, 1), null);
  assert.equal(say(TIN, 21, 20), null, "5% more batter is the same tin");
  assert.equal(say(TIN, 19, 20), null);
  // 25 and 26 cm tins differ by 8% of area, so without the guard 5% more batter in a
  // 25 cm tin would be told to buy a 26 cm one: the guard is what stops it.
  const t25 = { text: "a 25cm tin", shape: "round", size: [25], noun: "tin" };
  assert.equal(say(t25, 21, 20), null);
  assert.deepEqual(nearestOwned(readVessel(t25), 1.05), [26], "26 cm IS the nearest owned tin to 5% more, which is why the guard sits above it");
  assert.equal(suggest(null, S(2)), null);
  assert.equal(suggest(readVessel(TIN), null), null);
});

// --- The record ---------------------------------------------------------------------------

test("a record that is not exactly well formed is no record", () => {
  for (const bad of [
    null, [], "tin", {}, { ...TIN, text: "" }, { ...TIN, shape: "oval" }, { ...TIN, noun: "" }, { ...TIN, size: [] },
    { ...TIN, size: [20, 20] }, { ...TIN, size: ["20"] }, { ...TIN, size: [-5] }, { ...TIN, size: [NaN] }, { ...TIN, unit: "mm" },
    { text: "x 8", shape: "count", count: 1, noun: "x" }, { text: "x 8", shape: "count", count: 2.5, noun: "x" },
    { text: "a 20 x 30cm", shape: "rect", size: [20], noun: "tin" },
  ]) {
    assert.equal(readVessel(bad), null, JSON.stringify(bad));
  }
  assert.equal(readVessel({ ...TIN, unit: "cm" }).unit, "cm");
  assert.equal(readVessel(TIN).unit, "cm", "cm is the default");
});

// --- Beside, never instead -----------------------------------------------------------------

test("the recipe's own words stay, and the suggestion follows them", () => {
  const step = "Prepare a 20cm cake tin or loaf tin.";
  const v = [{ ...TIN, text: "a 20cm cake tin or loaf tin" }];
  assert.equal(stepWithVessels(step, v, S(2)), "Prepare a 20cm cake tin or loaf tin (at 2×: a 28cm tin, or two 20cm tins).");
  assert.equal(stepWithVessels(step, v, S(1)), step, "1× is the step, byte for byte");
  assert.equal(stepWithVessels(step, undefined, S(2)), step);
  assert.equal(stepWithVessels(step, [], S(2)), step);
});

test("a vessel whose words end in a bracket takes the suggestion inside it", () => {
  const patty = [{ text: "patty tins (makes 21)", shape: "count", count: 21, noun: "patty tins" }];
  assert.equal(stepWithVessels("Put it into greased patty tins (makes 21).", patty, S(2)), "Put it into greased patty tins (makes 21; at 2×: 42 patty tins).");
  const dish = [{ text: "a square serving dish (about 20 x 20cm)", shape: "square", size: [20], noun: "dish" }];
  assert.equal(
    stepWithVessels("Set aside a square serving dish (about 20 x 20cm).", dish, S(2)),
    "Set aside a square serving dish (about 20 x 20cm; at 2×: two 20cm square dishes)."
  );
});

test("words that are not in the step exactly once are skipped, never guessed at", () => {
  const v = [{ ...TIN, text: "a 22cm tin" }];
  assert.equal(stepWithVessels("Line a 20cm cake tin.", v, S(2)), "Line a 20cm cake tin.", "absent");
  assert.equal(stepWithVessels("Line a 20cm cake tin, then a 20cm cake tin.", [TIN], S(2)), "Line a 20cm cake tin, then a 20cm cake tin.", "twice");
});

test("two vessels in one step are each followed by their own, in order", () => {
  const ram = { text: "8 ramekins", shape: "count", count: 8, noun: "ramekins" };
  const out = stepWithVessels("Use a 20cm cake tin and 8 ramekins.", [ram, TIN], S(2));
  assert.equal(out, "Use a 20cm cake tin (at 2×: a 28cm tin, or two 20cm tins) and 8 ramekins (at 2×: 16 ramekins).");
});

// --- Composed with 18e: the reader's units --------------------------------------------------

test("a US reader's suggestion is in inches, by the same tin rounding as the step", () => {
  const step = "Prepare a 20cm cake tin or loaf tin.";
  const v = [{ ...TIN, text: "a 20cm cake tin or loaf tin" }];
  // 28 cm = 11.02 in -> 11; 20 cm = 7.87 in -> 8; and the article follows the figure.
  assert.equal(showStep(step, US, { vessels: v, scale: S(2) }), "Prepare an 8-inch cake tin or loaf tin (at 2×: an 11-inch tin, or two 8-inch tins).");
  assert.equal(showStep(step, NZ, { vessels: v, scale: S(2) }), "Prepare a 20cm cake tin or loaf tin (at 2×: a 28cm tin, or two 20cm tins).");
  const sq = [{ text: "a square serving dish (about 20 x 20cm)", shape: "square", size: [20], noun: "dish" }];
  assert.equal(
    showStep("Set aside a square serving dish (about 20 x 20cm).", US, { vessels: sq, scale: S(2) }),
    "Set aside a square serving dish (about 8 x 8 inches; at 2×: two 8-inch square dishes)."
  );
});

test("at 1×, or with no vessels, showStep is exactly convertStep, for every step of the corpus", () => {
  for (const f of readdirSync(DIR).filter((n) => n.endsWith(".json"))) {
    for (const item of itemsOf(JSON.parse(readFileSync(new URL(f, DIR), "utf8")))) {
      for (const step of item.steps) {
        for (const units of [US, NZ]) {
          assert.equal(showStep(step, units, { vessels: item.vessels, scale: S(1) }), convertStep(step, units), `${item.name}: ${step}`);
          assert.equal(showStep(step, units), convertStep(step, units));
        }
      }
    }
  }
});

// --- The corpus ---------------------------------------------------------------------------

const DIR = new URL("../site/data/restaurants/", import.meta.url);
function itemsOf(o, out = []) {
  if (Array.isArray(o)) o.forEach((v) => itemsOf(v, out));
  else if (o && typeof o === "object") {
    if (Array.isArray(o.steps) && typeof o.name === "string") out.push(o);
    for (const v of Object.values(o)) itemsOf(v, out);
  }
  return out;
}
const RECIPES = readdirSync(DIR).filter((n) => n.endsWith(".json")).flatMap((f) => itemsOf(JSON.parse(readFileSync(new URL(f, DIR), "utf8"))));

test("every vessel the corpus carries is well formed, and found in its recipe exactly once", () => {
  const carrying = RECIPES.filter((r) => r.vessels);
  assert.ok(carrying.length >= 5, `only ${carrying.length} recipes carry vessels: the walk is broken, or the data was lost`);
  for (const r of carrying) {
    for (const raw of r.vessels) {
      assert.ok(readVessel(raw), `${r.name}: ${JSON.stringify(raw)} is not a well-formed vessel`);
      const hits = r.steps.filter((s) => s.includes(raw.text)).length;
      assert.equal(hits, 1, `${r.name}: "${raw.text}" is in ${hits} steps`);
    }
  }
});

test("CORPUS: at 2× exactly these steps change, in full, for a New Zealand and a US reader", (t) => {
  const changed = (units) => {
    const rows = [];
    for (const r of RECIPES) {
      r.steps.forEach((step, i) => {
        const at2 = showStep(step, units, { vessels: r.vessels, scale: S(2) });
        if (at2 !== showStep(step, units, { vessels: r.vessels, scale: S(1) })) rows.push(`${r.name} step ${i + 1}: ${at2}`);
      });
    }
    return rows;
  };
  const nz = changed(NZ);
  const us = changed(US);
  t.diagnostic(`NZ:\n  ${nz.join("\n  ")}\nUS:\n  ${us.join("\n  ")}`);
  // Hand-checked. Lava cakes: 8 -> 16. Orange cake: 20 cm needs 28.3 cm, so 28, or two
  // of its own. Patty tins: 21 -> 42, inside the bracket. Plum cake, written in
  // inches: 14.1 in is no tin, so two of its own 10-inch pans. Tiramisu 20 x 20: 28.3
  // cm is no tin, so two. A US reader sees the same sentences in inches by 0172's rule
  // (20 cm is an 8-inch tin, 28 cm an 11-inch one) and the plum cake as it was written.
  assert.deepEqual(nz, [
    "Orange Yoghurt Cake step 1: Prepare a 20cm cake tin or loaf tin (at 2×: a 28cm tin, or two 20cm tins).",
    "Queen Cakes step 2: Put the mixture into greased patty tins (makes 21; at 2×: 42 patty tins).",
    "Upside-Down Plum Cake step 2: Pour the melted butter into a 10-inch cake pan (at 2×: two 10-inch pans) and swirl to coat the inside.",
    "Tiramisu step 1: Bring a medium pot of water to a simmer and set aside a square serving dish (about 20 x 20cm; at 2×: two 20cm square dishes).",
    "Chocolate Lava Cakes step 1: Preheat the oven to 180°C (bake). Grease 8 ovenproof ramekins (at 2×: 16 ramekins) with the melted butter and line each base with a circle of baking paper about 7cm across.",
  ]);
  assert.deepEqual(us, [
    "Orange Yoghurt Cake step 1: Prepare an 8-inch cake tin or loaf tin (at 2×: an 11-inch tin, or two 8-inch tins).",
    "Queen Cakes step 2: Put the mixture into greased patty tins (makes 21; at 2×: 42 patty tins).",
    "Upside-Down Plum Cake step 2: Pour the melted butter into a 10-inch cake pan (at 2×: two 10-inch pans) and swirl to coat the inside.",
    "Tiramisu step 1: Bring a medium pot of water to a simmer and set aside a square serving dish (about 8 x 8 inches; at 2×: two 8-inch square dishes).",
    "Chocolate Lava Cakes step 1: Preheat the oven to 355°F (bake). Grease 8 ovenproof ramekins (at 2×: 16 ramekins) with the melted butter and line each base with a circle of baking paper about 2¾ inches across.",
  ]);
});

test("CORPUS: every recipe's own words survive a scale, with the suggestion only added", () => {
  for (const r of RECIPES) {
    for (const step of r.steps) {
      for (const k of [2, 3]) {
        const shown = showStep(step, NZ, { vessels: r.vessels, scale: S(k) });
        // Take the bracket back out and the recipe's own sentence is what is left.
        const bare = shown.replace(/ \(at \d×: [^)]*\)/, "").replace(/; at \d×: [^)]*\)/, ")");
        assert.equal(bare, step, `${r.name}: "${step}" at ${k}×`);
      }
    }
  }
});

test("a scale the reader picks by people (x3/2, x5/4) reaches the same arithmetic as a preset", () => {
  const sc = (key) => scaleFor(key);
  assert.equal(say(TIN, sc("x3/2").n, sc("x3/2").d), "at 1½×: a 25cm tin");
  assert.equal(say(TIN, sc("double").n, sc("double").d), say(TIN, 2));
});
