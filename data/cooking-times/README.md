# `data/cooking-times/` — what happens to a cooking time when a recipe is scaled

Nothing here is served, precached, or read by anything under `site/`. It is the
**record** half of the two stores (ADR 0047): sourced research for roadmap item
`250/100` (17i, *cooking times follow the scale, where it is safe*), written so a
future build can be argued from evidence instead of from a session's memory.

**It is research, not a rule.** Nothing in `scaling-rules.json` has been ruled by
the owner or built. The item says the build waits for his go, and a new ADR
(superseding the times paragraph of ADR 0076, never editing it) would carry any
rule that is built.

## What it is and is not

- **Curated by hand.** Every entry was written from a page that was actually
  fetched and read on the date shown. The facts are paraphrased; no source's text
  is copied (a few short phrases are quoted where the exact words matter).
- **Not generated, not a dataset the app reads.** No tool checks this store yet;
  a JSON parse proves only that the file is well formed. Every case lists at least
  one source and every source id it cites exists in `sources`; a one-off script
  confirmed that on 2026-12-06, and nothing re-runs it.
- **Not medical or legal advice, and not a recipe.** It records what published
  sources say; the app would still need to decide what it shows.
- **Never a formula the sources did not give.** Where no fetched source states
  one, `timeRule.formula` says `"no formula"` and only the direction is recorded.

## Schema

`scaling-rules.json` holds a `sources` object (id to citation) and a `cases` array.

| Field | Means |
|---|---|
| `id`, `case` | a stable slug and the case in words |
| `appliesWhen` | when a recipe falls in this case |
| `timeRule.direction` | what happens to the time: unchanged, longer, shorter, and so on |
| `timeRule.formula` | a formula **only** where a fetched source states one, else `"no formula"` |
| `timeRule.text` | what the sources say, paraphrased |
| `doneness` | the test that governs (skewer, core temperature, shells open) |
| `safetyFloor` | the minimum a time may not go below, with the official figures |
| `scaleVerdict` | what this suggests a build could show (not a ruling) |
| `confidence` | `high`, `medium` or `low`: how directly the sources state the rule |
| `sources` | `[{ "id", "supports" }]` joining to the top-level `sources` |
| `notes` | where sources disagree, and what is not covered |

**Why `sources` is by id:** the brief asked for the citation inline on each case.
Twenty-two citations repeated across eighteen cases would have meant the same
URL and route note over and over, each a place to drift. Each case still
carries its own `supports` line, and the join is a one-line lookup. Each source
carries `url`, `title`, `publisher`, `kind`, `accessed` and `route` (how it was
read, because several official sites refuse automated fetches).

**Provenance rule.** Only pages actually fetched are cited. Two NZ Food Safety
(MPI) pages were read through the Internet Archive's copy of the same URL,
because the live site sits behind a bot wall; that is stated in each source's
`route`. Pages seen only as search-result snippets were not cited. `accessed` is
2026-12-06, the day they were read; the brief named the run date, 2026-12-05.

## The cases (18)

ATK is America's Test Kitchen, OSU Oklahoma State University, UMaine University of
Maine, FSA the Food Standards Agency, C degrees Celsius, F degrees Fahrenheit.

