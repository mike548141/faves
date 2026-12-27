- [ ] **17i — cooking times follow the scale, where it can be done safely**
      `[M][design][data][safety]` — owner-reopened 2026-12-03 (session
      `276ac42f`). Unclaimed. Something to work on later, in his words.

  **Re-checked 2026-12-27 (work run `6440e5aa`): part of this has shipped, and
  what is left is `[M]`, not `[L]`.** 17h
  ([`090`](090-17h-a-scaled-recipe-needs-a-different-tin.md), ADR 0175) already
  says things like "the same tin, deeper… expect it to take longer" where a recipe
  names a sized tin and is scaled. Everything else still shows the written time
  with no hint.

  **🎯 For the owner: Faves cannot honestly calculate a new cooking time. Is a
  plain hint beside the recipe's own time what you want?** He asked for times to
  adjust *"if we can and it's safe"* (below). No source found supports a new
  finish time, so the number part of "if we can" comes back as no.
  - **(a) A hint beside the time, only when scaled:** "15 minutes, per tray",
    "start checking early", "will take longer, go by the skewer". The timer still
    starts the written time. `[M]`: 20 recipes tagged by case, an ADR replacing
    0076's times paragraph, and a cold review (food safety).
  - **(b) Leave it as shipped.** Tins get a hint; the rest show the written time.
    No cost.
  - **Recommended: (a).** Doubling biscuits means two trays, not double the
    minutes, and nothing on the page says so.
  - Calculating a time anyway goes against every source read, so it is not
    offered.

  **No longer a question for him: which country's core temperatures.** No recipe
  states one, and the three with meat are a braise, a slow-cooker soup and a
  stir-fry using cooked meat. The first build shows no temperatures.

  ✅ **The research pass landed 2026-12-05** (work run `1523cc47`; claim
  released, the build still waits for the owner).
  `data/cooking-times/scaling-rules.json` holds 18 cases from 22 fetched
  sources (NZ MPI, FSANZ, UK FSA, USDA FSIS, extension services, America's
  Test Kitchen, King Arthur); `data/cooking-times/README.md` maps the 20
  recipes to cases. Nothing renders it.
  - 🔑 **No source supports computing a new finish time for any case.** The
    honest build shows the recipe's time with a direction (*check from
    about half*, *longer, no formula*) and the doneness cue, never a new
    number.
  - **The safety floor below is refined, not overturned:** "never shorter"
    holds for meat, poultry and egg-set dishes; a cake that merely contains
    egg may be *checked* sooner (King Arthur), so the rule is *never a
    shorter finish time*, with an earlier first check allowed.
  - **The authorities disagree on core temperatures** (poultry and mince
    75 °C in NZ and Australia, 74 °C US, 70 °C for 2 minutes UK; whole
    roasts), so a build that shows one must pick a source per reader's
    region. The first build shows none (see the re-check above).
  - 🔎 **None of the 20 recipes states a core temperature**; one states a
    skewer test. Flagged for the owner, outside scaling: the lava cakes are
    meant to leave a runny centre, under USDA's 71 °C floor for egg dishes.
    ✅ **Owner's pick 2026-12-05 ~20:45 UTC** (work run `1523cc47`'s close,
    an answer to offered options): *"Leave as is"*. No note on the recipe;
    the flag stays in the research store only. A scaling build must still
    never shorten their finish time.
  - review: not warranted for the store alone; no code reads it. The build
    that reads it carries the bar.

  💬 **2026-12-05, work run `1523cc47`, at its start:** asked *"Start its
  food-safety research pass this run, or leave it until you say?"*, the owner
  picked *"Research pass now"* (an answer to the options, not a ruling in his
  words). The build still waits for him.

  **The ask (owner, 2026-12-03, spelling corrected):** *"I think I selected an
  option you gave me, I don't think I made a ruling. Either way I am
  re-opening this as cooking times should adjust based on recipe serving
  size/mixture multiplier changes if we can and it's safe (food safety etc).
  Something to work on later, put it on the board."*

  🚩 **The record was wrong, and he is right about it.** His original ask
  (2026-08-09) was *"adjust ingredients and **where we can** the timing for
  each step"*. A session then wrote *"Don't auto-scale cooking times — and the
  owner already said so … Never a computed one"* into 17a
  ([`010`](010-17a-serves-and-scaling-it.md)), and
  [ADR 0076](../../decisions/0076-a-quantity-is-scaled-only-if-it-can-be-written-back-unchanged.md)
  carried it as *"Cooking times are never scaled."* "Where we can" became
  "never": a session's safety judgement recorded as his ruling. This session
  repeated it to him as *"you ruled"* on 2026-12-03, which is what he
  corrected. The safety reasoning in those records still stands as
  reasoning; the *rule* is now his open ask. Whoever builds this supersedes
  ADR 0076's times paragraph with a new ADR (never an edit to 0076).

  **What "if we can and it's safe" probably means — for the build's research
  pass to confirm, with a cited food-safety source for each rule:**

  | Case | Example in the corpus | Time at 2× |
  |---|---|---|
  | More of the same piece | `8 ramekins` → 16; patty tins | **Same per batch**; more batches if the oven or tray is full, so the *total* grows |
  | Bigger tin, same depth | `20cm cake tin` → ~28 cm ([`090`](090-17h-a-scaled-recipe-needs-a-different-tin.md)) | **About the same**, plus a doneness test |
  | Same tin, deeper | the same 20 cm tin at 2× | **Longer, not double** — no honest formula; a hint and the doneness test |
  | Stovetop volume | a sauce brought to a simmer, reduced | **Longer to heat and reduce**; the cue ("until thick") governs |
  | Meat and seafood | Lamb Shanks, Mussels, BBQ Prawns | Governed by each piece's **thickness**, so more pieces need about the same time (if the dish is not crowded); a per-weight rate a recipe *states* could be applied, but none in the corpus states one (2026-12-03) |

  **Safety floor, whatever the design:**
  - Never show a **shorter** time than the recipe's for meat, poultry or
    eggs, at any scale (½× included: a half-quantity in the same tin is
    shallower, but the piece of meat may not be smaller).
  - Every scaled time shows that it is **adjusted** (never passes as the
    recipe's own words, ADR 0064's rule for estimates) and keeps the
    recipe's **doneness test** beside it ("until a skewer comes out clean",
    a core temperature where one is stated). The corpus is thin here,
    measured 2026-12-03: one skewer test, a few "until golden", no core
    temperature, so the research pass may need to add sourced cues.
  - Where no safe rule applies, the time is shown as written and marked, the
    way an unscalable ingredient line is marked "as written" (ADR 0076).

  **Touches:** the method steps and cook mode's per-step timers (17b; a
  timer must start the adjusted time, not the written one), the stats
  panel's total time (ADR 0135), the shopping list (no), and the
  scale control (`080`). Depends on knowing the vessel (`090`) for the
  depth cases.
