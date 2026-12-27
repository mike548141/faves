- [ ] **36e — one place to look, not two** `[M][ux]`

A recipe renders **twice**, through two code paths: unfolded inside the Cook at
Home list (`menu.js`, a `<details>`) and on its own page (`recipe.js`). The item
asked what the list row is *for*.

**Re-checked 2026-12-27 (work run `6440e5aa`): mostly answered since, and the
item's main evidence is gone.**
- ~~The cook button had to be fixed in two places and given two weights.~~ The
  list has had no cook button since 2026-09-29.
- The owner shaped the row as a preview on 2026-09-29: *"when I expand a recipe to
  show the ingredients and method (without going into the recipe page) don't show
  the 'Start cooking' button to keep the UX simple"*, with ingredient tips only on
  the *"dedicated page where there is more screen space to use"* (ADR 0139). On
  2026-11-18 he had the thumbnail open the recipe page.
- The two paths now differ on purpose: the page has ticks, scaling and amounts in
  the steps; the preview has none (ADR 0139, 0179 §4).
- He has not said whether the preview should keep the whole method. That is all
  that is open.

🎯 **For the owner: on the Cook at Home list, should a recipe still unfold to show
its ingredients and method, or just open its page?** Each row has the name,
"Serves ~4 · ~45 min", the description, tags, thumbnail and heart. At 390 px:
- **(a) As shipped.** "Ingredients & method" unfolds both in place; a long recipe
  pushes the next one well down the page. No cost.
- **(b) Ingredients only.** It unfolds a short list ending in "Open recipe".
  Answers "do I have the stuff?" and leaves cooking to the page. `[S]`.
- **(c) No unfolding.** Tapping the name or photo opens the recipe. The shortest
  list, but comparing two recipes means going in and out. `[S]`.
- **Recommended: (a), and close this item.** He has adjusted the preview and kept
  it. (b) is tidier; the choice between them is taste.
