- [x] **18e — every measure a recipe shows converts, not only the ingredient
      line** `[M][design][data]` — owner-raised 2026-12-03 (session
      `276ac42f`). Unclaimed.

  ✅ **DONE 2026-12-05** (work run `1523cc47`), [ADR 0172](../../decisions/0172-method-step-measures-convert-for-a-us-reader.md);
  shell `2026-12-06.1`. Part (a) built; (b) is struck below, by the owner.
  `site/js/step-units.js`'s `convertStep` is the one call the recipe page,
  cook mode (shown and spoken) and the collection preview all make, so they
  cannot disagree. Render-time only: the stored step, its tick key, timers,
  the allergen tagger and search still read the raw text. Within one
  dimension, by formula. A metric, NZ or GB reader gets the identical string.
  - **The corpus, measured:** 5 measures in 5 of 100 steps change for a US
    reader: `a 20cm cake tin` → `an 8-inch cake tin`; `4–5mm` → `3/16 inch`;
    `(about 20 x 20cm)` → `(about 8 x 8 inches)`; `7cm across` →
    `2¾ inches across`; `0.5cm from the top` → `3/16 inch from the top`.
    `1 cup of flour` is spelled by the ingredient lines' own function, so it
    agrees with its line. A test asserts the whole change list, so a new
    recipe with a new measure fails until a person reads it.
  - **Tins** round to a whole inch within 6%; other lengths to a ruler grid
    (sixteenths under an inch). Under ~3 mm, a range across two vessels, and
    anything past ADR 0170's 8% rule stay as written.
  - **Verified:** `node --test` 2122/0 (20 new); `recipe_check` 102/0 and
    `cook_check` 89/0 with new US-reader assertions; `boot_check` 42/0; the
    CI Python gates clean on the rebased tree. Seven break-probes each failed
    a test as intended; the live-repaint browser assertions were not
    break-probed.
  - Three odd shapes the corpus does not contain are filed as
    [`070`](070-18e-follow-ups-three-shapes-the-step-rewrite-leaves-odd.md).
  - review: not warranted — render-time, reversible on the next push; the
    corpus change list is asserted exactly and every surface calls one
    function, so a wrong conversion surfaces as a failing test, not in use.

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
  ✅ **Settled 2026-12-05 ~20:30 UTC** (work run `1523cc47`'s close, an
  answer to offered options): *"Keep GB metric (Recommended)"*. No change.

  **Surfaces:** the recipe page, cook mode (and its per-step ingredients), the
  shopping list (ADR 0124), and 17c's quantities inside the step when that
  lands. Gates: `recipe_check`, `cook_check`,
  `tests/cooking-units*.test.js`.
