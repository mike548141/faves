- [~] **18e — every measure a recipe shows converts, not only the ingredient
      line** `[M][design][data]` — owner-raised 2026-12-03 (session
      `276ac42f`). Unclaimed.

  (claimed 2026-12-05-1352, session 1523cc47, worktree faves-qr-1523-steps:
  part (a), measures in the method prose for a US-customary reader)

  **The ask (owner, 2026-12-03, spelling corrected):** *"A user's preferences
  should change (re-calculate) the weights and measures used in a recipe (e.g.
  how many oz/grams of butter to put in the cake, the cake tin size in inches vs
  cm etc)."* The restaurant half of the same ask is
  [`060`](060-18f-measures-in-a-dish-s-name-and-description.md).

  **What already ships, so this item does not redo it.**
  [`010`](010-18b-recipe-quantities.md) (18b, ADR 0170, 2026-11-23) converts the
  **ingredient lines** for a reader whose cooking units are US customary — the
  explicit *"US customary (miles, °F, cups)"* setting, or Local in the US. Oven
  temperatures convert inside method steps (18c, ADR 0029). A weight given as a
  weight already converts (`250g butter` reads in ounces) — which is the
  owner's butter example (oz ↔ grams), already met on ingredient lines. GB
  stays metric for cooking (ADR 0087's table).

  **What is left — each was recorded only inside 18b's DONE text, where the
  index never shows it, so it is filed here as owed work:**

  - **(a) Measures in the method prose, tin sizes above all.** 18b converts
    ingredient lines, not steps: 6 of the corpus's 100 steps name a measure
    (`20cm cake tin`, `1 cup of flour`, `4–5mm`), so a US reader can see
    `1 cup` in a step beside `2⅜ cups` on the ingredient line it came from.
    The 18c oven rewrite is the precedent: a render-time rewrite guarded so
    every string that is not a measure stays byte-identical, proven against
    the whole corpus. A tin is a **dimension**, not a quantity: it does not
    scale linearly with ½×/2× (a doubled cake wants about √2 the diameter),
    and it rounds to the tin sizes people own (20 cm → 8 inch), not to the
    nearest decimal. Scaling the tin with the recipe is its own item, owner
    asked 2026-12-03: [`250/090`](../250-theme-17-cook-mode-recipes-you-can-actually-co/090-17h-a-scaled-recipe-needs-a-different-tin.md).
  - ~~**(b) Volume ↔ weight**~~ ⛔️ **Never asked, and out of scope.**
    🚩 **Correction, 2026-12-03:** this bullet first called volume ↔ weight
    *"the owner's butter example"*. It was not: his example was *"how many
    oz/grams of butter"* — weight to weight, which is in scope and already
    ships for ingredient lines. The volume ↔ weight reading was this
    session's, and he corrected it the same day. **Owner-ruled 2026-12-03,
    verbatim:** *"I only expect you to be able to automatically convert
    units/measures where they are relevant to one and another and can be
    calculated (e.g. with a formula) but something that you have to
    record/lookup data to convert. For example a cup is a measure of volume,
    not weight without knowing its contents. So I only expect you to be able
    to convert a cup to another volume based measure like millilitres. Same
    for length, volume, weight, time, temperature etc.."* (Read as *"…not
    something that you have to record or look up data to convert"*: the
    sentence's own example says so.) So a conversion stays **within one
    dimension** — volume to volume, weight to weight, length to length,
    temperature to temperature — by formula only. No density table, no
    per-ingredient data. `2 tbsp butter` converts to millilitres or US
    spoons, never to grams; `250g butter` converts to ounces, never to cups.
    This matches what 18b already does ("volume never becomes weight").

  **Open, for the owner when built (not asked now):** whether GB should get
  cups (ADR 0170 kept it metric for cooking).

  **Surfaces:** the recipe page, cook mode (and its per-step ingredients), the
  shopping list (ADR 0124), and 17c's quantities inside the step when that
  lands. Gates: `recipe_check`, `cook_check`,
  `tests/cooking-units*.test.js`.
