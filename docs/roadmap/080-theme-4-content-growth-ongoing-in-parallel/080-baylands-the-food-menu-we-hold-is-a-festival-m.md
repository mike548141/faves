- [x] **Baylands — the food menu we hold is a festival menu** `[S][content]`.
      It is `WOAP_Menu_2026-1-Food_Menu.pdf`, a **Wellington on a Plate** menu
      whose embedded `/CreationDate` is **2026-08-04**. It is not the brewery's
      standing menu and it comes down when the festival ends, so this is a
      *scheduled re-read*, not a gap: go back once the festival is over and
      record whatever the kitchen returns to. Append, never overwrite — the
      departed festival dishes move whole to `data/history/dishes/baylands.json` <!-- pathscan:allow: the history file is created BY this item when the festival menu comes down — naming it before it exists is the point -->
      (ADR 0023 / ADR 0047), because a festival menu is exactly the kind of
      thing the history store exists to keep.

  ✅ **Done 2026-12-27 (work run `6440e5aa`).** The festival ended and the brewery
  links its own menu again, dated 2026-11-16, from its
  [taproom page](https://baylands.beer/pages/tasting-room) (*"our current food
  menu"*). Every dish was read off that PDF.
  - **32 dishes now:** 13 kept their ids (four of them renamed), 19 are new,
    pizzas among them. Seven prices moved and their old values are in
    `data/history/prices/`. Thirteen dishes left, the tacos, the platters and the
    festival burger with them, whole, in `data/history/dishes/`.
  - **Opening hours at last.** The same page states a normal week (Wednesday to
    Sunday), so the card can say open or closed. Its Christmas table is not
    modelled.
  - `verified` is the menu's own date, 2026-11-16, not the day it was read: the
    conservative choice the owner made for another document on 2026-08-22.
  - **Kumara Rosti:** printed gluten free and served with couscous, which is
    wheat. The claim is not carried, the dish is tagged as containing gluten, and
    a `needs` note says why.
  - **`split_data.py` could not hold a whole section leaving**, because none ever
    had. It now drops the empty heading and marks the rows so the section can be
    rebuilt; a row keyed to a section that never existed is still refused. Three
    new cases in `test_split_data.py`, one a break-probe.
  - **On whose word:** no new word from the owner. This is the re-read this item
    scheduled when his 2026-08-16 fetch found only the festival menu.
  - Not carried: *"some traces maybe present"*, a statement about the whole menu,
    which the record has nowhere to put (`490/070`).
