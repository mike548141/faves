# 0172 — Measures in method steps convert within one dimension, for a US reader

**Status:** accepted — extends
[0170](0170-recipe-quantities-are-a-third-usage-and-only-the-us-converts.md)
(its "method text is not converted" consequence, now built) and applies
[0029](0029-unit-display-preference.md)'s rule (convert at render, never in
storage) to the one place 0170 left alone; supersedes nothing
**Date:** 2026-12-06
**Follows:**
[0087](0087-units-resolve-as-region-x-usage-not-one-word.md) (who converts) ·
[0076](0076-a-quantity-is-scaled-only-if-it-can-be-written-back-unchanged.md)
(scale first, convert after) · **Roadmap:** `260/050` part (a) (18e)

## Context

18b converted the ingredient lines and 18c the oven temperatures inside steps.
What was left sat in the prose: of the corpus's 100 steps, six name a measure.
A US reader saw `2⅜ cups` on the ingredient line and `1 cup of flour` in the step
that uses it, a `20cm cake tin` they cannot buy, and `4–5mm` on a ruler they do
not own. The owner asked on 2026-12-03 for *"the cake tin size in inches vs cm"*
and ruled, the same day, how far a conversion may go: *"I only expect you to be
able to convert units/measures where they are relevant to one and another and can
be calculated (e.g. with a formula) but [not] something that you have to
record/lookup data to convert … a cup is a measure of volume, not weight without
knowing its contents."* The corpus today, measured: of 100 steps, 5 measures in 5
steps are rewritten for a US reader, and one more (`1 cup of flour`) is a
measure that reads the same in both systems.

## Decision

**1 · One function, one rule, every surface.** `step-units.js` exports
`convertStep(text, units)`: the measures in a step, then its oven temperature
(`units.js`, 0029). The recipe page's method, cook mode's step text, what cook
mode speaks, and the collection list's expanded preview all call it and nothing
else, so they cannot disagree about a step (a test reads the sources to prove it).
It converts for exactly the readers 0170 converts ingredient lines for: whoever's
`cooking` usage is `imperial`. GB, NZ, every other region and "no signal" get the
very string they were given back.

**2 · Within one dimension, by formula, nothing looked up.**

| dimension | from | to | how |
| --- | --- | --- | --- |
| length | mm, cm | inches | ÷ 25.4, ÷ 2.54 (exact) |
| volume | ml, l, cup, tbsp, tsp | cups, tbsp, tsp, qt | `cooking-units.js`'s own `spell`, so a step and its ingredient line agree to the character |
| weight | g, kg | oz, lb | the same `spell` |

Never volume ↔ weight, never a density, never a per-ingredient figure.

**3 · A tin is a whole-inch tin.** A length is a *tin* when a tin word follows it
within two words (`20cm cake tin`, `23 cm springform tin`) or it is the bracket
straight after one (`square serving dish (about 20 x 20cm)`); the words are tin,
pan, saucepan, dish, tray, mould, springform, bundt, skillet, casserole. A tin of
3 inches or more is written to the **nearest whole inch** if that is within 6% of
the truth, because that is how a US tin is sold:

| cm | 15 | 18 | 20 | 22 | 23 | 24 | 25 | 26 | 28 | 30 | 33 x 23 | 30 x 20 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| inches | 6 | 7 | 8 | 9 | 9 | 9 | 10 | 10 | 11 | 12 | 13 x 9 | 12 x 8 |

(15 cm is 5.91 in, 22 cm 8.66, 24 cm 9.45, 26 cm 10.24, 30 cm 11.81.) A tin
outside the 6% band (19 cm is 7.48 in, and 7 would be 6.4% small) falls to the
generic ruler below, so it is written `7½-inch` and not forced onto a size no one
sells. It is **not** a lookup of "standard US pans": a table of that kind is a
claim nothing checks, where a rule with a stated error is one the page can
afford. The `-inch` form is used when the tin word directly follows (`an 8-inch
cake tin`); a pair is `8 x 8 inches`; a range is `8–9-inch`.

**4 · Any other length is a ruler reading.** The grid coarsens with the size so a
figure is never far from the truth: **sixteenths** under 1 inch, **eighths** to
3, **quarters** to 6, **halves** to 12, **whole inches** beyond. `4–5mm` is 0.157
to 0.197 in, which is `3/16` at both ends, so it is written once, `3/16 inch`; a
range whose ends differ stays a range (`5–10mm` is `3/16–⅜ inch`). `3/16` is
spelled with a plain slash because no single glyph for it exists, and
`quantity.js` writes only the glyphs a recipe prints. Under 1/8 inch (about 3 mm)
a sixteenth would be 59% out at 1 mm, so such a figure is **left as written**.