| Case | Time rule | Governing test | Safety floor | Authority behind it |
|---|---|---|---|---|
| more of the same item | unchanged per batch | recipe cue per unit | per unit | ATK |
| bigger tin, same depth | about the same; check early | skewer, edges | cooked through | ATK, King Arthur |
| same tin, deeper | longer; no formula | skewer in centre | fill at most 2/3 | King Arthur, ATK |
| halving a bake | first check near half; 5 to 50% less | skewer, colour | never a finish time | King Arthur, ATK |
| oven crowding | may run longer; no formula | cue per tray, rotate | check thickest piece | ATK, UK FSA |
| stovetop heating | cue governs | recipe cue | danger-zone care | ATK, UK FSA |
| stovetop reducing | longer in same pan, shorter in wider | "thickened" | none | ATK, Exploratorium |
| stir-fry and pan-fry | batches, not longer | cue | per food | ATK |
| meat, poultry pieces | unchanged per piece | thermometer, thickest part | 75 C/30 s etc. | NZ MPI, FSANZ, UK FSA, USDA |
| roasts by weight | published per-lb, approximate | thermometer, rest 3 min | 63 C + rest, 74 C | USDA FSIS |
| seafood, shellfish | unchanged; cue governs | opaque, firm, shells open | 63 C (USDA) | USDA, UK FSA |
| egg-set dishes | longer for deeper; no formula | centre 71 C | 71 C; never shorter | USDA, NZ MPI |
| rice, pasta, beans | water not proportional | taste, tender | rice within 2 days | ATK, NZ MPI |
| deep-frying | unchanged per batch | thermometer | 74 C poultry, 63 C fish | USDA, OSU Extension |
| resting, standing | fixed, not scaled | recipe wording | 3-min meat rest | USDA |
| slow cooker | capacity-limited | tender + thermometer | fill 1/2 to 2/3 | UMaine Extension, USDA |
| pressure cooker | unchanged | recipe cue | liquid minimum | ATK, Texas A&M Extension |
| rising, chilling, marinating | yeast: smaller sooner | doubled, firm | cool within 2 h | King Arthur, USDA, NZ MPI |

## Where the sources contradict or refine the item's proposal

The item's table and floor were "a session's proposal for the build's research
pass to confirm". Confirmed, refined or contradicted, plainly:

1. **"Never show a shorter time for meat, poultry or eggs, at any scale."**
   *Upheld* for meat and poultry (cooked by thickness, not count; the thermometer
   governs) and for egg-set dishes (custards, quiche, pie, egg whisked over heat:
   USDA 160 F, 71.1 C). *Too broad for baked goods that merely contain eggs.* King
   Arthur says a reduced batch in a smaller vessel bakes 5 to 50 per cent faster
   and tells the baker to start checking near half the written time. So the sources
   support a shorter **first check** for cakes and bars with the doneness test as
   the safeguard, and do not support a shorter **finish time**. Wording the floor
   as "never a shorter finish time" fits every source.
2. **"Bigger tin, same depth: about the same."** The direction is supported
   (depth and surface area set the time, and a pan an inch larger bakes sooner).
   But no source says *exactly the same*: King Arthur's own range for reduced
   batches is 5 to 50 per cent less. Recorded as medium confidence.
3. **"Same tin, deeper: longer, not double; no honest formula."** Confirmed. King
   Arthur's worked example is 10 to 15 minutes longer for a pan one size down, and
   it also caps the fill at two-thirds, so a doubled batter in the same tin can
   simply **not fit**, which is a different answer from a longer time.
4. **"Stovetop volume: longer to heat and reduce."** *Refined.* The reducing
   direction holds for the same pan (same surface area, more liquid), but a wider
   pan evaporates faster, so the time can be the same or shorter. For *heating* a
   bigger pot to the boil no fetched source states a rate, so confidence is low and
   the cue governs.
5. **"A per-weight rate a recipe states could be applied."** *Narrowed.* FSIS
   publishes per-pound rates for roasts but calls them approximate, for meal
   planning only, and they differ by cut and size (15 to 35 minutes per pound in the
   lamb chart). A straight multiplier is not safe without the cut and a
   thermometer. No corpus recipe states a rate anyway.
6. **"The corpus is thin on doneness cues, so the pass may need to add sourced
   cues."** Confirmed, and measured on 2026-12-06: no recipe states a core
   temperature (a search of the method text for internal, thermometer, probe and
   core finds nothing). Sourced cues are in each case's `doneness` and
   `safetyFloor`.
