# 0175 — A scaled recipe suggests a tin beside its own words

**Status:** accepted — applies
[0076](0076-a-quantity-is-scaled-only-if-it-can-be-written-back-unchanged.md)
(show the words as written when a figure cannot be stated honestly) and
[0172](0172-method-step-measures-convert-for-a-us-reader.md) (units are converted
after, in one function) to the vessels a method names; the field it adds is
justified by [0047](0047-the-app-ships-only-what-it-renders.md); supersedes nothing
**Date:** 2026-12-06
**Follows:**
[0162](0162-serve-n-people-and-makes-are-labelled-facts.md) (a yield is prose,
shown as written at any scale) ·
[0103](0103-a-branch-has-an-id-and-its-position-is-not-it.md) (a thing named by
its position breaks when something is inserted) · **Roadmap:** `250/090` (17h);
`data/cooking-times/` for the research it leans on and the cases it must not outrun

## Context

The 17a scaler scales ingredient lines. A step that says `Prepare a 20cm cake tin`
reads the same at 2×, so a reader doubling the cake pours twice the batter into the
same tin, and every time in the recipe, which is only right at the same *depth*,
goes wrong with it silently. The owner, 2026-12-03: *"scaling things like the
tin/bowl/whatever size when the recipe volumes change is a good catch to fix"*. The
item left the design to be settled when built. The corpus, grepped 2026-12-06: five
recipes name a sized tin or a count (`a 20cm cake tin or loaf tin`, `a 10-inch cake
pan`, `a square serving dish (about 20 x 20cm)`, `8 ovenproof ramekins`, `patty tins
(makes 21)`); the rest name a vessel by word only (`a large bowl`, `a wok`, `a tin`,
`an oven dish`), and one already says what to do (*"Best cooked in a cast-iron dish,
or doubled in a baking pan"*).

## Decision

**1 · A vessel is data, keyed by its own words.** A recipe that names a sized tin or
a count carries `vessels: [{ text, shape, size | count, noun, unit?, doneness? }]`:

| field | means |
| --- | --- |
| `text` | the exact words in the method that name it; it must appear in the method **exactly once** |
| `shape` | `round` · `square` · `rect` · `count` |
| `size` | the figures `text` states: one number for round and square, two for rect |
| `unit` | `cm` (default) or `in`, whichever the recipe is written in |
| `count` | for `count` only: how many the recipe uses (8 ramekins) |
| `noun` | the word the suggestion uses (`tin`, `pan`, `dish`, `ramekins`, `patty tins`) |
| `doneness` | optional: the recipe's own words for its test, verbatim from a step, holding no figure |

There is **no step number.** A position breaks when a step is inserted (0103 found
this for branches, where nothing renders the id and a wrong one has no visible
symptom), and cook mode drops blank steps, so an index would mean different steps
on the two screens. The words are the key: a step is matched by what it says, the
same way a tick is keyed on its stored text. `validate.py` checks every claim against
the words it came from (the text is found once, every figure in `size`/`count` is a
figure the text writes, `doneness` is verbatim and has no digit), with mutation cases
in `test_validate.py`. A word-only vessel gets no record, which is the whole of how
"a bowl's size rarely matters, and a guessed one is noise" is honoured.

**2 · The arithmetic: area, at the same depth.** At scale `f` the batter has `f`
times the volume, so at the same depth the tin has `f` times the area. A round tin's
diameter grows by `√f` (20 cm at 2× needs 28.28 cm), a square's side likewise, a
rectangle's area by `f`. The needed size is matched to a size people own, and offered
only if that size's **area is within 10%** of the need (and is not the recipe's own
size). Owned sizes:

| shape | cm | inches |
| --- | --- | --- |
| round | 15, 18, 20, 23, 25, 26, 28, 30 | 6, 7, 8, 9, 10, 11, 12 |
| square | 18, 20, 23, 25 | 7, 8, 9, 10 |
| rect | 18 x 28, 20 x 30, 23 x 33, 25 x 35 | 7 x 11, 9 x 13, 10 x 15 |

Examples, worked by hand: 20 cm at 2× is 28 cm (area 1.96x, 2% under); at 1½× it is
25 cm (1.56x, 4% over; 26 cm would be 12.7% over and is refused); a 10-inch pan at
1½× is 12-inch, at ½× is 7-inch. A scale within 10% of 1× names nothing (a tin 5% too
small is the tin), and nothing is shown at 1×.

**3 · What is said where no owned size is close.** In this order, each only where it
holds:
- **A whole number of the recipe's own tins**, at 2× and up: `two 20cm tins`. It keeps
  the depth, so every time and cue stays right for each tin (the research's
  *batch-same-item* case, per unit).
- **The same tin, deeper**, only up to 1½× (a doubled batter would not fit; the
  research says fill at most two-thirds), only with the recipe's own `doneness`, and
  worded *"fill it no more than two-thirds, expect it to take longer, and keep going
  until a skewer comes out clean"*. This is the research's *tin-same-tin-deeper* case.
