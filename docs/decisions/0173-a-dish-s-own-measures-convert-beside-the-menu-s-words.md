# 0173 — A dish's own measures convert beside the menu's words

**Status:** accepted — extends
[0172](0172-method-step-measures-convert-for-a-us-reader.md) and
[0170](0170-recipe-quantities-are-a-third-usage-and-only-the-us-converts.md)
to the one place they left alone (a restaurant dish's name and description) and
reverses their direction: here a NZ reader converts too. Applies
[0029](0029-unit-display-preference.md)'s rule (convert at render, never in
storage); supersedes nothing
**Date:** 2026-12-06
**Follows:**
[0087](0087-units-resolve-as-region-x-usage-not-one-word.md) (who converts) ·
[0047](0047-the-app-ships-only-what-it-renders.md) (what a field may ship) ·
**Roadmap:** `260/060` (18f)

## Context

A restaurant dish describes itself in measures: a Turkish pizza *"12 inch $18.00;
16 inch $27.00"*, a café's `8oz` cup, a *"330ml"* can, *"150g brisket patty"*. The
owner asked on 2026-12-03 that these convert to the reader's units *"so that people
understand what … they will receive with the dish"*, with one exception: *"a
McDonald's Quarter Pounder burger should not become a 150gm burger because Quarter
Pounder is the name it's known by."* On 2026-12-05 he answered the two forks the item
held, from options offered: the converted figure goes **beside** the menu's own words
(`12 inch (30 cm)`), because the order is placed in the venue's words; and **café cup
sizes convert too, beside** (`8oz (240 ml)`). A name is never converted.

The corpus today, measured by running the converter over every dish name and
description of the 65 restaurant menus (5,925 texts): **16 figures for a NZ
reader in 10 texts, 191 for a US reader in 183 texts.** The NZ ones are the
whole of the imperial measures on a NZ menu. The list is in
`tests/fixtures/menu-units-changes.json` and is asserted exactly.

## Decision

**1 · Beside, never instead.** `menu-units.js` *inserts* ` (figure)` straight after
the measure; no character of the menu's own text is removed or changed.
`tests/menu-units.test.js` proves, for every dish of every restaurant and for both
a NZ and a US reader, that deleting the listed insertions from the rendered text
gives the raw text back **exactly**. A figure inside a bracket the menu already
opened takes a square bracket (`Pint (473ml [16 fl oz])`), so no bracket nests its
own kind. A figure the menu already gave beside (`8oz (240ml)`), a count (`2 x
400g`), and either end of a range or a slash pair (`10g–14g`, `285ml/425ml`) are
left alone — half-converting a pair reads worse than neither.

