- [~] **18e follow-ups: three shapes the step rewrite leaves odd** `[S][ux]` —
      found 2026-12-05 by the build of
      [`050`](050-18e-every-measure-a-recipe-shows-not-only-the-ingredient-line.md)
      (work run `1523cc47`; ADR 0172 records each). None is in today's 20
      recipes, so no reader sees one yet; a personal recipe (Theme 11) or a
      new one could.

  (claimed 2026-12-05-1459, session 1523cc47, worktree faves-qr-1523-tins)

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
