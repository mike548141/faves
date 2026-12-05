- [~] **18f — measures in a dish's name and description, except where the
      measure IS the name** `[M][design][data][safety]` — owner-raised
      2026-12-03 (session `276ac42f`). Unclaimed.

  (claimed 2026-12-05-1401, session 1523cc47, worktree faves-qr-1523-menu)

  💬 **2026-12-05, work run `1523cc47`, at its start — two of the forks
  below answered** (picks from the options offered, not rulings in his words):
  - *"18f (measures in restaurant dish names/descriptions): converted figure
    beside the menu's words, or instead of them?"* — he picked
    *"Beside (Recommended)"*: `12 inch (30 cm)`, the menu's words stay.
  - *"18f: café cup sizes like '8oz' flat white, which work as a size name.
    Convert them?"* — he picked *"Add ml beside"*: `8oz (240 ml)`. So kind 2
    converts too, beside, never instead. Kind 1 (a name, *Quarter Pounder*)
    is still never converted.

  **The ask (owner, 2026-12-03, spelling corrected):** *"…and the same for
  restaurant dishes if a dish uses a measure to describe itself e.g. 'Waffles
  and a quart of ice cream'. I expect this to be used more in recipes by users
  but I think it has value in both restaurant dishes and recipes so that people
  understand what they need to make the recipe or will receive with the dish.
  In the restaurant dishes there might be times that the user's preference
  should not convert a dish, for example a McDonald's Quarter Pounder burger
  should not become a 150gm burger because Quarter Pounder is the name it's
  known by."* The recipe half is
  [`050`](050-18e-every-measure-a-recipe-shows-not-only-the-ingredient-line.md).

  **Nothing on a menu converts today.** Units reach distance, oven
  temperatures and recipe quantities only. Examples in the corpus now
  (2026-12-03): Abrakebabra's Turkish pizzas *"12 inch $18.00; 16 inch
  $27.00"* (description), Gold Lining's and GroundUp's coffee cups `6oz`,
  `8oz`, `12oz` (dish names), McDonald's *Quarter Pounder* (name).

  🔑 **The design problem is the exception, and the examples show it is wider
  than brand names.** Three kinds, each wanting a different answer:
  1. **A name** — *Quarter Pounder*. Never converted; it is what you say at
     the counter.
  2. **A trade size that works as a name** — a NZ café's `8oz` flat white is a
     cup size people order by, not a volume anyone measures. Probably kept,
     perhaps with the converted figure beside it, never instead of it.
  3. **A plain description** — *"a quart of ice cream"*, *"12 inch"* pizza.
     Converts like a recipe line.

  So the converted figure goes **beside** the menu's own words (`12 inch
  (30 cm)`), never replacing them, unless a design pass shows otherwise: the
  order is placed in the venue's words, and a reader who orders "the 30 cm"
  is not understood. The exception is **data, recorded per dish** (a marker
  that the measure is a name), never a list of brand names in code — the
  tagger's lesson that a word list goes wrong silently applies.

  **Not a safety change in itself**, but the `[safety]` tag stays because a
  measure inside a dish's text is read by the allergen tagger and the search
  index: a rewrite must happen at render only and never feed back into what
  those read.

  **Owner forks, when built (not asked now):** beside or instead; whether
  trade sizes (kind 2) convert at all; who marks a measure as a name (the
  intake session, from the menu).