**5 · Volume and weight are 0170's, unchanged.** `1 cup of flour` reads `1 cup`
(an NZ cup is 1.057 US cups, which a cup can only write as 1), `250g` reads
`9 oz`, `2L` reads `2 qt`. A bracket of the same kind after the figure is dropped
(`1½ cups (375ml)` reads `1⅝ cups`) and one of another kind is converted
(`3 tbsp (45g)` reads `3 tbsp (1½ oz)`), as on the ingredient line. A count
before an amount (`2 x 400g`) is not a measure: only the amount converts. A
range is converted at both ends and kept as a range if both land in one vessel
(`1.5–2L` reads `1½–2 qt`); one that spans two (`50–100ml` is tablespoons and a
cup) or needs pounds and ounces is left as written. What cannot be spelled within
0170's 8% (5 g of salt) is left as written, not rounded.

**6 · Only the measure moves.** A regex finds one shape: a number, an optional
range or `x` pair, a measure word that **ends** there. It will not start inside a
number or after `$ £ . , /` or a word character (`1.5`, `3/4`, `$2 coin` are
never read from their tails), and `g`/`l`/`m` do not begin `garlic`, `lemon`,
`minutes`. Every character outside a match is copied by slice. The one word
outside a match that can change is the article that depends on it (`a 20cm tin`
reads `an 8-inch tin`, `an 8cm` reads `a 3¼ inches`), which travels as part of the
rewritten span. `tests/step-units.test.js` proves, over every step of every recipe
in `site/data/restaurants/`, that a metric reader gets each step back
byte-identical, and that for a US reader putting each listed span back leaves the
original exactly; it prints the list, so a recipe that adds a measure makes the
test ask a person to read it.

**7 · Nothing is scaled.** A step's figure is converted as written at every
scale. Scaling a step quantity is 17c (`250/030`) and scaling a tin is `250/090`;
when either lands it must scale first and convert after, in 0170 §4's order.
This is the one place a US reader at 2× can see a step that does not follow the
page: `1 cup of flour` with a doubled ingredient line. That is 17c's open gap,
not a regression of this change, and a conversion that kept the figure's meaning
adds no error to it.

## Rejected

- **A table of standard US pans.** A 12 x 8 inch tray is not a pan anyone sells,
  and `9 x 13` is a 23 x 33 cm tin. But a lookup is data a page cannot check, the
  owner's ruling is *by formula*, and a stated rounding rule does not pretend to
  know what a cook owns. Revisit only if the owner wants the standard sizes named.
- **Converting every length to the nearest quarter inch.** A tin measured in
  quarters says `7¾-inch`, which no tin is.
- **Appending the US figure in brackets** (`20cm (8 in)`). 0029 chose one number
  at the bench over two, and 0170 drops a same-kind bracket for the same reason.
- **Converting "inches" and "oz" the other way for a metric reader.** One recipe
  already says `10-inch cake pan`. That is the author's word and a metric reader
  sees it as written; a reverse conversion is its own item.
- **Treating a tin word before the figure as the only cue.** `serving dish
  (about 20 x 20cm)` puts the noun first, and the corpus has one.

## Consequences

- ⚠️ **A tin on the page is now an 8-inch tin for a US reader who has not scaled
  anything**, and the recipe's batter volume is written for a 20 cm tin. 8 inches
  is 1.6% smaller, nothing a bake can feel.
- ⚠️ **`an 8 inches square` reads poorly where a length is followed by a plain
  noun that is not a tin word** (`a 20cm cake`): the `-inch` form is only used
  after a tin word. Left, not guessed: no step in the corpus does it.
- **The cook-mode timer notification still shows the raw step** (units and
  temperatures both), as it did before. It is a notification body outside the two
  surfaces the item names; filed as a gap, not widened here.
- **A metric bracket after a figure the author wrote in US units** (`10 inch
  (25cm)`) is converted on its own and reads `10 inch (10 inches)`. Not in the
  corpus; the fix is to drop it as 0170 does and wants a tin-aware pass.
- What a green test cannot show: **that `3/16 inch` reads better to a US cook
  than `¼ inch`.** It is the honest ruler reading (4 mm is 0.157 in); `¼` is the
  figure a US recipe would print and is 59% thicker than 4 mm. The rule is
  one function, `spellInches`.
- Gates: `tests/step-units.test.js` (the corpus proof and its break-probes),
  `recipe_check` and `cook_check` (the tin on the real screens).