7. **Not in the item, found in the sources:** the sources disagree on the exact
   figure (NZ and Australia 75 C for poultry and mince; UK 70 C for 2 minutes; US
   74 C for poultry); NZ allows chicken to stay a little pink near the bone while
   the UK and US wording does not; NZ says whole beef and lamb roasts and steaks
   need only surface cooking while the US gives 63 C and a rest; and an older FSIS
   page (Doneness Versus Safety) still says 160 F for pork where its current chart
   says 145 F and a rest. All are in the cases' `notes`.

## The corpus, mapped (20 recipes, `site/data/restaurants/cook-at-home.json`)

Read on 2026-12-06 at the commit this branch started from. A recipe may sit in
several cases. The ADR 0076 text says 24 recipes; the file holds 20 today.

- **More of the same item (6):** Perfectly Pretty Hotcakes; Chocolate Chewy
  Cookies; Gingerbread Cookies; Liège Waffles; Queen Cakes (patty tins, "makes
  21"); Chocolate Lava Cakes (8 ramekins).
- **A bake in one tin or dish (6):** B's Dope-As Brownie (the recipe already
  says "best cooked in a cast-iron dish, or doubled in a baking pan"); Orange
  Yoghurt Cake (20cm tin); Upside-Down Plum Cake (10-inch pan, skewer test);
  Sticky Date Pudding ("a tin", no size); Pumpkin Pie (shell, two stages); Turkish
  Flatbread (one tray). These are the bigger-tin, deeper, and halving cases.
- **Oven or tray crowding (5):** the two cookies recipes, Queen Cakes, the lava
  cakes (one tray of 8), and the flatbread.
- **Meat or poultry (3):** Lamb Shanks (2 hours at 180 C, braised); Slow-Cooked
  Chicken Noodle Soup (6 thighs); Easy Pad Thai ("meat", unspecified).
- **Seafood or shellfish (3):** Mussels ("until the shells open"); BBQ Prawns
  ("until golden brown"); Easy Pad Thai (prawns).
- **Egg-set (4):** Pumpkin Pie ("until the filling is firm"); Tiramisu (egg
  yolks whisked 10 minutes over simmering water); Chocolate Lava Cakes (centre
  deliberately runny); Easy Pad Thai (egg set in the wok).
- **Stovetop heating or reducing (7):** Lamb Shanks (bring to the boil);
  Mussels (a pot); Sticky Date Pudding (sauce boiled 5 minutes); Tiramisu
  (simmering pot); Creamy Mushrooms (cream "until thickened", no time stated);
  Caramel Banana (no time stated); Slow-Cooked Chicken Noodle Soup (noodles).
- **Slow cooker (1):** Slow-Cooked Chicken Noodle Soup. It states no time.
- **Rice, pasta, deep-fry, pressure cooker, roast by weight (0 of each):** the
  only grain-like items are the rice noodles in Pad Thai (soaked, not boiled) and
  the soup's noodles. These cases are researched for completeness, not because a
  recipe needs them today.
- **Waits with no heat (6):** Liège Waffles (1 hour rise, overnight rest);
  Turkish Flatbread (1 hour rise); Gingerbread Cookies (chill 30 and 5 to 10
  minutes); Tiramisu (chill at least 3 hours); Chocolate Lava Cakes (freeze 30
  minutes); BBQ Prawns (marinate at least an hour).

