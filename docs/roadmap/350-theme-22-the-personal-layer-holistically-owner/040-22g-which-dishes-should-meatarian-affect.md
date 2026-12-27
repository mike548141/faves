- [ ] 🤔 **22g — which dishes should Meatarian affect?** `[M][design]`
      ⚑ Owner-raised on 2026-09-29, verbatim: *"add Meatarian to the food
      preferences for someone that only eats dishes with meat in them"*, then
      *"I will decide dishes later. For now just add it to the food
      preferences as an option for users to select."*

## What exists today (ADR 0140)

- Meatarian is a Settings food preference beside Halal and Kosher, stored in
  the top-level `foodPrefs` list, synced and exported. It is listed in
  `site/js/dietary.js` `INERT_PREFS` and does **nothing** to any menu; the
  Settings copy says so. A test holds that it reaches no filter, claim or
  warning table.
- There is **no dish-level meat tag**. `has-meat` exists only on add-on
  options (ADR 0092). `contains-pork` (ADR 0140) and `contains-fish` are
  presence tags; there is no beef/lamb/chicken tag at all.

## 🔎 The design question: it is an ABSENCE claim in reverse

"Only eats dishes with meat in them" needs a dish to be known to HAVE meat.
Most dishes carry no meat tag, so "no tag" means "not stated", not "no meat".
Measured against the corpus on 2026-09-29 (3,507 dishes): **1,854 name no
meat or fish word at all**, and **1,136 of those are not tagged `v`/`vg`
either** — sides, drinks, desserts, and mains described only by their sauce,
about which nothing is stated. A "meat only" view built on the words menus use
would hide many dishes that are in fact meat. (A word sweep of names,
descriptions and ingredients against ~70 meat/fish words — not a per-dish
ruling.)

**Re-checked 2026-12-27 (work run `6440e5aa`), with a different word list, so the
two are not strictly comparable:** of 3,829 dishes, about 2,100 name no meat or
fish, and about 1,380 of those are not tagged `v`/`vg`. The shape is the same.

## 🎯 For the owner, when he is ready

He reserved this one (*"I will decide dishes later"*, above), so it is a reminder,
not a request.

**When someone picks Meatarian, what should change on a menu?**
- **(a) Dishes the menu calls vegetarian or vegan look quieter**, food only. `[S]`
  to `[M]`. 753 venue dishes carry the tag, and roughly 200 of those look like
  sweets or drinks (a loose word match), so without "food only" it would dim the
  cheesecake. The menu's existing dimmed style is too faint to read well, so it
  needs a gentler one.
- **(b) A "Meat" label** on dishes whose words prove it. `[M]`. Leaves the unknown
  ones unlabelled.
- **(c) Show only dishes known to contain meat.** `[L]`. Hides many real meat
  dishes whose menu names only the sauce.
- **(d) Leave it doing nothing**, or take it out.
- **Recommended: (a)**, because it uses only what menus state. (d) costs nothing
  if he has no strong view.

## Touches

`dietary.js` (`INERT_PREFS` → a real behaviour), `menu.js` (dim rule),
`tests/tag-labels.test.js` ("an INERT food preference reaches no table" must be
rewritten, not deleted), `device_check.mjs` (its "Meatarian changes nothing"
assertion becomes the new rule), the Settings copy.
