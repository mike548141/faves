- [ ] 🎯 **Should the shopping list follow you across devices?** `[S]` — moved
      2026-12-05 out of 17e ([`040`](040-17e-the-rest-of-what-the-research-turned-up.md)),
      where it sat as a note: *"It does not sync across devices, for the same
      reason the order tally does not — sync's unit is a profile and this
      store is device-level. That is an open question for the owner, not a
      defect."* Not yet put to him.

  The neighbouring precedent: saved orders (26b,
  [`220/020`](../220-theme-26-saved-orders-the-usual-owner-raised-2/020-26b-carry-it-across-devices.md))
  were device-level by ADR 0154 §3 until the owner ruled *"YES, SYNC IT"* on
  2026-10-18. The shopping list (ADR 0124) is the order tally's twin, so the
  same question applies, and the same build would answer it: an ADR, the store
  in the sync snapshot behind a schema bump, `sync_check` assertions.
