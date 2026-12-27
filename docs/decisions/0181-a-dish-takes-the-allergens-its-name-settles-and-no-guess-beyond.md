# 0181 — A dish takes the allergens its name settles, and no guess beyond

**Status:** accepted
**Date:** 2026-12-27
**Roadmap:** `080/310`
**Extends:** [ADR 0025](0025-infer-allergens-by-default.md) (infer presence, never
absence), beside [ADR 0122](0122-declining-to-infer-is-not-asserting-an-absence.md)

## Context

ADR 0025 says to infer an allergen wherever we can be highly confident. What did the
inferring was `tag_allergens.py`, which matches words it has been given. Nobody, and
nothing that reads, had been over every dish.

On 2026-12-27 eight readers read all 3,829 and reported 738 findings. One session,
which found none of them, judged each. Most were not a rule misfiring. They were
**words the tool had never been taught**: 36 rows at one kebab shop served with
tabouli, which is wheat, and no gluten tag on any of them; a kung pao chicken with
no peanut tag because the menu spells it Gong Poh; a nasi lemak with no tags at all.

They also proposed a great deal that was a guess resting on a guess, so the reading
needed a bar, and ADR 0025's "highly confident" had never said where it sits.

## Decision

**1 · One step.** The allergen is part of the named thing by definition: tabouli
is bulgur, hollandaise is butter, miso soup is a fish stock. Two steps is refused:
"BBQ pork is marinated, the marinade has soy sauce, soy sauce has wheat". The soy
is one step and is tagged; the wheat is two and is not, unless the menu itself
names the soy sauce. A false gluten warning lands on someone looking for a meal
(ADR 0097).

**2 · A described dish is what it says; a bare name is the standard recipe.** Two
of the three nasi lemaks here list what is on the plate, and neither mentions
anchovy, so they are not given it. The third is two words on a board, and gets all
four. A pattern cannot tell those apart, so the *rule* stops at what every version
shares and the bare one is tagged by hand.

**3 · A definition goes in the tool, a venue's own wording is tagged by hand.**
"Wellington Kebab Grill's combo comes with a kebab" is a fact about one menu.
"Tabouli is wheat" is true of every menu.

**4 · Where a menu contradicts its own diet claim, warn and ask.** Four dishes got
the allergen tag beside the claim: two "gluten free" with tabouli, two "vegan"
with aioli or labneh. Somebody avoiding it now sees the warning. **The claim is
not removed**: that is the venue's statement, and the owner's call. The Gluten
free filter still lists them, because it reads the claim.

**5 · Every finding is kept, the refused ones with their reason**, in
`data/intake/allergen-reading-2026-12-27.json`, so the next reader can see what was
considered and does not start again.

## Rejected

- **Tagging everything the readers rated high.** 82 held findings say why not: 52
  were the wheat in a soy sauce the menu does not name.
- **Tagging `sambal` as shellfish.** Right for Malaysian sambal belacan, wrong for
  sambal oelek, and the corpus holds both. Eight are held; it is one question for
  the owner.
- **Correcting Subway.** Its tags follow the chain's own allergen guide. A
  reader's inference from a sibling dish does not outrank that.
- **Leaving the rules alone and tagging by hand.** It fixes the rows we hold and
  none of the menus read after them.

## Consequences

- The rules were checked against readers who had not seen them: of the tags they
  would add, all but about one in twenty had been found independently, and each of
  the rest was looked at. Six words were narrowed or dropped on that evidence, one
  of them because the owner's own recipe has no egg in it.
- 659 more warnings, on 48 venues, and none removed. That is the direction ADR
  0025 chose.
- **"No tag" still means "not stated".** A reading makes that rarer. It does not
  make it a promise, and nothing in the app should say otherwise.
