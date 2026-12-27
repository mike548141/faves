// Amounts written into the method step that uses them (17c, ADR 0179).
// The refusals are the point: a missing amount costs a glance, a wrong one dinner.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stepsWithAmounts, stepParts, plainStep } from "../site/js/step-amounts.js";
import { showStep, showStepParts } from "../site/js/vessels.js";
import { ingredientBlocks } from "../site/js/ingredients.js";
import { scaleLineStatus } from "../site/js/quantity.js";

const ONE = { n: 1, d: 1 };
const TWO = { n: 2, d: 1 };
const HALF = { n: 1, d: 2 };
const json = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const say = (steps, lines, scale = ONE) => stepsWithAmounts(steps, lines, scale).map(plainStep);
const one = (step, lines, scale) => say([step], lines, scale)[0];
const same = (step, lines, scale) => assert.equal(one(step, lines, scale), step);

const RECIPES = json("../site/data/restaurants/cook-at-home.json").menu
  .flatMap((s) => s.items).filter((i) => i.steps?.length);
const linesOf = (r) => ingredientBlocks(r.ingredients).flatMap((b) => b.lines.map((l) => l.text));

test("the owner's own example", () => {
  assert.equal(
    one("Beat together the sugar, egg and butter.", ["¾ cup sugar", "1 egg", "100 g butter"]),
    "Beat together the ¾ cup sugar, 1 egg and 100 g butter."
  );
});

test("it follows the scale, with the ingredient list's own figures", () => {
  const lines = ["1½ cups (375 ml) white sugar", "3 cloves garlic, chopped"];
  assert.equal(one("Add the sugar and garlic.", lines, TWO), "Add the 3 cups sugar and 6 cloves of garlic.");
});

test("a line the list marks 'as written' is never given a figure in the step", () => {
  same("Mix in the eggs.", ["3 eggs"], HALF);
  same("Add the chocolate.", ["1–1½ cups chocolate"]);
  same("Cook the shallots.", ["2 shallots (or 1 medium red onion)"]);
});

test("no amount where the words could mean two lines", () => {
  same("Cream the butter and beat well.", ["100g butter", "50g butter, for greasing"]);
  same("Add the sugar.", ["1 cup white sugar", "½ cup brown sugar"]);
  assert.equal(one("Add the brown sugar.", ["1 cup white sugar", "½ cup brown sugar"]), "Add the ½ cup brown sugar.");
});

test("no amount where the recipe names it twice, in one step or two", () => {
  const lines = ["2 cups flour"];
  assert.deepEqual(say(["Sift the flour.", "Fold in the flour."], lines), ["Sift the flour.", "Fold in the flour."]);
  same("Sift the flour, then beat the flour in.", lines);
});

test("no amount where the step means part of it", () => {
  for (const step of [
    "Add half the flour and mix.", "Stir in the remaining flour.", "Add the rest of the flour.",
    "Add a third of the flour.", "Add a little flour.", "Add some flour.", "Add the flour, reserving a spoonful.",
  ]) same(step, ["2 cups flour"]);
});

test("no amount for a second, small use of it", () => {
  for (const step of ["Dust the bench with flour.", "Knead on the flour until smooth.", "Coat the tin in flour."]) {
    same(step, ["2 cups flour"]);
  }
  same("Grease the tin with the butter.", ["100g butter"]);
});

test("no amount where the name is part of another thing, or another word", () => {
  same("Fold in the egg mixture.", ["1 egg"]);
  same("Beat the egg whites.", ["3 eggs, separated"]);
  same("Butter the tin and line it.", ["100g butter"]);
  same("Butter and flour the tin.", ["100g butter"]);
  same("Pour over the flour-dusted board.", ["2 cups flour"]);
  same("Cook until the cream has thickened.", ["250ml cream"]);
  same("Pour the sauce over the noodles.", ["200g noodles"]);
  same("Do not add the salt.", ["1 tsp salt"]);
});

test("no amount beside one the step already gives", () => {
  same("Add 2 eggs.", ["2 eggs"]);
  same("Add two eggs.", ["2 eggs"]);
  same("Add the eggs (2).", ["2 eggs"]);
  same("Add 1 cup of flour.", ["2 cups flour"]);
  same("Add an egg.", ["1 egg"]);
});

test("a counted thing agrees in number, and a sized packet is not a count", () => {
  same("Add the egg and stir.", ["3 eggs, whisked"]);
  same("Add the onion.", ["1 onion"], TWO);
  same("Stir in the yeast.", ["1 small packet dried yeast"]);
  same("Pour into the crust.", ["1 x 9-inch pie crust"]);
});