**2 · Only what is not the reader's own, gated by `cooking`.** The gate is the
reader's `cooking` usage (0087), the one that governs ingredient lines: a `metric`
reader gets the imperial measures converted (`12 inch`, `8oz`, a quart, a pound),
an `imperial` (US) reader gets the metric ones (`330ml`, `150g`, `1.5L`, `30 cm`),
and a measure already in the reader's units is untouched. Lengths follow
`cooking`, not `distance`: a pizza's diameter is a food size, not a road. So **a
GB reader** (`cooking: metric`, 0170 §3) **sees `12 inch (30 cm)` and nothing on a
metric menu**. Within one dimension, by formula, nothing looked up (owner,
2026-12-03): length to length, weight to weight, volume to volume. US definitions
throughout (the owner's own example is 8 oz = 240 ml).

**3 · The exception is data, per dish: `measure`.** One optional field on a
restaurant dish, closed to two words (`tools/validate.py` `DISH_MEASURES`; refused on
a recipe, where nothing reads it):

| `measure` | means | effect |
| --- | --- | --- |
| `"name"` | the measure IS the dish's name (*Quarter Pounder*) | the dish's **name** is never converted; its description still is |
| `"fluid"` | a bare `oz` in this dish is a fluid ounce (a cup) | `8oz` reads ml, where an unmarked `8oz` is the weight ounce and reads grams |

There is no list of brand names in code (the tagger's lesson: a word list goes wrong
silently). **ADR 0047's test, named:** the screen that renders `measure` is the menu
screen — `menu.js` reads it, through `menu-units.js`, to decide what to draw — so the
field earns its place in the precached payload. It is the only new byte; the six
marked dishes add six short lines. Whether a marker still does anything is judged by
`tests/menu-units.test.js` running the real converter (every marked name must be
converted without its marker), not by a second copy of the rules in Python.

**4 · What the corpus holds, classified (the sweep).** Every dish name and
description, both readers, printed by the test; the classes are the item's three.

| class | NZ reader | US reader | examples |
| --- | --- | --- | --- |
| **1 · a name** (never converted; marked `measure: "name"`) | 2 dishes | — (pounds are theirs) | McDonald's *Quarter Pounder*, *Double Quarter Pounder* |
| **2 · a trade size** (converts, beside; marked `"fluid"` where `oz` is a cup) | 4 dishes, 4 figures | 123 names, 124 figures | Huskee Keep Cup `6oz`/`8oz`/`12oz` → `(180 ml)`/`(240 ml)`/`(350 ml)`; GroundUp *Takeaway — 6oz* → `(180 ml)`; US: *Coke 330ml* → `(11 fl oz)`, *Mini Pump 400mL* → `(13½ fl oz)`, *The Ironside (200g)* → `(200g [7 oz])` |
| **3 · a plain description** (converts, beside) | 6 dishes, 12 figures | 60 descriptions, 67 figures | Abrakebabra's six Turkish pizzas, `12 inch (30 cm)` and `16 inch (41 cm)`; US: *150g brisket patty* → `150g (5¼ oz)`, *1kg of pork ribs* → `1kg (2.2 lb)`, *Half a kilo* → `(1.1 lb)`, *a 250ml drink* → `(8½ fl oz)` |

(Counts are dish texts, then figures; the exact list of figures is the fixture.)
Class 1 is **a person's mark, not a judgement of the code's**: a name is a class 1
only if a person marked it, and `tests/menu-units.test.js` pins the marked set to
the two burgers so a third mark is a reviewed change. The `fluid` marks (four) are
the corpus's every cup.

**5 · What is deliberately not converted, and why.**

- **`pint`.** A NZ pub pint is 570 ml (`the-victoria-tavern`'s own add-on option),
  a tub of ice cream's 473; a conversion that can be 20% out is worse than none.
  The corpus's *Pint (473ml)* is already beside.
- **`cup`, tablespoon, teaspoon.** On a menu `cup` is a vessel (*Takeaway Cup*,
  *soft serve in a cup*), never a measure; a spoon is a recipe's.
- **`m` and `metre`.** One corpus text (*a metre box*, Pizza Hut) is a box's
  length and left as written; `5m` can be minutes elsewhere. `foot`, `gallon`
  likewise.
- **A figure with no honest spelling** (5 g would be ¼ oz, 42% out) is left as
  written.
- **A range, a count, a slash pair** (§1).
- **Section headings, section notes and add-on option labels** (`Beer (330ml)`,
  `500ml`/`1L` choices, `per 100 g`). The ask is a dish's name and description. An
  add-on option is an order choice recorded on the order line in the venue's words
  (0126), and a heading is not a dish. Left as written; filed as a follow-up if
  the owner wants them.
- **Volume ↔ weight** and any density (owner, 2026-12-03). A cup of oz is never
  grams.

**6 · Rounding, stated.**

| to | rule | examples |
| --- | --- | --- |
| metric | two significant figures; `L` and `kg` from 1000 | 8 oz = 240 ml, 12 inch = 30 cm, 16 inch = 41 cm, 1 qt = 950 ml, a pound = 450 g, `Quarter Pounder` would be 110 g (113.4) |
| US length | step-units.js's `spellInches`, the ruler grid (0172 §4) | 30 cm = 12 inches, 2 cm = 13/16 inch |
| US weight | below 16 oz, cooking-units.js's own `spell` (so a menu and an ingredient line print the same ounce); from 16 oz, tenths of a pound | 150 g = 5¼ oz, 350 g = 12½ oz, 1 kg = 2.2 lb |
| US volume | **fluid ounces**, not cups (a US label says `11 fl oz`, and a menu is not a recipe): to ¼ under 4, to ½ under 16, whole above, gallons from 128 | 330 ml = 11, 250 ml = 8½, 75 ml = 2½, 1.5 L = 51 fl oz |

Two significant figures is coarser than a butcher (`230 g` for 8 oz, which is 227)
and finer than a menu's own habit; it is one rule a reader can predict, with
worst-case error about 5%.

**7 · Each surface, stated.** The rewrite is a render-time wrapper and never feeds
back into data.

| surface | text it uses | why |
| --- | --- | --- |
| the menu's dish **name** and **description** (`menu.js` `renderDish`) | converted, beside | the ask |
| the "If it's your first time, try…" chips (`menu.js`) | converted name | a chip must not label itself differently from the row it lands on |
| a **recipe** (Cook at Home) name and description | raw | a recipe converts in its own page (0170, 0172) |
| the heart, rating, note, Add button, share text, saved/shared **order line**, cart | **raw** | the order is placed in the venue's words; identity is the id and the raw name |
| search index, `data-name`/`data-desc`, allergen tagger, `tagNotes`, summaries | **raw** | a figure inserted into what they read could create or hide a match; `tests/menu-units.test.js` reads every other module and fails if one imports `menu-units.js` |
| accessible names (aria-labels, tooltips) | **raw** | they name the order action; `tools/measure_check.mjs` asserts none carries a figure |

A change of units re-draws the menu with no reload (it already did, `reapply`).

**8 · Reuse, not a second parser.** `step-units.js` now exports its number grammar
(`NUM`, `NOT_TAIL`) and `spellInches`; `menu-units.js` builds its own span regex
from them (the unit list and word-numbers differ), and `cooking-units.js`'s
`spell` and `measure` are called as they are. Nothing in steps changed:
`tests/step-units.test.js` passes untouched. Word-numbers (`a`, `an`, `one`…
`four`, `half a`, `a quarter`) attach only to a unit spelled out in full, so `a
quart`, `half a kilo` and `a pound` convert and `a g`, `a l` never do.

## Rejected

- **Instead of the menu's words.** Rejected by the owner (2026-12-05): a reader
  who orders "the 30 cm" is not understood.
- **A list of brand names in code** (`QUARTER_POUNDER`). Rejected in the item
  itself: it goes wrong silently. The marker is per dish, recorded where a person
  read the dish.
- **A boolean `measureIsName` plus a second boolean for fluid ounces.** Two fields
  for two cases that cannot both apply to one dish (a name is not converted at
  all). One closed field.
- **Reading `oz` from the surrounding nouns** (`cup`, `glass`, `steak`). That is a
  word list under another name. `oz` is the weight ounce unless the dish says
  fluid, and the exact-list test makes a wrong default visible the first time a
  menu uses it.
- **Cups for a US reader's drink volumes.** `330ml` as `1⅜ cups` is a recipe's
  word; the figure printed on a US can is `11 fl oz`.
- **Converting `pint`** (above).

## Consequences

- ⚠️ **A new venue that writes a measure makes `tests/menu-units.test.js` fail
  until a person reads the new line** in `tests/fixtures/menu-units-changes.json`
  (`MENU_UNITS_UPDATE=1 node --test tests/menu-units.test.js` rewrites it; read
  the diff). That is the point: the 183 US texts include 8oz-style defaults nobody
  has checked beyond the corpus's own.
- ⚠️ **An unmarked `8oz` on a new café's cup reads grams** (`8oz (230 g)`) to a NZ
  reader until the dish is marked `"fluid"`. It is a default chosen for steaks,
  and it is visible: the fixture diff shows `g` against a cup.
- ⚠️ **A US reader now sees a figure beside most drinks.** 183 texts across the
  corpus gain a bracket, mostly `330ml (11 fl oz)`. It is honest and it is noise a
  reader who does not mind metric will not want; there is no per-measure switch,
  and the owner may want one (beside-only-for-sizes is the obvious cut).
- ⚠️ **`1 L` is `34 fl oz` and a US quart is 32:** the nearest honest figure, not
  the nearest familiar one.
- **Not built, filed:** section headings and add-on option labels (§5); the
  cook-mode timer notification; a metre.
- What a green test cannot show: **that `(110 g)` reads well beside "a quarter
  pound" to a NZ reader** (it is the honest figure, 113.4 g, to two figures), or
  that no real menu writes `oz` for a weight where a cup sits beside it; the
  corpus has none.
- Gates: `tests/menu-units.test.js` (the exact lists, the beside-proof, the marker
  proof, the surface proof), `tools/validate.py` and `tools/test_validate.py` (the
  `measure` vocabulary), `tools/measure_check.mjs` (the real screen, both readers,
  and a live switch).
