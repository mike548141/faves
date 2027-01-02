- [ ] ⏳ **Cold review owed: 17h's tin and dish suggestions (ADR 0175)**
      `[M][review]` — filed 2026-12-05 by work run `1523cc47`, which built
      the subject (so it may neither brief nor run the pass). Subject: the
      commits that close [`090`](090-17h-a-scaled-recipe-needs-a-different-tin.md),
      paths `site/js/vessels.js`, the `vessels` field in
      `site/data/restaurants/cook-at-home.json` and its rules in
      `tools/validate.py`, and ADR 0175.
      ⏳ **Waits on the owner's Fable approval** (his standing ruling: no
      Fable work, reviews included, without it). A brief is not that
      approval.
      📝 **Brief written 2026-12-06** (a fleet health sweep, orchestrator
      session `5ceec9c9`; brief-writer transcript `55343feb`, barred from
      the pass): [`docs/reviews/2026-12-06-0101-17h-tin-and-dish-suggestions-cold.md`](../../reviews/2026-12-06-0101-17h-tin-and-dish-suggestions-cold.md),
      its held-back sibling kept user-local. Queued, waiting on the owner's
      approval of the review tier.
      ✅ **Owner's pick 2026-12-05 ~20:15 UTC** (work run `1523cc47`'s
      close, an answer to offered options): *"Both, next drain
      (Recommended)"*, meaning this pass and its sibling join the next
      weekly drain, briefed by a fresh session. It approves these two
      passes only.

  - **Commitment:** a reader who scales a recipe acts on the suggested tin
    size or vessel count; the owned-size tables and the √factor rule decide
    what they buy or grab.
  - **Worst failure:** a suggestion that reads plausibly and is wrong: a tin
    too small (batter too deep, raw centre, or an overflow in the oven) or a
    count that crowds one tray, taken as the recipe's own advice because it
    sits in the step's words.
  - **Why the floor misses it:** the tests prove the arithmetic and the
    wording, not that a 28 cm tin bakes a doubled cake; the rectangular and
    inch size tables are general knowledge, not sourced (ADR 0175 says so);
    and nothing in normal use flags a plausible bracket.

  What a reviewer should attack: the owned-size tables and the 10% area
  tolerance; the "same tin, deeper" fallback's 1–1½× range against
  `data/cooking-times/` (bigger tin, same depth; same tin, deeper); whether
  the lava cakes at 16 ramekins should mention oven crowding (the next step
  still says "an oven tray"); and the cook-mode and recipe-page paths agreeing
  through `showStep`.
  - **Review bar:** ordered · 2027-01-02 · by c569bb71 · at 1838c6c1
    - Covers: tin and dish suggestions
    - Ordered by the principal: *"Both, next drain (Recommended)"*
