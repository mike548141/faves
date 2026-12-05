- [x] **18e follow-ups: three shapes the step rewrite leaves odd** `[S][ux]` —
      found 2026-12-05 by the build of
      [`050`](050-18e-every-measure-a-recipe-shows-not-only-the-ingredient-line.md)
      (work run `1523cc47`; ADR 0172 records each). None is in today's 20
      recipes, so no reader sees one yet; a personal recipe (Theme 11) or a
      new one could.

  ✅ **DONE 2026-12-05** (work run `1523cc47`),
  [ADR 0174](../../decisions/0174-a-length-before-a-noun-is-inch-a-bracket-restating-us-units-stays.md);
  shell `2026-12-06.3`. All three: a length before the noun it modifies is
  `-inch` (`an 8-inch cake`, `cut 1-inch pieces`; `7cm across` stays plain);
  a metric bracket after an already-imperial figure is left as written; the
  cook-mode timer notification now goes through the same conversion. The
  corpus's five changes did not move. Each fix has a test that reds when it
  is reverted. The new `cook_check` assertion had to run last: see
  [`340/430`](../340-theme-20-places-from-anywhere-owner-raised-202/430-a-second-us-zone-timer-wedges-a-later-cook-check-section.md).
  review: not warranted — wording fixes in a display-only rewrite, each
  pinned by a unit test that reds on revert.

  1. **A length with no tin word after it** reads `a 20cm cake` →
     `an 8 inches cake`: the attributive `-inch` form is used only before a
     tin word. Fix: use `-inch` whenever the measure is followed by a noun.
  2. **A metric bracket after a US-written figure**: `10 inch (25cm)` reads
     `10 inch (10 inches)`. Fix: drop or keep the bracket, never convert a
     bracket that restates an already-imperial head.
  3. **Cook mode's timer notification** still shows the raw step (°C and
     cm), as it did before 18e. It is a third surface the item did not name;
     route it through `convertStep` too.

  Each wants a unit test in `tests/step-units.test.js` and, for 3, a
  `cook_check` assertion.
