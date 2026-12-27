- [ ] **17f — substitute an ingredient, and carry the choice into the method**
      `[L][design][schema][safety]` — owner-raised 2026-12-03 (session
      `276ac42f`). Unclaimed. Takes over 17e's *Substitutions* bullet
      ([`040`](040-17e-the-rest-of-what-the-research-turned-up.md)), which was
      a one-line research note and is now pointed here.

  ✅ **The second reading and the gate landed 2026-12-27** (work run
  `6440e5aa`; claim released, the build is still open). All 47 entries were
  read by a session that wrote none of them. Ten were tightened, every one
  from "safe" to "check the pack", among them the gluten-free flour blend,
  which was recorded as *removing* gluten beside its own note that some blends
  contain wheat starch. The list is in `data/substitutes/README.md` § *Second
  reading*. `tools/check_substitutes.py` now refuses an entry whose allergen
  half contradicts its diet half (24 self-test cases; run on the table as it
  stood before the reading, it names that blend). In CI.
  - Still open for the build: a coconut tag and a seed tag, whether to show a
    range where sources disagree, and the owner's two undecided questions
    below.
  - review: not warranted, no code reads the store. The build that first reads
    it carries the bar, this store and gate included.

  ✅ **§1's research pass landed 2026-12-05** (work run `1523cc47`; claim
  released, the build is still open). `data/substitutes/generic.json`: 47
  generic pairs from 24 fetched pages (nine university extension services,
  King Arthur, Edmonds, Anchor and others), each with a ratio, the role it
  works for and fails for, what changes, allergen and diet effect in the
  repo's tag vocabulary, and its sources; schema and caveats in
  `data/substitutes/README.md`. Nothing renders it.
  - **Sources disagree on nine**, all figures kept (honey for sugar ¾ to
    1 cup; baking powder per cup of self-raising flour 1¼ to 2 tsp;
    aquafaba per egg 3 tbsp or ¼ cup; …).
  - **The orchestrator tightened five allergen entries** the worker had
    marked as removing an allergen that depends on the product (margarine,
    NZ cornflour, which may be wheaten; oat milk and oats add gluten). Rule
    now in the README: a label-dependent removal is never in `removes`.
  - 🔎 **Of the owner's own examples, cornflour, buttermilk and almonds
    appear in none of the 20 published recipes** (counted 2026-12-05);
    eggs, butter, sugar, flour and milk are the common hits.
  - **Owed before any build reads it:** a second reader of the allergen and
    diet fields (they are the worker's classification of plain
    ingredients, not quoted from the sources), and a `check_substitutes.py`
    gate. Open for the build: a coconut tag and a seed tag (neither is in the
    vocabulary), and whether to show a range where sources disagree.
  - review: not warranted for the store alone; no code reads it. The 17f
    build that first reads it carries the review bar, this store included.

  **The ask (owner, 2026-12-03, spelling corrected, verbatim otherwise):**
  *"In recipes we should be able to suggest substitute ingredients for a
  recipe — for example if you don't have buttermilk for your pancakes what else
  can you use. The UX might be some type of indicator on an ingredient where we
  know of other ingredients they can substitute for something like cornflour,
  and when the user taps on it Faves can suggest a substitute ingredient. If
  the user picks one of the substitutes then that substitute ingredient should
  be shown in the recipe's list and method steps so it's easy for the user to
  follow and understand.*

  *I've not decided yet if a substitute should be saved in the user's
  preferences for all recipes (e.g. always replace almonds with X), for that
  specific recipe each time they use the recipe in the future (e.g. they could
  take a copy of the recipe as a whole and save it to their 'My Recipes'
  space), or if it's just for that session while they make that recipe and is
  forgotten or has to be reconfigured next time they use the recipe. Heck we
  could even do a feature that makes suggestions on substitutions like Faves
  being able to say 'Hey you're allergic to X so we suggest substituting X with
  Y in this recipe' or 'Faves has noticed that you are often replacing full
  cream milk with trim milk, do you want to do that in all your
  cooking/recipes?'.*

  *I think this could also be used in the restaurant dishes as a dish
  configuration e.g. scrambled eggs vs poached, or brunch with or without
  tomato, or get the combo of kebab, coke and chips. If we design and code this
  in a certain way this could be re-usable for both configuring a dish vs
  recipe substitutions."*

  ## What already exists to build on

  | Piece | Where | What it gives this item |
  |---|---|---|
  | An ingredient line is a part with its own tags, composed through `composeTags` as a fixed, pre-selected option | 22e ([`350/020`](../350-theme-22-the-personal-layer-holistically-owner/020-22e-tags-sorted-collapsed-and-explained.md)) | Its stated aim was *"ONE mechanism for add-ons and ingredients, so it is future-proof"* — this item is the future it was proofing for |
  | A note on an ingredient (the lava cakes' chocolate carries an owner substitution note) | 22e | Today's only substitution content: prose, not choosable |
  | A swap names what it replaces (`replaces`) | 14 ([`200/160`](../200-theme-14-order-it-the-way-you-eat-it-add-ons-c/160-a-swap-is-not-an-extra.md), ADR 0168) | The dish-side shape of the same idea; the owner ruled a swap may remove an allergen *"when the menu says so"* |
  | Add-on options, required choices, combos | Theme 14 (ADR 0048, 0092; [`200/020`](../200-theme-14-order-it-the-way-you-eat-it-add-ons-c/020-14f-combos-several-dishes-ordered-as-one.md)) | Scrambled vs poached is a required choice; no tomato is a removal; kebab + coke + chips is a combo — all three of the owner's dish examples have a home or an item already |
  | Amounts read from a step's own words (17c [`030`](030-17c-quantities-inside-the-step.md), shipped 2026-12-27, ADR 0179) | Themes 17, 36 | The same reader can find the ingredient a step names, with no ids, so 36b is **not** a prerequisite. It says nothing on doubt (amounts in 27 of 100 steps), so where a step cannot safely be rewritten the page must still show the swap plainly beside it |
  | My Recipes (copy and keep a recipe) | Theme 11 (11b) | The owner's middle persistence option depends on it |

  ## What this item adds

  1. **Content: a curated substitute table, built by research first.** The
     owner, 2026-12-03, verbatim: *"I do anticipate for this you will need to
     do the research (in a future session) to find what the common
     substitutes are that we can use generically in recipes. For example
     common replacements for cornflour, or trim vs full cream milk."* So the
     first piece of work is a **research pass** (no code): the common,
     generic substitutes (cornflour, buttermilk, eggs, milks, sugars, …),
     each with its ratio, what it changes in the result, its allergen and
     diet effect, and at least one cited source; filed in the repo's research
     store for the owner to see before anything renders it.
     The table's shape: per ingredient, or per
     ingredient-in-this-recipe (buttermilk → milk + lemon juice is general;
     what replaces an egg depends on what the egg is doing). Each entry carries
     a source, like every other claim in the data. The 2026-08-09 research
     note's *"curated only; never generated"* is a session's recommendation,
     not an owner ruling, but the reason holds: a wrong substitute ruins a
     dinner. The owner's suggestion features read from the curated table; they
     do not invent substitutes.
  2. **UX:** an indicator on an ingredient that has substitutes; tap to see
     them; pick one and the ingredient list, the method steps, cook mode and
     the shopping list all show the substitute, with a way back to the
     original. 44 px targets; the indicator must not read as an allergen chip.
  3. **Safety:** substituting changes the dish's tags. A recipe differs from a
     venue swap in one way that matters: the reader is the cook, so the
     original really is gone. The substitute still has to be positively
     tagged before a diet label holds (22e: an untagged part leaves a label
     unknown, never true), and its own allergens union in. ADR plus
     break-probes in both directions, as 200/160 demanded for swaps.
  4. **One mechanism with dish configuration** — the owner's last paragraph.
     Read 22e, 200/160 and `490/050` (*one shape for a dish with choices*)
     before designing; the shared core is probably "a part with alternatives,
     one chosen, tags composed from the chosen set", with the recipe side
     adding *carry the choice into the method*.

  ## 🎯 Two questions for the owner

  Both are his: he wrote *"I've not decided yet"* (in the ask above) and nothing
  since answers either. Re-checked 2026-12-27 (work run `6440e5aa`): 47 entries,
  17 of them recorded as removing an allergen; still no code reads the store;
  cornflour, buttermilk and almonds are still in none of the 20 published recipes.

  **1. You swap an ingredient in a recipe. How long does the swap last?**
  - **(a) This cooking session only.** Simplest. You redo it every time.
  - **(b) Remembered for that recipe, for you**, marked on the page, with a way
    back to the original. It follows you between devices, as your note on a recipe
    does. Needs a new saved field in backup and sync.
  - **(c) In every recipe, always.** Most convenient and most risk: a swap that
    suits a sauce can ruin a cake, and the table records what each swap fails for.
  - **Recommended: (b).** (c) can be added later without undoing it.

  **2. Should Faves suggest swaps itself?**
  - **(a) Only when you tap an ingredient.**
  - **(b) Also for an allergen you have flagged**: offer a swap that removes it.
    It may use only entries recorded as removing that allergen, which already
    leaves out anything that depends on the label.
  - **(c) Also from habit** (*"you are often replacing full cream milk with trim
    milk"*). Means recording and reading what you cook.
  - **Recommended: (a) in the first build, then (b). Not (c).**

  His answers unblock the build: `[L]`, with an ADR and a cold review, because it
  changes what a recipe says it contains.
