- [ ] 🎯 **28i — Chicken, lamb and falafel kebab: one dish marked "vegetarian
      option", or separate dishes?** `[S][design][schema]` — the item is small
      because it is one ask; what it unblocks is not. It holds 40 groups of
      `28p` and nothing else.

  **Re-checked 2026-12-27 (work run `6440e5aa`).** Not urgent, and two of its
  premises have moved.

  - **What he picked:** "Split it: merge the safe ones now", from options
    (session `9758e7c0`, 2026-09-08 23:45 UTC). It left the rest until the rule
    question was settled.
  - **Counted at `72cd7235`:** 40 groups would lose a claim if merged: 46 pairs
    of group and claim, 70 dishes, nearly all "vegetarian". Another 54 groups
    agree on their claims and do not wait on this.
  - **`28k` and `28o` are done**, so this no longer blocks them.
  - 🔎 **"The filter has no word for that" is false.** `v-option` ("vegetarian
    option") exists, 16 dishes carry it, and the vegetarian filter finds it. The
    shipped `composeTags`, run on a made-up kebab tagged `v-option`, keeps the
    label for falafel and for halloumi, and drops it for chicken with "Chicken
    is meat, so this is no longer vegetarian". **So ADR 0048 §3 may not need
    amending.** What stops it is ADR 0130 §3's rule in `validate.py`, that every
    variant restates its dish's claims exactly.
  - **Not tested:** the row when the default choice is the chicken one. The row
    follows the current choice, so the filter could hide the dish. That needs
    designing first.

  🎯 **For the owner: should they become one kebab marked "vegetarian option",
  where falafel keeps the label and chicken removes it?**
  1. **Yes.** Fits his "one dish" pick. Medium to large: a record, the validator
     rule, the default-choice design, then 40 merges. Falafel would read
     "vegetarian option", a little weaker than "vegetarian".
  2. **No, keep them separate for good.** Free and safe. Near-duplicate rows
     stay, and the data keeps two shapes.
  3. **Let a choice add a claim outright.** The strongest wording, but it does
     change the central safety rule. Large.

  **Recommended: 1, after `28p`'s free groups.**

  ---

  **History, as filed 2026-09-09.** Its options and counts are superseded.

  🛑 **This is the honest gap in `490/050`, found while decomposing it, and it
  is not a detail.** The owner ruled on 2026-09-09 that a protein is a
  **choice on one dish**. ADR 0048 §3 says how a choice composes with its
  dish, in two rules chosen to be fail-safe:

  > *"**Allergens union.** Present on any part ⇒ present on the whole.
  > **Dietary claims intersect.** The whole is vegan only if every part is."*

  The union half works perfectly here: Halloumi carries `contains-dairy`, so a
  merged Kebab warns the moment halloumi is picked. **The intersect half runs
  the wrong way.** Today `Falafel Kebab` carries `v`. After the merge the base
  `Kebab` carries no `v` — because chicken is one of its options — and the
  intersect rule can only ever *remove* a claim, never restore one. So
  **choosing Falafel can never make the dish vegetarian again.**

  🔎 **Measured at `e50c0ee`, not reasoned about.** Across the 133 split-row
  groups, **36 groups have siblings whose dietary claims diverge**, costing
  **43 distinct (group, claim) pairs** and taking a claim off **58 rows that
  carry one today** — `v` overwhelmingly, plus `gf`, `df`, `vg`. Every
  Abrakebabra kebab family, both Baylands groups, the Takeaway at Churton
  chow-mein/chop-suey/fried-rice families, kk-malaysian's curry and laksa.
  A vegetarian reader who filters today finds those 58 rows; after a merge
  built to the rule as written, they find none of them.

  🚩 **ADR 0092 already saw this coming and deliberately did not settle it.**
  Its rejected-alternatives section: Gong Cha's `Regular`/`Large` *"carry no
  ingredient and can never make a drink unsafe, yet they degrade every
  claim … it needs a notion of a group that selects a variant rather than
  adds to the plate, that is a schema question, and inventing one here to
  make a sentence shorter would be the wrong order."* That is this item. What
  is new is the measurement: it is not only noisy prose, it is 58 real
  dietary claims.

  📋 **Options, with costs — offered, not recommended into place.**

  1. **A `selects` option REPLACES the varying dimension rather than adding to
     it.** The base dish carries the tags true of every variant; each option
     carries its own full claim set for the dimension it names; composed tags
     are `base ∪ option` for allergens and **the option's own** claims for the
     dimension. `Kebab` + `Falafel` ⇒ `v`. `Kebab` + `Chicken` ⇒ no `v`.
     - ✅ It is the only option that keeps all 58 claims and matches what a
       reader means by "the vegetarian one".
     - ❌ It amends ADR 0048 §3, the repo's central food-safety rule, and
       introduces the first composition direction that can *strengthen* a
       claim. Every consumer of `composeTags` has to be re-verified, and
       `addon_check.mjs`'s warning-line assertions rewritten.
     - ❌ It puts a new state on the home and menu lists: a dish that *can be*
       vegetarian is neither `v` nor not-`v`. ~~`dietary.js`'s filter has no
       word for that today, and inventing one is its own design job.~~
     - Cost: `[L]`, its own ADR, and it touches the allergen path.

  2. **Keep the intersect rule and accept the loss.** Merge as ruled; the 58
     claims go.
     - ✅ No rule changes; smallest engineering job.
     - ❌ A vegetarian reader loses 58 findable dishes. `CLAUDE.md` calls
       accessibility and allergen handling non-negotiable, and this is the
       adjacent surface. **Not recommended, stated for completeness.**

  3. **Merge only where the claims agree.** Take the **97** groups whose
     siblings carry the same dietary claims; leave the 36 divergent ones as
     separate dishes with a note. (97 is the *eligible* set, not a batch: 63 of
     them are `28o`'s mechanical merges and the other 34 still differ in `desc`
     or `prices` and go through `28p`'s rubric. 133 = 97 + 36 = 63 + 70, two
     different cuts of the same corpus.)
     - ✅ Nothing is lost, nothing is invented, and it is deliverable now.
     - ✅ It keeps the corpus honest while option 1 is decided on its own
       evidence rather than under migration pressure.
     - ❌ The corpus stays modelled two ways, which is what Theme 14's ruling
       of 2026-08-17 forbade — *"the reader should not be able to tell which
       of the six they are doing"*. That objection is about the **picker's
       controls**, and under (3) both shapes still render as ordinary dish
       rows, so a reader sees no seam; said plainly because it is arguable
       either way and the owner should weigh it himself.
     - ❌ 36 groups stay owed, and an owed exception is how a two-shape corpus
       becomes permanent.

  **Recommendation then: (3) now, (1) as its own ADR next**, and the reasoning
  is sequencing rather than preference. (1) is very likely the right end
  state — it is what the ruling *means* — but it changes a safety rule, and
  changing a safety rule inside a 248-id data migration means a failure in
  either half looks like a failure in the other. (3) delivers 97 of 133 groups
  with no rule change and leaves the safety question its own evidence, its own
  ADR and its own check.

  🚩 **Do not read this item as an argument against the ruling.** The ruling
  is about what a reader thinks they hearted and it stands. This is about the
  one mechanism that cannot express it yet.

  **Depends on:** `28h` (for the enumerator to name the 36 divergent groups).
  ~~**Blocks:** `28k` (the schema), `28o` and `28p` (the two merge items).~~
  ---

  ✅ **OWNER RULED 2026-09-09 (session faves-3b) — OPTION 3: SPLIT IT. MERGE
  THE GROUPS WHOSE CLAIMS ALREADY AGREE, AND SETTLE THE RULE SEPARATELY.**
  Put to him with the verified case (`Falafel kebab` carries `v`,
  `Chicken kebab` does not, in `wellington-kebab-grill.json` and
  `abrakebabra.json`; ADR 0048 §3 quoted verbatim). He took the sequencing
  option, which is this item's own recommendation.
  📋 **What that licenses now:** merge only the groups where **every** variant
  already agrees on its dietary claims — no claim is lost and ADR 0048 §3 is
  untouched. The 36 protein groups carrying 58 claims are **held**, not
  abandoned.
  🛑 **What it does NOT license:** amending ADR 0048 §3. That stays a separate
  question with its own record, deliberately **outside** the migration —
  because a food-safety rule changing inside a 248-id data migration makes
  each half's failures look like the other's.
  **Still his:** the question in the block at the top.
