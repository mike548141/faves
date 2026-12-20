- [~] **The shopping list follows you across devices** `[S]` — moved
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
