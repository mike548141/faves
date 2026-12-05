- [x] **17h — a scaled recipe needs a different tin, bowl or dish**
      `[M][design][data][safety]` — owner-raised 2026-12-03 (session
      `276ac42f`). Unclaimed.

  ✅ **DONE 2026-12-05** (work run `1523cc47`),
  [ADR 0175](../../decisions/0175-a-scaled-recipe-suggests-a-tin-beside-its-own-words.md);
  shell `2026-12-06.4`.
  - **A vessel is data:** a recipe's `vessels` records the exact words of a
    sized tin or a count (keyed by text, not step position), and
    `validate.py` checks each against its step. Five recipes carry one: the
    lava cakes (8 ramekins), orange cake (20 cm tin), queen cakes (21 patty
    tins), plum cake (10-inch pan), tiramisu (20 x 20 dish).
  - **Beside the recipe's words, only when scaled:** `a 20cm cake tin or
    loaf tin (at 2×: a 28cm tin, or two 20cm tins)`; a count scales by count
    (16 ramekins); a round tin's diameter by √factor, matched to an owned
    size within 10% of the area, else two of the recipe's own tins, else
    "same tin, deeper/shallower" only with the recipe's own doneness cue,
    else nothing. A US reader sees it in inches. No cooking time is shown or
    changed (17i is the owner's).
  - **Verified at the landing:** `node --test`, the CI Python gates
    (`test_validate.py` 386 mutations), `boot_check`, `recipe_check`,
    `cook_check` and `measure_check` all clean on the rebased tree; four
    break-probes each failed as intended (one only after a test was added).
  - ⚠️ The rectangular and inch owned-size rows are general knowledge, not
    sourced. At 16 ramekins the next step still says "an oven tray".
  - review: queued as [`110`](110-cold-review-owed-17h-tin-suggestions.md)
    (the bar's three answers are there); waits on the owner's Fable approval.

  **The ask (owner, 2026-12-03, verbatim):** *"scaling things like the
  tin/bowl/whatever size when the recipe volumes change is a good catch to
  fix"* — said of the line in
  [`260/050`](../260-theme-18-metric-or-imperial-the-reader-s-choic/050-18e-every-measure-a-recipe-shows-not-only-the-ingredient-line.md)
  that a tin must not simply scale with ½×/2× because *"a doubled cake wants a
  bigger tin, which is a different feature"*. This is that feature.

  **The gap today:** the 17a scaler (ADR 0076) scales ingredient lines only.
  A step saying `20cm cake tin` reads the same at 2×, so a reader doubling the
  lava cakes or the brownie is told to pour twice the batter into the same tin.
  What `cook-at-home.json` holds, grepped 2026-12-03 — four different kinds:
  - **A sized tin:** `a 20cm cake tin or loaf tin`, `a 10-inch cake pan`,
    `a square serving dish (about 20 x 20cm)`.
  - **A count of vessels:** `8 ovenproof ramekins` (the lava cakes, the page
    in the owner's screenshot for `080`) and `patty tins (makes 21)`. These
    scale by **count** — 16 ramekins at 2× — the easy case, and the one where
    the time genuinely stays the same.
  - **A vessel the recipe already scales itself:** *"Best cooked in a
    cast-iron dish, or doubled in a baking pan"* — authored, which is the
    shape 17a's ruling prefers to a computed answer.
  - **Words only:** `a tin`, `an oven dish`, `a large baking tray`, `a wok`.
    No number to scale; at most a hint.

  🔑 **Why this matters beyond convenience: it keeps the times honest.**
  Cooking times are shown unchanged at every scale today (ADR 0076), which is
  only true if the **depth** stays the same. A tin scaled to keep the depth
  makes the unchanged time right; the same tin at 2× makes it wrong, silently.
  🚩 **Corrected 2026-12-03:** this said *"the owner ruled cooking times are
  never computed"*. He did not: his ask was *"where we can the timing"*, and
  "never" was a session's reading. He has reopened scaling times, where safe,
  as [`100`](100-17i-cooking-times-follow-the-scale-where-it-is-safe.md),
  which depends on this item for the depth cases.

  **The arithmetic, for whoever builds it:** volume scales with area at the
  same depth, so 2× wants twice the area — a round tin's diameter grows by
  √2 (20 cm → ~28 cm), not 2×. The answer then rounds to a tin people own
  (20, 23, 26, 28 cm round; standard square and loaf sizes), and where none
  is close the honest answers are *two tins of the original size* or *the
  same tin, deeper: it will take longer, test with a skewer* (17a's hint).
  Composes with 18e: the suggested size is then shown in the reader's units.

  **Shape, to settle when built (not asked now):**
  - A vessel needs to be **data**, not a regex on the step: shape, size, and
    which step names it, so the method can show the scaled suggestion in
    place. A word-only vessel ("a large bowl") gets no number — a bowl's size
    rarely matters, and a guessed one is noise.
  - Beside or instead: probably *"20 cm tin (at 2×: a 28 cm tin, or two
    20 cm)"*, so the recipe's own words survive.
  - ADR 0076's rule applies: if the suggestion cannot be stated honestly, show
    the step as written and say so, never a half-scaled one.

  **Surfaces:** the recipe page's method, cook mode, `recipe_check` /
  `cook_check`. Related: [`080`](080-17g-one-control-to-scale-a-recipe-not-two.md)
  (the scale control itself).
