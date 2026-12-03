# 2026-12-03 0421 UTC — two owner asks filed: measures everywhere, ingredient substitutes

**Session `276ac42f` (faves-71), interactive.** The owner asked for two ideas to
be added to the board if not already there. File only; nothing built.

## What was already on the board, and what was new

| Ask | Already there | Filed |
|---|---|---|
| Measures follow the reader's units | 18b converts recipe **ingredient lines** for US customary (ADR 0170); 18c oven temps; tin sizes, method prose and volume↔weight were follow-ups written only inside 18b's DONE text, so the index never showed them | `260/050` (18e, recipes: method prose and tin sizes, volume↔weight); `260/060` (18f, menu dish names and descriptions, with "the measure IS the name" as the design problem: Quarter Pounder, a café's `8oz` cup) |
| Substitute an ingredient | A one-line bullet in 17e (a 2026-08-09 research note: "curated only; never generated"); 22e's ingredient-as-part and owner substitution note; 200/160's swap `replaces` | `250/070` (17f), with the owner's words verbatim (spelling corrected), the build-on table, and his two undecided forks recorded as open, not asked. 17e's bullet now points to it |

## Checked, not assumed

- "Never generated" is a session's research recommendation (`c983f2e7`), not an
  owner ruling; the item says so.
- 17c (step references an ingredient by id) is still **open**; 17f names it as a
  likely prerequisite for showing a substitute in the method.
- Corpus examples cited in 18f were grepped from `site/data/restaurants/` today.

## Not done

No owner ask put: he said file it, and his persistence and suggestion forks are
recorded as his to decide when the item is built.

## Third ask, same session: one scaling control, not two

Filed as `250/080` (17g) from the owner's screenshot of the lava cakes page.
Not on the board before: ADR 0162 had *rejected* replacing the multiplier with
the stepper, as a build session's call, not his. His words settle that both
must not show at once; which one, or how a reader picks, is recorded as his
open decision. Checked: 2 of 20 recipes have no whole `serves` (a servings-only
page needs a fallback there); cook mode only reads the scale key.

## Fourth ask: scale the tin with the recipe

Filed as `250/090` (17h); 18e's tin sentence now points to it. The finding
worth keeping: the owner's 17a ruling keeps cooking times unchanged at every
scale, which is only true at the same depth, so scaling the vessel is what
keeps those times honest. The corpus has sized tins, vessel counts (ramekins,
which scale by count), one recipe that authors its own doubled vessel, and
word-only vessels.

## Fifth: the owner ruled volume ↔ weight out

Conversions stay within one dimension, by formula only; nothing that needs
looked-up data (a cup is volume, not weight, without knowing its contents).
Recorded verbatim in `260/050` (b), struck there; 18b's "grams for flour"
follow-up in `260/010` marked declined. The ruling matches what 18b already
ships, so no code changes.

## Sixth: two corrections from the owner

- **His butter example was oz ↔ grams (weight to weight), not cups ↔ grams.**
  This session had written volume ↔ weight into `260/050` (b) as "the owner's
  butter example" and repeated it to him. Corrected in the item with a dated
  note; his example is in scope and already ships on ingredient lines.
  Records-get-stronger-than-their-source, again: a sentence he did not say was
  attributed to him within the hour.
- **Substitutes need a research pass first** (his words in `250/070` §1): the
  common generic substitutes, sourced, before any build.

28ccef5a's `CI` run shows no conclusion (superseded by the next push, so not a
result); `d6a7c7c1`, which contains it, passed all three.

## After the close: cooking times reopened (`250/100`, 17i)

I told the owner he had "ruled" cooking times are never recalculated. He had
not: on 2026-08-09 he asked for timing *"where we can"*, and a session wrote
"never… the owner already said so" into 17a, then ADR 0076 carried it.
Traced through `4a7cd4d3` and that day's session log. He reopened it: times
adjust *"if we can and it's safe"*. Filed with a case table and a safety
floor; 17a and 17h carry dated corrections. ADR 0076 is left as accepted;
the build supersedes its times paragraph. Second misattribution in this one
session, so the memory note gained it too.
