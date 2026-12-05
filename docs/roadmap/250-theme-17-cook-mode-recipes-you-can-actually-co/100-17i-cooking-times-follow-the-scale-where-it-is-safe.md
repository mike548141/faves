- [~] **17i — cooking times follow the scale, where it can be done safely**
      `[L][design][data][safety]` — owner-reopened 2026-12-03 (session
      `276ac42f`). Unclaimed. Something to work on later, in his words.

  (claimed 2026-12-05-1401, session 1523cc47, worktree faves-qr-1523-times:
  the research pass only, a sourced food-safety rule per case; no code)

  💬 **2026-12-05, work run `1523cc47`, at its start:** asked *"Start its
  food-safety research pass this run, or leave it until you say?"*, the owner
  picked *"Research pass now"* (an answer to the options, not a ruling in his
  words). The build still waits for him.

  **The ask (owner, 2026-12-03, spelling corrected):** *"I think I selected an
  option you gave me, I don't think I made a ruling. Either way I am
  re-opening this as cooking times should adjust based on recipe serving
  size/mixture multiplier changes if we can and it's safe (food safety etc).
  Something to work on later, put it on the board."*

  🚩 **The record was wrong, and he is right about it.** His original ask
  (2026-08-09) was *"adjust ingredients and **where we can** the timing for
  each step"*. A session then wrote *"Don't auto-scale cooking times — and the
  owner already said so … Never a computed one"* into 17a
  ([`010`](010-17a-serves-and-scaling-it.md)), and
  [ADR 0076](../../decisions/0076-a-quantity-is-scaled-only-if-it-can-be-written-back-unchanged.md)
  carried it as *"Cooking times are never scaled."* "Where we can" became
  "never": a session's safety judgement recorded as his ruling. This session
  repeated it to him as *"you ruled"* on 2026-12-03, which is what he
  corrected. The safety reasoning in those records still stands as
  reasoning; the *rule* is now his open ask. Whoever builds this supersedes
  ADR 0076's times paragraph with a new ADR (never an edit to 0076).

  **What "if we can and it's safe" probably means — for the build's research
  pass to confirm, with a cited food-safety source for each rule:**

  | Case | Example in the corpus | Time at 2× |
  |---|---|---|
  | More of the same piece | `8 ramekins` → 16; patty tins | **Same per batch**; more batches if the oven or tray is full, so the *total* grows |
  | Bigger tin, same depth | `20cm cake tin` → ~28 cm ([`090`](090-17h-a-scaled-recipe-needs-a-different-tin.md)) | **About the same**, plus a doneness test |
  | Same tin, deeper | the same 20 cm tin at 2× | **Longer, not double** — no honest formula; a hint and the doneness test |
  | Stovetop volume | a sauce brought to a simmer, reduced | **Longer to heat and reduce**; the cue ("until thick") governs |
  | Meat and seafood | Lamb Shanks, Mussels, BBQ Prawns | Governed by each piece's **thickness**, so more pieces need about the same time (if the dish is not crowded); a per-weight rate a recipe *states* could be applied, but none in the corpus states one (2026-12-03) |

  **Safety floor, whatever the design:**
  - Never show a **shorter** time than the recipe's for meat, poultry or
    eggs, at any scale (½× included: a half-quantity in the same tin is
    shallower, but the piece of meat may not be smaller).
  - Every scaled time shows that it is **adjusted** (never passes as the
    recipe's own words, ADR 0064's rule for estimates) and keeps the
    recipe's **doneness test** beside it ("until a skewer comes out clean",
    a core temperature where one is stated). The corpus is thin here,
    measured 2026-12-03: one skewer test, a few "until golden", no core
    temperature, so the research pass may need to add sourced cues.
  - Where no safe rule applies, the time is shown as written and marked, the
    way an unscalable ingredient line is marked "as written" (ADR 0076).

  **Touches:** the method steps and cook mode's per-step timers (17b; a
  timer must start the adjusted time, not the written one), the stats
  panel's total time (ADR 0135), the shopping list (no), and the
  scale control (`080`). Depends on knowing the vessel (`090`) for the
  depth cases.
