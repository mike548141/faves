# 0174 — A length before a noun is `-inch`; a metric bracket after a US figure stays

**Status:** accepted — refines
[0172](0172-method-step-measures-convert-for-a-us-reader.md) §3 and §6 and closes
three of its Consequences; supersedes nothing else
**Date:** 2026-12-06
**Follows:** [0076](0076-a-quantity-is-scaled-only-if-it-can-be-written-back-unchanged.md)
(when a rewrite cannot be honest, show the words as written) · **Roadmap:** `260/070`

## Context

0172 shipped with three shapes it named and left, none present in the corpus: a
length before a plain noun (`a 20cm cake`) read `an 8 inches cake`; a metric
bracket after a figure the author wrote in US units (`10 inch (25cm)`) read
`10 inch (10 inches)`; and cook mode's timer notification built its body from the
raw step, so a US reader got `20cm` and `180°C` from a system alert over a screen
that said inches and °F.

## Decision

**1 · A length is `-inch` when the word after it is the noun it modifies.** 0172
used the hyphenated form only before a tin word. It is now used whenever a word
follows the figure and that word is not one that can follow a length without being
the thing measured: a preposition, a conjunction, an adverb, a bare dimension
adjective (`across along apart at by deep diameter each for from high in into long
of on or and but per then thick thin tall to up with when until while if as than
wide`), or a verb form (`-ing`, `-ed`) other than the nouns in `-ing` a cook
measures (`ring`, `icing`, `filling`, `topping`…). So `a 20cm cake` reads `an
8-inch cake`, `cut 2.5cm pieces` reads `cut 1-inch pieces`, and `about 7cm
across`, `4–5mm and cut`, `5–10mm thick` and `roll to 3mm using a pin` stay `2¾
inches across`, `3/16 inch and`, `3/16–⅜ inch thick`, `⅛ inch using`. A tin word
still always takes the hyphen, and a pair (`8 x 8 inches`) is untouched.
The list errs one way on purpose: a noun taken for a non-noun reads `a 3¼ inches
ring` (clumsy, true); a non-noun taken for a noun reads `⅛-inch using a pin`
(wrong). The list is a closed set of English function words, not a vocabulary of
food, so a new recipe cannot need an entry for its ingredient.

**2 · A metric bracket straight after a figure already in US units is left as
written.** `10 inch (25cm)`, `10-inch (about 25cm)`, `8 oz (225g)`, `2 lb (900g)`,
`1 pint (500ml)` come back unchanged. Left, not dropped: 0170 drops a same-kind
bracket because *it* converted the head and the bracket would repeat it; here the
author wrote the head, and deleting words nothing replaced is the kind of edit a
reader cannot see and 0076 refuses. The metric figure beside a unit the reader
already reads costs nothing. The head must carry a figure (`in (25cm)` after
`Stir in` is a preposition, not an inch).

**3 · The timer notification takes the step through `convertStep`**, as the face and
the spoken text already do. Built in `cook-ui.js`'s `ringFor`.

## Consequences

- The corpus change list is exactly 0172's five; none of the three shapes occurs in
  it. The tests that moved: three expectations in `tests/step-units.test.js`
  (`an 8 inches square`, `cut 1 inch pieces`, `a 3¼ inches ring`) now read
  hyphenated, each a case 0172 documented as clumsy.
- `cook_check` rings a long timer for a New Zealand and a US reader and reads the
  notification's body from the real service worker; `tests/step-units.test.js` pins
  the source call, because the browser half is not in CI.
- ⚠️ The noun test reads one word. `a 20cm wide strip` stays `an 8 inches wide
  strip` and `a 10cm round of dough` becomes `a 4-inch round of dough`; both read
  acceptably, neither is wrong.
