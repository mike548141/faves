- [ ] **Stage 1: a branch can serve its own menu**
      `[L][schema][ux][data]` — filed 2026-12-27 by work run `6440e5aa`. The
      first build stage of
      [ADR 0169](../../decisions/0169-provider-branch-and-menu-are-three-independent-objects.md)
      (decision 9), and the one a real record waits on. Until now it was only in
      that ADR and in `010`'s closing line, so no queue could offer it.

  ✅ **Slice 1 done 2026-12-27 (work run `6440e5aa`),
  [ADR 0180](../../decisions/0180-a-second-menu-is-a-label-on-sections-never-a-second-list.md);
  claim released.** `menus` names a venue's menus and the branches that serve each;
  every section stays in `menu` and names its own, so search, hearts, links and
  orders need no change. `validate.py` refuses the shapes that would fail silently
  (13 cases in `test_validate.py`), an undated price takes its own menu's date, and
  `tests/menus.test.js` folds the real truck into the real restaurant to prove it
  holds. No venue ships it and nothing on screen changed. **Slices 2 to 4 are open.**

  **What is already settled, and by whom.**
  - The model: the owner said go on 2026-11-16, and corrected it to three
    independent objects joined by relationships (ADR 0169).
  - The instance, his words, 2026-11-15 (`520/040`): *""Rock Yard Food Truck" is
    a branch of "Rock Yard Vietnamese Restaurant""*. It is its own record only
    because a branch cannot carry a menu yet, and it folds in when one can.
  - ADR 0080 held `menus[]` until a venue with two menus was real. This is that
    venue, and 0080 says to derive the shape from it, not to copy 0080's.

  **What the truck needs, counted 2026-12-27 from the two records.** Seven
  dishes against the restaurant's nine sections; its own prices (vermicelli $14
  against $17 or $29); its own four add-on groups; its own `verified` date and
  method; `orderMode` takeaway only; the `food-truck` vibe; no hours.

  **Why it was filed and not built that night.** It decides things the owner will
  see, and a wrong first shape is expensive: hearts, orders and shared links all
  key on venue and dish.

  ✅ **Question 1 answered 2027-01-02 (session `6440e5aa`): he picked "One card"**,
  the recommended option, from options a session wrote. One Rock Yard card, which also
  appears under Food truck and says the truck has its own menu.

  ✅ **Question 2 answered the same day: he picked "Pick the branch"**, over the
  recommended switch, from options a session wrote. Choosing the truck in the branch
  card changes the menu below it, with no new control. He was told that on a phone the
  prices then change out of sight, so the build should name the menu in its own
  heading. Arriving from the Food truck filter opens the truck's menu.
  **Slices 2 and 3 are unblocked.** One heart or two for the three dishes on both menus
  was not put to him.

  **The two questions as put to him, recommendation first.**
  1. **On the home list, is it one card or two?** (a) **One card, Rock Yard,
     that also answers to "Food truck"** and says the truck has its own menu:
     true to *"is a branch of"*, and what he described. (b) Two cards, as today,
     linked: easier to stumble on, but it is what folding in was meant to end.
     Recommended: (a).
  2. **On the menu page, how does a reader change menu?** (a) **The page opens on
     the menu of the branch that leads the contact card, with a plain two-way
     switch above the menu, "Restaurant" and "Food truck"**, shown only where a
     venue has more than one menu; a reader who came from the "Food truck" filter
     lands on the truck's menu, because the truck has no hours and so never leads the
     card by itself. (b) Choosing a branch in the contact card
     changes the menu, with no switch. (c) Both menus down one page: simplest, but
     the baguette appears twice, which invites ordering from the wrong one.
     Recommended: (a), because (b) hides it: on a phone the card and the menu are not
     on screen together.

  🚩 **Tell him with it:** three dishes are on both menus (baguette, vermicelli, roti
  rolls), so whether one heart covers both is something he would see too.

  **Slices, each landing on its own and leaving every current file valid.**
  1. *The shape and its gate, with no data moved.* An ADR, `validate.py` rules,
     and `data.js` giving every screen the same object it has now for the 66
     venues with one menu. ✅ Done, above.
  2. *The menu page.* The switch, the menu's own date and add-ons, and a
     `*_check.mjs` that opens each menu. A dish on both menus is two rows with one
     heart or two: decide it in the ADR, on ADR 0051's terms.
  3. *Search, the home card, price band and `gen_summaries.mjs`* over all of a
     venue's menus.
  4. *Fold Rock Yard in.* A **cold review** belongs here: it rewrites what people
     have saved.

  🚩 **A trap in the ADR's own text** (its cold review, finding F2,
  `docs/reviews/2026-11-15-1855-adr-0169-and-heic-exif-reader-cold.md`).
  Consequence 1 says `formerIds` keeps every heart, citing ADR 0153. That moves a
  retired **dish** id. A heart is keyed on the **venue** id too, and folding the
  truck in retires one, so slice 4 needs an entry in `site/js/renames.js`'s
  `RENAMED` table, and the venue-level `formerIds` that `validate.py` holds it to.
  Following the ADR as written would leave every truck heart dark.
  🚩 **And the `RENAMED` entry alone is worse than dark** (found building slice 1,
  ADR 0180). It keeps a heart's dish id, and three of the truck's seven ids already
  belong to the restaurant, so a heart on the truck's $14 vermicelli would arrive on
  the restaurant's $29 one. Slice 4 needs a move that names the dish as well.
