- ⏳ **The "Dining" filter has no te reo, and the gloss on it is knowingly
  wrong** `[S][reo]` — waiting on a fluent speaker, not on a session. Arrived
  2026-08-17 with the owner's wording ruling (`010/010`).

  **The state, said plainly because the file says it too.** The label reads
  **"Dining" / "All dining"**. The gloss still reads **`Ratonga`** (*service*)
  and **`Ngā ratonga katoa`**. The two languages now name different things on
  the same control. That is recorded in `site/js/reo.js` at the point of use
  rather than papered over.

  🔑 **Why the te reo could not follow, checked rather than assumed.** There is
  **no attested abstract noun for "dining"** in te reo. Every dictionary result
  is a **place**: `wharekai` (dining hall), `taiwhanga kai` (dining area),
  `rūma kai` (dining room), `paparahua` (dining table). A *place* word on a
  control that picks takeaway from dine-in is **the exact fault 37j fixed** when
  it removed *"Ngā wāhi katoa"* — so adopting one would re-introduce a bug this
  repo has already paid to remove. The obvious head noun `kai` means **food**,
  which collides with the cuisine select's `Ngā momo kai katoa` two controls
  away.

  🛑 **And composing one is barred here.** `reo.js`'s SAFETY BOUNDARY forbids
  inventing a term without a fluent speaker. The neighbouring drafts in that file
  (`Ngā tāera kai katoa`, `Momo kai`) are compositions in **patterns the file
  already uses over nouns it already carries**; there is no such pattern or noun
  for this sense, so the same move is not available.

  **Re-checked 2026-12-27 (work run `6440e5aa`):** still open. The label still
  shows `Ratonga`. The control has **five** options, not three: Food truck and
  Cook at home joined on 2026-11-15 and have no te reo either
  (`docs/reo-review-queue.md`).

  🎯 **One question, low priority; ask it with any other te reo question.** In
  te reo the "Dining" filter says "service". Until a fluent speaker supplies the
  right phrase, should it show the English word instead?
  - **Show English** (recommended). Honest, and slightly less te reo.
  - **Leave it.** A wrong word stays on screen.
  - **Wait for a speaker** and change nothing before then.

  "Dining" itself is settled, a pick from options (2026-08-18 10:43 UTC, session
  `31411e59`). On 2026-08-16 he picked *"Not a priority — park it"* for the te
  reo review queue as a whole (session `c1dd675b`).

  🚩 **A second concern was raised with him and his wording stands, recorded so
  nobody re-opens it by reflex:** the `style` select beside this one is *"a style
  of **dining** filter"* (37k — quick eats through fine dining), so two adjacent
  controls now touch the same word.

  📌 **Until he answers, leave the gloss exactly as it is.** A wrong gloss that is
  visibly recorded as wrong beats a right-looking one that was guessed — and the
  record is what stops the next session "tidying" it into an invention.

  ⚠️ **The control gained a THIRD option on 2026-09-09 and this item did not
  move** (session faves-c1, [ADR 0117](../../decisions/0117-a-door-is-declared-never-derived.md)).
  Delivery joined Takeaway and Dine-in, and it **does** have a gloss:
  `Hīkawekawe`, the owner-nominated dictionary's own headword, noun, *"(goods)
  deliveries"* — an attested entry taken whole, which is the `tāera` case and
  not the composition this item is barred from. Marked draft, because the entry
  is the *logistics* sense and the control means *the shop brings dinner to
  you*.
  🔑 **So the shape of the problem has narrowed, and it is worth saying
  precisely:** the three *options* it had that day all carried attested te reo
  (two more have joined since, without it). What still has none is the
  control's own **label** — the word "Dining", and `All dining` — which is
  where `Ratonga` (*service*) still stands and still says the wrong
  thing.
