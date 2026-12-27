- [x] **17c — Quantities inside the step** `[M][design]` — the owner's item 3,
  and the best-judged of the five: *"add the sugar, eggs, and butter"* should
  not send the reader back up the page. Once 17a has structured quantities this
  is cheap: reference an ingredient from a step by id and render the amount
  inline — **"add the ¾ cup sugar, 1 egg and 100 g butter"** — and it stays
  correct when the recipe is scaled, which a hand-written amount would not.
  Keep the owner's balance: the steps read well now, so inline amounts should
  read as prose, not as a table bolted into a sentence. Worth a light visual
  treatment so an amount is scannable without shouting.

  ✅ **Done 2026-12-27 (work run `6440e5aa`), ADR 0179.** "Cream the **125g**
  butter, **1 tablespoon** orange rind and **1 cup** sugar", on the recipe page, in
  cook mode, spoken and in the timer's notification, at the scale and in the units
  the reader chose. A step's own "1 cup of flour" now scales too (0172 §7's gap).
  - **No schema.** This was read as blocked behind 36b's `steps[].uses`
    (`460/020`), which is still the owner's to rule on. Most of the ask did not
    need it: `site/js/step-amounts.js` reads the link from the step's own words
    and says nothing on any doubt. 36b keeps the one case only it can answer, a
    line split across two steps.
  - **Coverage: 27 of 100 steps, in 16 of the recipes**, every amount read against
    its recipe and pinned in `tests/fixtures/step-amounts.json`. Steps that use half
    of something, or name an ingredient that is listed or used twice, get none.
  - **Evidence:** `node --test` 2246/0; 15 new tests, 18 rules each removed in turn
    and each caught (two needed sharper tests first); `recipe_check` 115/0 with 5
    new assertions; `cook_check` 95/0 with a new one; read at 390 px by eye.
  - ⚠️ **Slip:** a prototype was written about ten minutes before the claim.
  - review: not warranted. What rests on it is a figure in a step; its worst
    failure is a wrong one. The published recipes cannot carry one unread (the
    fixture fails), and a personal recipe shows its own ingredient list beside the
    step on both screens, so ordinary use surfaces it. The rule is reversible.
