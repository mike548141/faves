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
      approval, and no brief is written yet: a session that did not build
      the subject writes it.

  - **Commitment:** every device's shopping list survives the first real
    run of the upgrade chain, lands on the right person, and then follows
    that person between their devices; an older build pauses rather than
    syncing around it.
  - **Worst failure:** a silent loss on every device at once: the step
    moving a list to a person the app never shows, a backup's list dropped
    on restore, an older build's silence read as "list cleared", or a
    merge that reorders or drops lines and never settles.
  - **Why the floor misses it:** the step runs once per device, on real
    data, on the first load of this build; a wrong step is not undone by
    the next deploy. Two-device and old-build behaviour needs two browsers
    on different builds. The tests were written by the same run as the code.

  What a reviewer should attack: the step's two halves against real schema-1
  shapes (a stale `activeId`, no registry, a backup with no active flag); the
  choice of `profiles` as the number older builds pause on (ADR 0178 §6) and
  its cost; the merge's order rule (is it really symmetric, does it settle
  after `putRecipe` re-appends a group); a tick against a new amount on the
  other phone (one is kept by `tieBreak`); `boot_check`'s relaxed snapshot
  assertion for later screens; whether a shared phone's other people losing
  sight of the household list needs saying in the app, not just the changelog.