- **The same tin, shallower**, below 1×, only with the `doneness`, worded *"check
  early, then keep going until a skewer comes out clean"* (*bake-halved*).
- **Nothing**, and the step reads as written (0076): 20 cm at ½× with no cue, 15 cm at
  1¼× with none, a count that does not divide (21 patty tins at 1½×).

A `count` vessel scales by count, to a whole number only: 8 ramekins is 16 at 2×,
12 at 1½×, 4 at ½×.

**4 · Beside, never instead, in the reader's units, from one function.** The
suggestion is a bracket after the vessel's own words: `Prepare a 20cm cake tin or
loaf tin (at 2×: a 28cm tin, or two 20cm tins).` A vessel whose words end in a
bracket takes it inside: `patty tins (makes 21; at 2×: 42 patty tins)`. It is
inserted into the **raw** step in the recipe's own units and the whole step then goes
through `convertStep`, so a US reader reads `an 8-inch cake tin or loaf tin (at 2×: an
11-inch tin, or two 8-inch tins)` by 0172's tin rounding with no second code path for
units. `vessels.js` `showStep(step, units, { vessels, scale })` is that function; the
recipe page's method, cook mode's face, what it speaks and its timer notification all
call it, so they cannot disagree. At 1× it is exactly `convertStep`. The shopping
list is unaffected, and the collection preview (no scale control) still calls
`convertStep`.

**5 · No cooking time is shown, changed or computed.** 17i (`250/100`) is the owner's
open item. The words used are the directions `data/cooking-times/` supports (*check
early*, *it will take longer*) and never a number of minutes; a `doneness` with a
digit in it is refused because it would be a clock in disguise.

## Rejected

- **A regex on the step.** `a 20cm cake tin` and `20cm of dough` look alike; whether a
  figure is a tin the reader owns is a fact about the recipe, so the recipe states it.
- **Replacing the tin with the suggestion.** The author's words are what the recipe
  says; a reader who has only a 20 cm tin still needs to see that is what it asked for.
- **Scaling the diameter by the factor.** 2× would be 40 cm, a tin no one owns; area is
  what holds a batter at one depth.
- **"The same tin, deeper" at 2× and up.** A doubled batter in the same tin may simply
  not fit, which is a different answer from a longer time.
- **A step index in the record.** See 1.
- **A `loaf` shape.** The only loaf in the corpus (`or loaf tin`, no size) is a
  word, so nothing could populate it. Add it when a recipe states a loaf tin's size.
- **Rounding to the nearest owned tin whatever the error.** 20 cm at ½× would become
  15 cm, 12.5% off the area, and a half-recipe would sit a third deeper than the
  original while the page said nothing about the time.

## Consequences

- ⚠️ **The table of owned sizes is a claim nothing checks.** It is the brief's list
  (15, 18, 20, 23, 25 or 26, 28, 30 round; 18, 20, 23, 25 square), extended with the
  rectangular and inch rows from general knowledge of what is sold, not from a page
  read. 0172 rejected "a table of standard US pans" for the same reason; the
  difference is that a suggestion cannot be made without a size to name, the table is
  bounded by a stated 10% area test, and a US reader sees the converted figure and
  never a US table. Revisit if the owner names the sizes.
- ⚠️ **A metric reader of a recipe written in inches** (`a 10-inch cake pan`) sees the
  suggestion in inches, the author's own unit. A reverse conversion is a separate item
  (0172 rejected it).
- ⚠️ **`a 20cm cake tin or loaf tin`** gets a round-tin suggestion; the loaf alternative
  has no size to scale, so `two 20cm tins` is the one answer that fits either.
- ⚠️ **16 ramekins want more than one oven tray**, and the next step still says `Set the
  ramekins on an oven tray`. Crowding is the research's `oven-crowding-multiple-trays`
  case and is not in this change; the suggestion says only what it can support.
- ⚠️ **No time moves.** A reader at 2× who takes the 28 cm tin gets the recipe's own
  time, which the research says is *about* right and to start checking earlier; the
  page does not say so for an owned-size suggestion, only for deeper and shallower.
  That belongs with 17i.
- **What a green test cannot show:** that a 28 cm tin bakes a doubled orange cake as
  well as the 20 cm one. The rule is the research's (depth and area set the time); the
  claim is that the suggestion keeps the depth, not that it was baked.
- **Personal recipes** carry `vessels` through untouched (the sanitiser keeps unknown
  fields) and the renderer re-checks each record, so a malformed one or one whose words
  no longer appear is skipped and its step shows as written.
- Gates: `tests/vessels.test.js` (arithmetic, rounding, ½×, 1½×, 2×, 3×, a count, a
  square, the two-tins fallback, the US composition, every corpus step), `validate.py`
  with `test_validate.py` mutations, `recipe_check` and `cook_check` on the real
  screens. `data/cooking-times/` stays research: nothing here reads it.
