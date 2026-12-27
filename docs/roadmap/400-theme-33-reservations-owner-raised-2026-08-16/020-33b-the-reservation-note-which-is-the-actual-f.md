- [ ] **33b — the reservation note, which is the actual feature** `[M][js][design]`

A device-local, per-profile record the reader creates *themselves* after
booking: venue, date, time, party size, an optional note, and the booking
reference if they have one. No backend, no accounts, works in flight mode.

- **It rides `profileScopedStorage()`** with the rest of the personal layer
  ([ADR 0012](../../decisions/0012-device-local-profiles.md)), and inherits every rule
  Theme 32 sets out: in the export (Theme 12), in the wipe, never sent, never
  precached.
- 🚩 **It holds more personal data than anything Faves stores today** — a party
  size, a place and a *future time you will be there*. That is a
  movement record. It never leaves the device, and the repo never sees it. Worth
  an ADR of its own before a line is written.
- **The offer to create one goes where the booking link is**, on the way back:
  tap "Book on ResDiary", come back, and Faves asks "did that work? want me to
  remember it?". Never assume the booking happened — we cannot know.
- **Hand the reminder to the phone, not to us.** A generated `.ics` the reader
  saves into their own calendar gets them a real alert with no notification
  permission, no push service and no backend. Reminders inside Faves would
  need a service worker push, which needs a server — out of scope by
  construction.

**Re-checked 2026-12-27 (work run `6440e5aa`):**
- Six of the 66 venues carry a booking link; for the rest it is a phone call.
- "No backend" is out of date. Faves has a sync server that holds encrypted
  copies, so there is now a choice the item did not have: does the note stay on
  one phone, or follow you?
- Faves still stores nothing about where a reader will be. The activity history,
  the nearest thing, was built never to sync (ADR 0164).
- Whether the "manage my booking" link is the minimum bar was a false choice. It
  is one optional field on the note, so any version of the note includes it.

🎯 **For the owner, two questions:**
1. **Faves cannot know if a restaurant changes or cancels your booking. Is a note
   you wrote yourself, with a link to the booking page, still useful?**
2. **That note says where you will be, and when. Are you happy for Faves to hold
   it, and only on that phone?**

- **(a) Your calendar holds it.** Faves hands your calendar an entry with the
  venue, address and time, and keeps nothing. `[S]`. Does not give you upcoming
  reservations inside Faves.
- **(b) A note in Faves, on this phone only**, plus the calendar entry: venue,
  time, party size, reference, manage link. Soonest first, worded "you noted",
  never "confirmed". `[M]` plus an ADR.
- **(c) As (b), and it follows you between devices.** Puts your future
  whereabouts, encrypted, on a server. `[M]` to `[L]`.
- **(d) Drop it.**
- **Recommended: (b).** It is what the brief asks for, and syncing can be added
  later. If the second answer is no, (a) is a good result in its own right. (b)
  also unblocks [`030`](030-33c-several-at-once-s-design-depends-on-33b.md),
  several at once.
