# 0180 — A second menu is a label on sections, never a second list

**Status:** accepted
**Date:** 2026-12-27
**Roadmap:** `530/070` slice 1 (Theme 41, stage 1 of
[ADR 0169](0169-provider-branch-and-menu-are-three-independent-objects.md))
**Replaces the candidate in:**
[ADR 0080](0080-a-venue-has-menus-plural.md) §3, which asked
for exactly this: derive the shape against a real venue, do not transcribe it.

## Context

ADR 0169 says a Branch **serves** a Menu, and that the relationship is data. ADR
0080 held `menus[]` until a real venue had two. One does: the owner said on
2026-11-15 that the Rock Yard food truck *is* a branch of Rock Yard Vietnamese
Restaurant. It is a separate record only because a branch cannot carry its own menu.

What the two records hold, measured 2026-12-27:

- Three dishes share a name **and an id**: the baguette, the vermicelli and the
  roti rolls. So does one add-on group (`baguette-filling`).
- **One name can be two dishes.** Vermicelli Noodles is $14 at the truck, with
  chicken or tofu. At the restaurant it is $29, with pork or chicken. The price, the
  choices and the allergens all differ.
- **One name can also be one dish.** The baguette is $13 at both, and both offer
  grilled pork, chicken or tofu. The two records tag it differently (pork on the
  dish in one, on the choice in the other), which is how each was transcribed and
  not a difference in the food.
- The truck was read in person on 2026-11-14; the restaurant from its site on
  2026-08-16.

## Decision

**1 · The sections stay in one list.** `menu` goes on holding every section the
venue has. A venue with more than one menu adds `menus`, and each section names its
own:

```jsonc
"menus": [
  { "id": "restaurant", "name": "Restaurant", "branches": ["allen-street"] },
  { "id": "food-truck", "name": "Food truck", "branches": ["food-truck"],
    "verified": "2026-11-14", "verifiedBy": "in-store" }
],
"menu": [
  { "section": "Small Bites", "sectionId": "small-bites", "menu": "restaurant", … },
  { "section": "Street food", "sectionId": "street-food", "menu": "food-truck", … }
]
```

Search, hearts, shared links, the order tally, the summaries and the history store
all walk `menu`. Each keeps working over the whole venue, unchanged. The menu page is
the one screen that has to choose, and it filters.

**2 · A dish on two menus is two rows, with two ids.** Never one row that a second
menu points at. A shared row shares its price, its choices and its tags, and the
vermicelli shows what that would do: pork claimed at a truck that serves none, or
soy unmentioned where tofu is one of the two choices. Where the dish really is the
same (the baguette) this costs a second row and a second heart. That is accepted:
nothing in the data can tell the two cases apart, and only one of them is unsafe.

**3 · The first menu's reading is the venue's; any other states its own**, `null`
included. An undated price takes its date from the menu it is on
(`temporal.menuReading`). Borrowing the venue's date would claim a reading nobody
made, and would make a stale menu look fresh.

**4 · Absent means one menu, served at every branch.** All 66 venues. `validate.py`
(`check_menus`) refuses a `menus` of one, a section that names no menu or an unknown
one, a menu with no sections, a branch that serves none, and a second menu with no
reading of its own. None of those has a symptom on a screen.

**5 · Nothing ships yet.** No venue carries the field, and no screen reads it. The
page, the home card and the fold-in are later slices, and two of them wait on the
owner (`530/070`).

## For the slice that folds the truck in

🚩 **A venue rename alone would move hearts onto another dish.** Adding
`rock-yard-food-truck` to `RENAMED` rewrites the venue on a stored heart and keeps
its dish id. Three of those ids already belong to the restaurant, so a heart on the
truck's $14 vermicelli would arrive on the restaurant's $29 one, looking perfectly
healthy. The truck's three rows need new ids **and** something that moves their
hearts to them, which today's `RENAMED` (venue to venue) cannot say. ADR 0169's
review caught that hearts would go dark (F2); this is the quieter half.

## Rejected

- **`menus[].sections[]`, a list inside each menu** (0080's candidate, and how the
  delivery platforms do it). Every reader of `menu` would need a second path, for
  one venue, and the one that was missed would fail by showing less.
- **A second menu as `{ dishId, price }` references** (0080 §3). Right for a venue
  whose lunch menu is its dinner menu at another price. The first real instance is
  not that, and the failure is a wrong allergen. If a venue of the
  other kind turns up, a reference can be added then, against it.
- **`branches` on each section instead of a named menu.** Shorter, and it loses the
  menu's name and its own date, which are what a reader chooses by and trusts.
- **Falling back to the venue's date when a second menu has none.** It reads as a
  harmless default and is a false claim.

## Consequences

- **A venue whose menu we do not hold still has one.** Ten files are stubs with an
  empty `menu`. That records that Faves has not got it, not that the place has none, so
  they meet ADR 0169's "at least one menu" and nothing changes for them. This is a
  session's reading of the owner's rule (the review of 0169 raised it as F1), and he is
  told rather than asked.
- When a menu is served (lunch, summer) is not here. A section's `served` and
  `available` say it today; ADR 0169 §4's one availability model is stage 3's.
- A branch's own way of ordering and its own style (the truck is takeaway, and a
  "Food truck") are still the venue's fields. The fold-in needs them on the branch,
  which is stage 2's `kind` or an earlier piece of it.
- **Not reviewed cold yet.** Nothing rests on this until slice 2 reads it, and it can
  be changed for free until slice 4 moves data. The review belongs before slice 4 and
  should take this record with it.
