- [ ] ⏳ **Cold review owed: the shopping list syncs (250/120, ADR 0178)**
      `[M][review]` — filed 2026-12-20 by work run `505cd8cd`, which built
      the subject (so it may neither brief nor run the pass). Subject: the
      commits that close [`120`](120-should-the-shopping-list-follow-you-across-devices.md):
      `site/js/user-schema.js` (the first real upgrade step, schema 1 → 2),
      `site/js/profile-registry.js`, `site/js/shopping-record.js`,
      `site/js/sync-merge.js` (`mergeShopping`), `site/js/sync.js`,
      `site/js/personal-data.js`, `site/js/profiles.js`, `site/js/shopping.js`,
      `site/js/recipe-move.js`, `tools/move_recipes.mjs`, the 5c3 section of
      `tools/sync_check.mjs`, the schema-2 fixtures, and ADR 0178.
      ⏳ **Waits on the owner's Fable approval** (his standing ruling: no
      Fable work, reviews included, without it). A brief is not that
      approval.
      📝 **Brief written 2026-12-27** (a brief-writing sub-agent of work run
      `6440e5aa`, both barred from the pass):
      [`docs/reviews/2026-12-27-1217-shopping-list-sync-cold.md`](../../reviews/2026-12-27-1217-shopping-list-sync-cold.md),
      its held-back sibling kept user-local. Queued, waiting on the owner's
      approval of the review tier.
      Intent record: [`120`](120-should-the-shopping-list-follow-you-across-devices.md)
      § *Review intent* (the bar's three answers, and what to attack).
  - **Review bar:** owed · 2027-01-02 · by c569bb71 · at 1838c6c1
    - Covers: the shopping list syncs
    - Commitment: every person's shopping list on every device
    - Worst failure: a list is lost on every device at once
    - Why the floor misses it: it needs two devices on different builds, and the one-time
      step runs on real data at first load