What the recipes already state: 17 of 20 have a duration in their method steps
(Slow-Cooked Chicken Noodle Soup, Creamy Mushrooms and Caramel Banana have none);
11 are oven recipes with a stated temperature; doneness cues in the method are
words only ("until golden", "until a skewer comes out clean", "until the shells
open", "until the filling is firm", "centre still jiggles a lot"); the one skewer
test is the plum cake; **none states a core temperature.**

🚩 **Not decided here, for the owner:** the lava cakes are written to leave a
runny centre, and the USDA floor for egg dishes is 71.1 C. That is a recipe
question, not a scaling one, and the item does not ask for it. It is recorded
because a build that adds a core-temperature cue would collide with it.

## What this means for the build

*A build would still need the owner's go and its own ADR; these are conclusions
from the sources, not decisions.*

**No case supports computing a new finish time.** Where the sources give a number
for a time, it is one of these three: the time is the **same** (per batch, per
piece, per pressure-cooker load), a **start-checking-at** hint (about half the
written time when halving; 10 to 15 minutes early in a larger pan or late in a
smaller one), or a fixed rest. The only quantified rule in the sources is a
**water** formula for absorption-method rice, which is an ingredient, not a time.

| What the build could do | Cases |
|---|---|
| Keep the written time and label it **per batch** or **per piece** | more of the same item; meat and seafood pieces; deep-frying; pressure cooker |
| Show the written time **plus** a *start checking at* hint and the doneness cue, labelled adjusted | bigger tin, same depth; halving a bake; same tin deeper |
| Show **as written, marked**, with a doneness cue, and never a computed time | stovetop heating and reducing; stir-fry; crowding; waits with no heat; rest |
| Show as written and add the **temperature**, never shorter | meat and poultry; egg-set dishes; seafood; whole roasts |
| Warn on **capacity** instead of changing the time | slow cooker (2/3 fill); a same-tin batter past 2/3 |

**Minimum internal temperatures the app would need to state** (NZ first, then the
others, because the authorities differ):

| Food | NZ Food Safety (MPI) | FSANZ | UK FSA | USDA FSIS |
|---|---|---|---|---|
| Poultry | 75 C/30 s, 70 C/3 min or 65 C/15 min, thickest part; right through | 75 C in the centre | 70 C/2 min (or 60/45 min, 65/10 min, 75/30 s, 80/6 s) | 165 F (73.9 C) |
| Mince, sausages, burgers | same three; right through | 75 C | cook through | 160 F (71.1 C) ground; 165 F ground poultry |
| Pork | right through | not stated for pork | right through | 145 F (62.8 C) + 3 min rest |
| Whole beef, lamb | surface cooking is enough (blade-tenderised: through) | 70 C general | may be pink inside | 145 F (62.8 C) + 3 min rest |
| Egg dishes | white firm, yolk begins to thicken (eggs) | not stated | not stated | 160 F (71.1 C) |
| Fish, shellfish | not stated in the pages read | not stated | cues: opaque, firm, shells open | 145 F (62.8 C) |
| Reheated leftovers | piping hot, over 75 C, once only | piping hot | steaming hot, once only | 165 F (73.9 C) |

Conclusions the owner may want in a build brief: (1) a build can state **one
simple figure**, 75 C for poultry, mince and sausages, with NZ's other two
combinations behind it; (2) it must **not show** any shorter time for the cases
in the fourth row above; (3) it should print a cue beside every scaled time
(ADR 0064's rule that an adjusted time never reads as the recipe's own words), and
a timer must start the **written** time unless the owner rules otherwise,
because the adjustments the sources support are "start checking" hints, which
are not a time to set a timer for.

## What could not be verified

- **NZ Food Safety live pages** refused automated fetches; both were read as
  Internet Archive copies of 2025. If the live text differs, the live text wins.
- **FSIS lamb table:** the PDF text came out with row labels apart from values, so
  the four per-pound roasting rates are recorded as a set, not paired to cuts.
  Beef, pork and poultry roasting tables were not fetched.
- **FSIS deep-frying page:** its collapsible sections did not render; only its
  two tables were read, so nothing here relies on its crowding advice.
- **FSANZ** was read through the fetch tool's summary of the page.
- **No official source was found** on how loading a bigger pot of mussels, a
  slow cooker or a pan of liquid changes the *time*; those cases carry the cue,
  and say so.
- **Pages seen only as search snippets were not used**, including several that
  would have given tidy multipliers (a quarter more or less for pan depth, a
  50 per cent rule for doubled reductions). Their absence is deliberate.
