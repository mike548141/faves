- [ ] **Sync write cadence** `[S] [sync]` — from the `130` survey
      (session `faves-55`, 2026-10-01), its proposal **K**.

  Writes are one per burst, and a burst ends after 20 s idle. Writes are the
  ceiling left after `140` and `160` (the survey's model: about 500 daily
  users on the free tier).

  The four costs, before → after, and the risks are in
  [the survey](../../reviews/2026-10-01-0418-chatty-app-survey.md) under proposal K.

  **Re-checked 2026-12-27 (work run `6440e5aa`):** **parked, nothing to ask.** On
  2026-10-16 (10:30 UTC, session `c3550459`) the owner picked *"Hold until
  needed (Recommended)"* for the related storage change,
  [`410`](410-turn-the-kv-mirror-off-after-a-clean-week.md). Usage then was 36
  requests in two weeks against a limit of 1,000 writes a day. The same trigger
  fits here, which is a session's reading: look again when writes approach that
  limit. The two options are then a longer wait than the present 20 seconds, or
  saving only when the app is hidden.

  🔎 **Premise moving 2026-10-02 (`faves-4f`):** with `340` deployed, the
  Durable Object allows 100,000 rows written a day on the free tier against
  KV's 1,000; while the KV mirror is on (`410`), KV's limit still binds. Once
  the mirror is off, the write ceiling this item sizes against is about 100×
  higher.