test("an amount the step states for itself follows the recipe's scale", () => {
  const steps = ["Mix the milk and 1 cup of flour.", "Add the remaining flour."];
  const lines = ["2¾ cups flour", "¾ cup milk, warmed"];
  assert.deepEqual(say(steps, lines, TWO), ["Mix the 1½ cups milk and 2 cups of flour.", "Add the remaining flour."]);
  assert.equal(say(steps, lines)[0], "Mix the ¾ cup milk and 1 cup of flour.");
  // Not an amount of an ingredient: a tin, a yield, a time.
  same("Divide into 12 portions and bake 20 minutes in a 20cm tin.", ["2 cups flour"], TWO);
});

test("units convert over the finished sentence, and the marks never escape", () => {
  const [marked] = stepsWithAmounts(["Melt the butter at 180°C."], ["250g butter"], ONE);
  assert.equal(showStep(marked, "imperial"), "Melt the 9 oz butter at 355°F.");
  assert.deepEqual(showStepParts(marked, "imperial").filter((p) => p.amount), [{ text: "9 oz", amount: true }]);
  assert.equal(showStepParts(marked, "metric").map((p) => p.text).join(""), "Melt the 250g butter at 180°C.");
});

test("odd input is left alone", () => {
  assert.deepEqual(stepsWithAmounts(undefined, [], ONE), []);
  assert.deepEqual(stepsWithAmounts(["Mix."], undefined, ONE), ["Mix."]);
  assert.deepEqual(stepsWithAmounts(["Add the flour."], ["2 cups flour"], null), ["Add the flour."]);
  assert.deepEqual(stepParts(null), []);
});

// The one published recipe that splits a measured line across two steps (36b). The
// two figures have to add up to the line at every scale, or the waffles do not work.
test("Liège Waffles: the flour in step 1 and the flour left for step 2 make the line", () => {
  const r = RECIPES.find((x) => x.dishId === "li-ge-waffles");
  const flour = (scale) => say(r.steps, linesOf(r), scale).slice(0, 2)
    .map((s) => s.match(/(\S+) cups? of flour/)?.[1]);
  assert.ok(linesOf(r).includes("2¾ cups flour"));
  assert.deepEqual(flour(ONE), ["1", "1¾"]);
  assert.deepEqual(flour(TWO), ["2", "3½"]);
  assert.deepEqual(flour(HALF), ["½", "⅞"]);
});

// Every amount this writes into a published recipe, read by a person when the list
// was made. A new recipe or an edited step changes it, and the test then asks for
// the new line to be read against the recipe before the fixture is updated.
test("the published recipes: exactly the amounts that were read and agreed", () => {
  const got = {};
  for (const r of RECIPES) {
    stepsWithAmounts(r.steps, linesOf(r), ONE).forEach((marked, i) => {
      const parts = stepParts(marked);
      const put = parts.flatMap((p, k) =>
        p.amount ? [`${p.text} |${parts[k + 1].text.trim().split(/[\s,.]+/).slice(0, 2).join(" ")}`] : []);
      if (put.length) (got[r.dishId] ??= {})[i + 1] = put;
    });
  }
  assert.deepEqual(got, json("./fixtures/step-amounts.json"));
});

test("the published recipes, at every scale: only amounts are added, and each is its line's", () => {
  for (const r of RECIPES) {
    const lines = linesOf(r);
    for (const scale of [ONE, TWO, HALF, { n: 3, d: 1 }, { n: 7, d: 6 }]) {
      const shown = lines.map((l) => scaleLineStatus(l, scale)).filter((v) => v.status === "scaled").map((v) => v.text);
      stepsWithAmounts(r.steps, lines, scale).forEach((marked, i) => {
        const parts = stepParts(marked);
        if (scale === ONE) {
          // Take the amounts out (with the space each brought) and the author's step is back.
          const back = parts.map((p, k) => (p.amount ? "" : parts[k - 1]?.amount ? p.text.slice(1) : p.text)).join("");
          assert.equal(back, r.steps[i], r.name);
        }
        for (const p of parts.filter((x) => x.amount)) {
          const amount = p.text.replace(/ of$/, "");
          const stated = scale !== ONE && /^\d|[½⅓⅔¼¾⅛⅜⅝⅞]/.test(r.steps[i].match(/(\S+) cups? of flour/)?.[1] ?? "");
          assert.ok(stated || shown.some((t) => t.startsWith(amount)), `${r.name} step ${i + 1}: ${p.text}`);
        }
      });
    }
  }
});
