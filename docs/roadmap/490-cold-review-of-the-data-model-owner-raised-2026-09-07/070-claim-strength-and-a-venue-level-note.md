- [x] **When a menu says "no gluten added", should Faves say "gluten free"?**
      `[M][schema][design]` — the two questions referred INTO Theme 38 (by ADR
      0097 and by `080/200`), answered with options in the review
      (`../../reviews/2026-09-07-1216-theme-38-cold-review.md` §5 strand 13, §7
      D5 and E4).

  🛑 **Withdrawn 2027-01-02 (session `6440e5aa`).** The owner told sessions to stop
  second-guessing menus for allergens and ingredients (his words: `080/310`,
  `CLAUDE.md`). Nothing changes, and this is not asked again.

  **Re-checked 2026-12-27 (work run `6440e5aa`).** This item held two unrelated
  questions. The note for a whole venue now lives on
  [`110`](110-allergen-and-dietary-tags-at-venue-and-branch-level.md), with his
  own idea about it. What stays here is how strong a claim is.

  **Counted at `72cd7235`:**
  - 16 dishes at 4 venues show as gluten free on the words "no gluten added"
    or "NGA": Southern Cross 7, Hotel Bristol 5, The Borough 3, Khandallah
    Trading Company 1.
  - Simmer's 6 dishes marked "No added gluten" show nothing.
  - 4 add-ons in those words, at 3 venues, show nothing.

  ADR 0040 chose the first reading and cites no ruling of his. ADR 0092 refused
  it for add-ons and called it the owner's call. No record was found of it
  being put to him.

  **Withdrawn: the same words get two answers. Which one?**
  1. **A label of its own, in the menu's words: "No gluten added".** The
     gluten-free filter still finds it, so nobody loses a dish and Faves stops
     saying more than the menu does. Medium: a tag, a chip, a filter rule and
     about 26 rows. ADR 0040 refused this on cost, so it needs a superseding
     record.
  2. **The same label, but the filter does not find it.** Strictest; those 16
     dishes leave the gluten-free filter.
  3. **Gluten free everywhere**, Simmer and the add-ons included. Small, and
     overstates the words to the readers who most need them exact.
  4. **Leave the two readings as they are.**

  **Recommended: 1.** It also settles most of the swap review's finding F1
  (`200/160`), where a "no gluten added" bun reads as contradicting itself.

  ---

  **History.** 🛑 In what follows, *"adding a field now means designing it
  twice"* is **not his**. A session wrote it as the description of an option he
  then picked, "Fold it into the cold review" (session `5629d02b`, asked
  2026-09-07 03:41 UTC, answered 03:44). The next ask told him he had said it
  before. So the venue-note pick below was made on a wrong account of his own
  view, and `110` puts it to him afresh.

  ✅ **OWNER RULED 2026-09-08 on the venue note — OPTION 3, DESIGN IT WIDER
  FIRST.** He declined adding `note` now. ~~taking his own earlier steer
  seriously: *"adding a field now means designing it twice"*~~ (not his words;
  see above).
  So the note waits
  for the prose design it belongs to, and Simmer's kitchen-wide allergen
  statement stays attached to its Breakfast section meanwhile — which is a
  known, accepted wrong until that design lands.
  🚩 **The cost of waiting, stated so it is a choice and not a drift:** a
  statement that all dishes may contain allergens is currently invisible to
  anyone reading the dinner menu. That is the one prose case where the
  misfiling has a safety edge, and it is worth revisiting sooner than the rest
  of the prose question if the design stalls.

  💡 **AND HE ADDED A NEW IDEA IN THE SAME BREATH, which is filed as its own
  item** — *"perhaps we should consider having allergen and dietary tags at a
  per restaurant and per branch level like how we have them on dishes"*. See
  `110` in this section. It is not a variant of the note question; it is a
  different mechanism (tags, which the app already filters and warns on) aimed
  at the same evidence.


  ## Claim strength

  **What is settled.** ADR 0040 (2026-08-15) maps the Star Group's `NGA` → `gf`
  and `NGO` → `gf-option` at dish level. **What is open:** the option-level hedge
  (*"No gluten added bun"* is reviewed, never tagged — ADR 0092, 0097) and the
  weaker claims Dirty Little Secret prints (`LG`/`LD`, refused `gf` in `080/190`).
  So `southern-cross` carries `gf` beside *"No gluten added."* in five descriptions
  and `dirty-little-secret` carries nothing for the same idea. Simmer adds five
  *"no added gluten"* cabinet items, untagged (six at the 2026-12-27 count).
  Two venues, two readings; ADR 0097
  said the question *"stays with Theme 38."*

  📋 **Options.**
  1. **Status quo** — a hedged claim stays prose, untagged. Honest, cheap, and the
     two readings stay in the corpus until ADR 0040's dish-level mapping is
     re-opened.
  2. **A weaker positive tag per claim** (`gf-hedged` or a better word): the
     filter does **not** satisfy it, the chip shows in the duller tone `350/010`
     ruled for unflagged tags, and the picker's hedge review can write it. One
     vocabulary entry, one chip label, one filter rule per claim.
  3. **A per-tag object carrying strength and provenance.** Also answers
     `110/020` (*"where does the trace tier live?"*) and `350/010` Q3
     (declared versus inferred at render). The largest payload change on the
     review's list and the only one that answers three items at once.

  The review's reading: (2) closes the two-readings defect cheaply; (3) is the
  shape the model is drifting toward and should be costed before (2) is built,
  so that (2) is not a third way of saying the same thing.

  ## A venue-level note

  Simmer prints two statements true of its whole kitchen — *"All of our dishes may
  contain allergens…"* and *"we are unable to swap one ingredient for another"* —
  and `VENUE_KEYS` has no prose slot, so both sit on the `Breakfast` section note
  (`080/200`). Sprig & Fern Berhampore parks a pizza-base dairy statement the same
  way; 1841 keeps *"open till late"* in a Mains note; Simmer's happy hour is on
  the Wine note.

  **[SUPERSEDED — he took option 3 on 2026-09-08 and declined this. Kept for
  the record.] Recommendation: add `note` to the venue**, rendered on the menu
  header under the caveat — the screen ADR 0047 asks to be named — at tens of
  bytes per venue that has one. The alternative in the corpus is a statement
  about the whole kitchen attached to breakfast.

  ## The quote, as doubted on 2026-09-09 — settled 2026-12-27: not his

  The block at the top has the source. The doubt below was right.

  What follows is a note about the *evidence* for them, not a
  challenge to the ruling they sit under.

  This repo's own Theme 38 cold review checked the quote **four days before this
  item was written** and marked it **UNVERIFIABLE**
  (`../../reviews/2026-09-07-1216-theme-38-cold-review.md:86`, row 17 of its
  citation audit), in these words:

  > §Referred: the owner said *"adding a field now means designing it twice"* —
  > The referral is evidenced by commit `43a4208`; the quoted words appear in no
  > record but the brief.

  🔎 **Re-checked 2026-09-09 and the finding holds.** `grep -rn "designing it
  twice"` across `docs/SESSIONS.md`, `docs/decisions/` and `docs/roadmap/`
  returns the review line above and **the two occurrences in this file** — and
  nothing else. There is no session log entry, no ADR and no transcript carrying
  it. The **referral itself is evidenced** (commit `43a4208`); it is the
  *wording* that has no first-hand home.

  🔑 **Why it is worth flagging on this item specifically.** The quote is not
  decoration here — it is cited **twice**, and it is the stated reason the ruling
  went the way it did (*"taking his own earlier steer seriously"*). A paraphrase
  that has hardened into quotation marks carries his authority forward
  unchallenged, and this board has a recorded pattern of records getting
  *stronger* than their sources, never weaker.
  ~~**This changes nothing about the ruling. Do not re-open the decision on the
  strength of this note.**~~ *(Superseded 2026-12-27: the option he picked
  repeated the line to him as his own, so `110` asks again. His pick stands
  until he answers.)*
