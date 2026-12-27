- [x] **Take the retired family-attributed dish titles out of live docs,
      comments and tests** `[S][docs]` — raised 2026-11-21 as a question by the
      family-name neutralisation sweep
      ([its log](../../sessions/2026-11-21-0526-family-name-neutralisation-sweep.md)).

  ✅ **Done 2026-12-28 NZ (2026-12-27 UTC, work run `6440e5aa`).** Two shipped
  comments, five test files, two tool comments, the changelog and two board files now
  use the dish without the name. Left as they are: closed records, and the entries the
  recipe-move and redaction tools match on. Git history still holds the old wording.
  review: not warranted, wording only.

  **Re-checked 2026-12-27 (work run `6440e5aa`):** **ready to build, not a
  question any more.** The case for leaving them was that the title was an
  approved, published attribution. That ended. The owner's words (2026-11-23
  20:37 UTC, session `f9ee6733`): *"I have moved the recipes with family
  attributions into my private recipes so it stays private"*. None of the
  recipes is published now ([ADR 0171](../../decisions/0171-family-recipes-the-owner-made-private-leave-the-research-store.md)).

  What he has picked before covers the rest: *"Neutralise all live docs"*
  (2026-08-06 10:35 UTC, session `5a7e4f65`), and the 2026-11-21 answer that log
  quotes. So this applies standing answers; it is not a new ruling, and the
  commit should say so.

  **The work.** Neutral wording in the live docs, tests and tool comments, and
  in two comments under `site/js/`, which every phone downloads, so
  `SHELL_VERSION` moves too. **Leave** closed records (session logs, reviews,
  accepted ADRs, done items), and the entries the recipe-move and redaction
  tools match on. No list of files is kept here on purpose: this repo is public.
