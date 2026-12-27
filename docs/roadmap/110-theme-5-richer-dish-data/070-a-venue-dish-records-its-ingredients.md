- [ ] 🎯 **A venue dish records its ingredients where they are available,
      for search and allergen tags, never shown** `[L][design][schema][data]`
      — owner-raised 2026-09-29 (session faves-ec). Direction captured; not
      designed.

  **The brief, in his words:** *"Where it is available we should store the
  ingredients of a restaurant dish in the data model so that it can be used in
  searches, informs allergens tags etc.. Unlike recipes I do not expect to
  present the dish ingredients to the user."*

  **What it asks for**
  - An ingredient list on a restaurant dish, **only where one is available**
    (the menu, the venue, or a published source). None is invented. That is
    Theme 5's *"don't fake it"*, and ADR 0025's *no tag = not stated*.
  - **What it's for:** search (finding "chorizo" when the menu line just says
    "the Spaniard") and allergen and diet tags (the tagger reads ingredients,
    not only the description). It also feeds nutrition,
    [`120/010`](../120-theme-6-north-star-the-health-tie-in/010-nutrition-for-every-dish-recipe-and-serving.md).
  - **Never displayed.** Recipes show their ingredients; a venue dish does not.

  **What already exists to build on**
  - Recipe ingredients have a shape of their own (ADR 0070), and each can carry
    its own allergens and note (ADR 0138). 22e ruled
    ([`350/020`](../350-theme-22-the-personal-layer-holistically-owner/020-22e-tags-sorted-collapsed-and-explained.md))
    that add-ons and ingredients share **one** tag-composition mechanism, so a
    venue dish's ingredients should plug into it rather than add a second one.
  - Allergen tag tips already store the words that triggered each tag for a
    venue dish (`tagNotes`). An ingredient list is a richer source for the same
    tips.

  **Where the list lives: settled by later work, not a question.** Re-checked
  2026-12-27 (work run `6440e5aa`). The home search has read a file built in the
  repo since 2026-09-30 (roadmap `510/020`), which ships one search string per
  dish and never what it was built from. So the list stays in `data/`, tags are
  computed in the repo, and only its words reach a phone.
  - Build detail: the search inside a menu page reads the venue's own file, so it
    needs those words too.
  - Design detail: a hit on an ingredient the page does not show needs a reason on
    screen ("matches an ingredient"), or it reads as a mistake.

  🎯 **For the owner: some chains publish ingredient and allergen sheets. May Faves
  copy from those, or only from what you hand over?** No venue dish has an
  ingredient list yet (0 of 3,809 on 2026-12-27). *"Where it is available"*
  (above) reads as a yes, but his 2026-08-16 rule is explicit (*"if I don't give
  them to you or tell you to fetch them they are not"*), so it needs his word.
  - **(a) Yes, for venues already in Faves, from the venue's own published
    sheet.** Better allergen tags, which is the main prize. A site that forbids
    automated reading stays out (Subway's guide is recorded as one).
  - **(b) Only sheets you give or name.** Slower; keeps the August rule exactly.
  - **(c) Not now.**
  - **Recommended: (a), chains only.** It unblocks the store and one chain as a
    trial, `[M]`; every chain is `[L]`. Pizza Hut comes first: its sheet is
    already known
    ([`020`](020-ruled-2026-08-16-capture-present-and-trace-sep.md)).
