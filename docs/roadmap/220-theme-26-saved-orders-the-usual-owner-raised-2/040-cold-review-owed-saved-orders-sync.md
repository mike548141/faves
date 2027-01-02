- [ ] ⏳ **Cold review owed: saved orders sync (26b, ADR 0177)**
      `[M][review]` — filed 2026-12-05 by work run `1523cc47`, which built
      the subject (so it may neither brief nor run the pass). Subject: the
      commits that close [`020`](020-26b-carry-it-across-devices.md),
      paths `site/js/sync-merge.js` (`mergeSavedOrders`), `site/js/sync.js`,
      `site/js/user-schema.js`, `site/js/personal-data.js`,
      `site/js/profiles.js`, `site/js/sync-start.js`, the 5c2 section of
      `tools/sync_check.mjs`, and ADR 0177.
      ⏳ **Waits on the owner's Fable approval** (his standing ruling: no
      Fable work, reviews included, without it). A brief is not that
      approval.
      📝 **Brief written 2026-12-06** (a fleet health sweep, orchestrator
      session `5ceec9c9`; brief-writer transcript `b115152a`, barred from
      the pass): [`docs/reviews/2026-12-06-0041-saved-orders-sync-cold.md`](../../reviews/2026-12-06-0041-saved-orders-sync-cold.md),
      its held-back sibling kept user-local. Queued, waiting on the owner's
      approval of the review tier.
      ✅ **Owner's pick 2026-12-05 ~20:15 UTC** (work run `1523cc47`'s
      close, an answer to offered options): *"Both, next drain
      (Recommended)"*, meaning this pass and its sibling join the next
      weekly drain, briefed by a fresh session. It approves these two
      passes only.

  - **Commitment:** every person's saved usuals on every device they sync,
    and the pause that stops an older build syncing around the store;
    Delete everything's promise that nothing comes back now covers it too.
  - **Worst failure:** a silent loss: an older build's silence read as "no
    orders" and erasing them on the server, or a merge that swaps two edits
    back and forth and never settles, or a delete that comes back.
  - **Why the floor misses it:** it needs two devices on different builds,
    or an edit and a delete racing across a sync round trip; no
    single-device test, scanner or ordinary use reaches that, and the
    two-device tests were written by the same run as the code.

  What a reviewer should attack: the "no list is no opinion" rule against a
  base written by a pre-26b build (a delete there resurrects, by design,
  erring towards keeping); the deterministic tie-break when both
  sides edit one order; the 60-order cap cutting the same orders on both
  ends; the schema bump's cost (a pre-26b build pauses on every snapshot
  this build writes and refuses its backup file); and whether `heartChange`
  and the sync panel's wording should name saved orders.
  - **Review bar:** ordered · 2027-01-02 · by c569bb71 · at 1838c6c1
    - Covers: saved orders sync
    - Ordered by the principal: *"Both, next drain (Recommended)"*
