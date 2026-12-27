# 0179 — An amount is written into a method step only when the words leave no doubt

**Status:** accepted
**Date:** 2026-12-27
**Supersedes in part:** [ADR 0172](0172-method-step-measures-convert-for-a-us-reader.md)
§7 ("Nothing is scaled"): a step's own ingredient amount now is.
**Roadmap:** `250/030` (17c)
**Builds on:** [ADR 0076](0076-a-quantity-is-scaled-only-if-it-can-be-written-back-unchanged.md)
(the scaler that refuses), [ADR 0172](0172-method-step-measures-convert-for-a-us-reader.md)
(measures inside a step; its §7 named the gap this closes) and
[ADR 0175](0175-a-scaled-recipe-suggests-a-tin-beside-its-own-words.md)
(`showStep`).

## Context

The owner asked on 2026-08-09 that a step should not send the reader back up the
page: "add the sugar, eggs, and butter" should say how much. The item waited on
17a's quantities, which shipped, and was then read as blocked behind 36b
(`460/020`), a schema that ties each step to its ingredients by hand and records
a split. That schema is still the owner's to rule on.

It is not needed for most of what he asked. Nothing in the data links a step to
an ingredient, but the step's own words usually do, and where they do not the page
can say nothing. 36b stays open for the case only it can answer: one line used
across two steps.

There was also a fault to close. Liège Waffles' first step says "1 cup of flour".
At 2× the list doubled and that step did not.

## Decision

**1 · Read the link from the words, and refuse on any doubt.**
`site/js/step-amounts.js` writes the ingredient list's own figure in front of the
name, at the chosen scale: "Cream the **125g** butter, **1 tablespoon** orange rind
and **1 cup** sugar". It does so only when the scaler rewrote that line (so a step
never prints a figure the list marks "as written"); the words name that line and no
other; the recipe names it once, in one step; the sentence holds no word of part or
remainder; it is not a second small use (dusting, greasing); the name stands alone
("egg mixture" is not eggs); and a counted thing agrees in number.

**2 · The bias is the opposite of cook mode's panel.** `ingredientsForStep` errs
towards showing, because a missing line there is a failure and a spare one a blemish.
An amount inside an instruction is a claim, so this errs towards silence. A miss
costs a glance at the list; a wrong amount costs the dish.

**3 · A step's own amount follows the scale.** "1 cup of flour" reads "2 cups of
flour" at 2×, by the same scaler, or stays as written if it cannot be scaled.

**4 · One function, both screens.** The recipe page, cook mode, what cook mode
speaks and its notification all draw from it. Units convert afterwards, over the
finished sentence, so a US reader sees one set of figures. The collection list's
expanded preview has no scale and stays the author's words.

**5 · Weight alone sets it apart.** Same size, same colour, `font-weight: 600`. It
is a word in a sentence, so nothing is announced differently.

**6 · Every amount in the published recipes was read by a person.** They are listed
in `tests/fixtures/step-amounts.json`, and a new recipe or an edited step fails the
test until its lines have been read too. On 2026-12-27 that is 27 of 100 steps, in 16
recipes. A person's own recipes have only the rules above.

## Rejected

- **`steps[].uses`, by hand (36b).** The right model for a split, but a schema change
  and a pass over every recipe, and the owner has not ruled on it. If it lands, it
  replaces the reading here, line by line.
- **Showing the whole amount where a line is used twice**, marked "in all". It is
  more words in the sentence, and "beat in the flour (2 cups in all)" invites the
  mistake it warns about.
- **An amount for every match.** The first draft wrote "the 1 yeast" from "1 small
  packet dried yeast", and would have written "dust the bench with 2 cups flour". Both
  were found by reading its output over the corpus, not by reasoning about the rules.

## Consequences

- Cook mode now gives an amount twice when the step has one: in the sentence, and in
  the "What you need" list under it. The list is what carries the lines a step does
  not get, so it stays.
- The word lists are English. A recipe in another language gets no amounts, not
  wrong ones, unless its words happen to match an ingredient line's.
- **What no test proves:** that a personal recipe's odd phrasing cannot slip past the
  refusals. The rules were attacked with invented sentences, and a new failure
  belongs in `tests/step-amounts.test.js` before the rule is changed.
