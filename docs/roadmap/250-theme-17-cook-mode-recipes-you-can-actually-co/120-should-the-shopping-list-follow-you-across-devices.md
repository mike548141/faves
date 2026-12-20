- [x] **The shopping list follows you across devices** `[S]` — moved
      2026-12-05 out of 17e ([`040`](040-17e-the-rest-of-what-the-research-turned-up.md)),
      where it sat as a note: *"It does not sync across devices, for the same
      reason the order tally does not — sync's unit is a profile and this
      store is device-level. That is an open question for the owner, not a
      defect."* Not yet put to him.

  (claimed 2026-12-20-1340, session 505cd8cd, worktree work-faves-1-1333)

  The neighbouring precedent: saved orders (26b,
  [`220/020`](../220-theme-26-saved-orders-the-usual-owner-raised-2/020-26b-carry-it-across-devices.md))
  were device-level by ADR 0154 §3 until the owner ruled *"YES, SYNC IT"* on
  2026-10-18. The shopping list (ADR 0124) is the order tally's twin, so the
  same question applies, and the same build would answer it: an ADR, the store
  in the sync snapshot behind a schema bump, `sync_check` assertions.

  ✅ **Owner's pick 2026-12-05 ~20:35 UTC** (work run `1523cc47`'s close,
  an answer to offered options): *"Yes, sync it (Recommended)"*. Build it
  as 26b was built: an ADR superseding ADR 0124's device-level scope, the
  list moved into each person's profile and the sync snapshot behind a
  schema bump (an older build pauses), `sync_check` assertions, and a cold
  review queued afterwards (Fable, on his approval).

  ✅ **Built 2026-12-20 (work run `505cd8cd`), as picked.** ADR 0178
  supersedes 0124 §2. The list is per person (`profileScopedStorage`), moved
  there by the first real step of the upgrade chain (`USER_SCHEMA` 1 → 2; the
  device's list goes to whoever was active, decided by profiles.js's own
  sanitiser, now in the pure `profile-registry.js`). A named per-person
  `shopping` field rides in the backup and the sync snapshot, merged three-way
  by line (a change beats a removal; new lines keep the recipe's order by a rule
  symmetric in the two devices). `STORE_SCHEMA.profiles` 1 → 2 is the pause,
  because no older build knew the list as a store to pause on; `shopping` is
  numbered 2. A copy with no list is "no opinion". Deleting a person takes their
  list. `tests/shopping-sync.test.js` 29 cases, fourteen break-probes each
  failed tests; `sync_check` 52 → 57, its probe failed four of the five;
  `boot_check` 42/0 (its snapshot assertion relaxed for later screens, since
  they now upgrade for real), `recipe_check` 109/0, `device_check` 91/0.
  SHELL_VERSION 2026-12-21.1. The cold review it owes is queued as
  [`130`](130-cold-review-owed-shopping-list-sync.md).

  **Review intent** (the review bar's three answers, atelier `REVIEW.md`; the
  pass is queued as [`130`](130-cold-review-owed-shopping-list-sync.md)):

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
