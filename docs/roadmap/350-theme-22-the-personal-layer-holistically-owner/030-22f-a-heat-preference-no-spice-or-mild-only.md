- [ ] 🤔 **22f — a heat preference: "no spice" and "mild only"** `[M][design]`
      ⚑ Owner-raised on 2026-09-28, verbatim: *"In dietary preferences we
      should have a preference for no spicyness and very little spicyness
      alongside vegan, vegetarian etc"*. Filed by `faves-b8` during 22e.

## What exists today

- The heat scale is `spicy-1`…`spicy-3`, one closed vocabulary in
  `site/js/heat.js`. On 2026-12-27, 144 of 3,829 dishes carry one, at 17 of 66
  venues: 108 mild, 25 medium, 11 hot.
- Settings' food preferences are `DIETARY_PREFS` (v, vg, gf, df) and
  `ALLERGEN_PREFS` in `site/js/settings.js`. Heat has no setting. So on the
  tag row (22e, `tags.js`) a heat chip always sorts with the preferences the
  reader has not selected. The owner confirmed that ordering on 2026-09-28,
  *for today*.

## 🔎 The design question to answer first: it is an ABSENCE claim

Vegetarian is something a dish is **tagged as**. "No spice" means "not
tagged spicy", and **no tag means not stated, never "not spicy"** (ADR 0025's
rule for allergens; the heat tags were written the same way). Most dishes
with no `spicy-*` tag were simply never graded. So:

- A heat preference can reliably do one thing: make a dish that **is**
  tagged hotter than the reader's limit stand out, the way a flagged allergen
  does (loud chip, never folded, maybe the row accent).
- It **cannot** promise the rest are mild. A filter that shows only "no
  spice" dishes would show every ungraded curry as safe to order. That is the
  dietary-intersect trap ([ADR 0092]) in a new place.

## 🎯 For the owner

**Re-checked 2026-12-27 (work run `6440e5aa`); not put to him yet.** A word search
finds about 350 dishes naming something often hot (curry, chilli, laksa…) with no
heat tag. That is an upper guess: it takes in mild curries. Spices Indian's
Chicken Vindaloo and Lamb Vindaloo are among them, so a setting that reads only
the tags would say nothing on a vindaloo.

**If you tell Faves you don't want spicy food, what should it do with a dish that
sounds hot but whose menu doesn't say how hot?** Settings offers "Heat: any · mild
only · none" in every option.
- **(a) Mark only the dishes the menu grades.** A loud heat chip, never folded;
  nothing hidden. `[S]` to `[M]`. Honest, but silent on the vindaloo.
- **(b) As (a), plus a softer "may be hot" mark** where the menu's own words
  suggest it (vindaloo, laksa, chilli). Never a claim that the rest are mild.
  `[M]`. A person has to read the word list, so sweet chilli sauce does not set it
  off.
- **(c) As (b), and also hide dishes over your limit.** `[M]`. A shorter list
  looks like a promise that what is left is safe.
- **Recommended: (b).** It matches his rule for allergens, to infer where *"we
  have a high confidence that we are correct"* (ADR 0025), and it only ever adds a
  warning. It reads words already on our menus, so it is not harvesting.

This replaces the item's first recommendation, (a) alone with a filter to follow.

## Touches

`settings.js` (a new preference, and its export, backup and sync whitelists:
see the "whitelist sheds the field added after it" lesson), `settings-ui.js`,
`tags.js` (`isDeclared` for heat, and the sort rank), `menu.js` if it filters,
`device_check.mjs`, the Settings copy, and te reo for any new chrome words
(maoridictionary.co.nz).

[ADR 0092]: ../../decisions/0092-an-add-on-option-states-what-it-is.md
