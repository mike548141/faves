- [x] **18f — measures in a dish's name and description, except where the
      measure IS the name** `[M][design][data][safety]` — owner-raised
      2026-12-03 (session `276ac42f`). Unclaimed.

  ✅ **DONE 2026-12-05** (work run `1523cc47`),
  [ADR 0173](../../decisions/0173-a-dish-s-own-measures-convert-beside-the-menu-s-words.md);
  shell `2026-12-06.2`. Built to the owner's two picks below.
  - **Beside, never instead**, on the menu's drawn dish name and description
    (and the "try…" chips) only: `12 inch (30 cm)`, `Huskee Keep Cup 8oz
    (240 ml)` for an NZ reader; `Coke 330ml (11 fl oz)`, `1kg (2.2 lb) of
    pork ribs` for a US reader. The order line, share text, hearts, search,
    allergen tagger and summaries keep the venue's words; a test fails if
    any module but `menu.js` imports the converter.
  - **The exception is data:** a dish field `measure`: `"name"` (McDonald's
    Quarter Pounder and Double Quarter Pounder: never converted) or
    `"fluid"` (a bare `oz` is a fluid ounce: the four café cups). Validated,
    with 7 mutations.
  - **The sweep, 65 menus:** an NZ reader sees 16 figures in 10 texts; a US
    reader 191 in 183 texts, mostly drink sizes. The exact change list per
    reader is a test fixture, so a new venue's measure fails until a person
    reads it. Not converted, on purpose: a pint (an NZ pub pint is 570 ml),
    cups and spoons as vessels, counts like `2 x 400g`, ranges.
  - **Verified at the landing:** `node --test`, the CI Python gates,
    `boot_check`, `recipe_check` and the new `measure_check` (13/0) all
    clean on the rebased tree; the worker also ran `focus_check` 50/0 and
    `addon_check` 220/0, and three break-probes each failed as intended.
  - 🎯 **For the owner:** a US reader gets a bracket on 183 dishes. If that
    reads as noise, the obvious narrowing is to convert dish sizes only and
    leave drink sizes. Put to him at the run's close.
  - Left unbuilt, filed as [`080`](080-18f-follow-ups-headings-add-ons-per-100g.md).
  - review: not warranted — display-only, reversible on the next push; the
    per-reader change list is asserted exactly, and the raw-text surfaces are
    pinned by a test.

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

  ✅ **Owner's pick 2026-12-05 ~20:25 UTC** (work run `1523cc47`'s close,
  an answer to offered options), asked whether the US bracket on 123 dishes
  in 10 venues (96 of them ml on drinks, measured on main `69936966`) was
  wider than meant: *"Keep as built (Recommended)"*. Nothing changes.
