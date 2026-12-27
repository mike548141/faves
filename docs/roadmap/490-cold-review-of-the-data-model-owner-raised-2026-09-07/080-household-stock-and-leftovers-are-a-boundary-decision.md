- [ ] 🎯 **Household stock, leftovers and "what can I make" are a product-boundary
      decision before they are a design** `[design]` — Theme 38 review
      (`../../reviews/2026-09-07-1216-theme-38-cold-review.md` §6 C6, §7 D3).
      Owner's decision.

  **The brief** (`README.md` in this directory, his words): *"Ready made food at
  home (from a can of beer to a bag od chips to a ready made meal/dish). And
  potentially in future maybe we add dishes that have been made prior (e.g. left
  overs) and are ready to eat in the fridge which gets into what stock we have in
  the house vs recipes we can make assuming we have the ingredients"*.

  **What exists.** `data/products/` holds 87 packaged products (ADR 0090) with
  brand, pack, servings, nutrition, ingredients, allergens, origin and provenance.
  It is never served, never precached, and **nothing in the repo references a
  product id** — it is a store with no reader. Ingredient-first recipe search
  ships (`search.js` folds ingredient lines).

  **The three fences this item named, re-checked 2026-12-27 (work run
  `6440e5aa`): two of the three have moved.**
  - **"No eating events"** (ADR 0090 rule 2) still stands, but it governs the
    public repo's product store, not a person's own data on their device. It does
    not block this.
  - ~~**An eating diary is a separate app** (Theme 6).~~ Reopened by the owner on
    2026-09-29: the information *"may be stored in Faves — in the user's data
    set"*
    ([`120/010`](../120-theme-6-north-star-the-health-tie-in/010-nutrition-for-every-dish-recipe-and-serving.md)).
  - **Live lists are not synced:** half gone. Saved orders (ADR 0177) and the
    shopping list (ADR 0178) sync per person since December 2026. Only the running
    order stays on one device.
  - ~~Each of the three fences was the owner's own ruling.~~ Not shown: no words
    of his behind the first two were found in the records read on 2026-12-27.
  - Still true: 87 products, and nothing in the app reads them. Recipes can be
    searched by ingredient word, but products and recipe lines share no names to
    match on.

  🎯 **For the owner: should Faves one day know what food you have at home, so it
  can say what you could cook?** His brief says *"potentially in future"*.
  - **(a) Yes in principle, later, kept in your own data.** Costs nothing until it
    is built, and settles where it lives.
  - **(b) A small first version:** tick what you have on a recipe's ingredients,
    and the recipe list shows "you have 6 of 8". `[M]` to `[L]`. It goes stale
    unless it is kept up.
  - **(c) No, a separate app** that reads Faves' data. Then it cannot share the
    recipes and shopping list directly.
  - **Recommended: (a).** A stock list lives or dies on upkeep, and nothing yet
    shows that chore is wanted. The answer unblocks no work at once; it stops a
    session picking the boundary by accident.
