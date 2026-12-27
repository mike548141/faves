- [ ] 💡 **The shopping list appears on screen when it has items, not in the ⋯ menu**
      `[S][ux]` — owner-raised 2026-11-18, for later.

  **Owner, verbatim:** *"Consider if the shopping list should just appear on
  screen when it has items in it, and not in the menu. Similar to how the order
  button appears once you have added something to an order."*

  **What shipped as at 2026-11-18 (read at `961875fc`).** "Shopping list" is an
  entry in the ⋯ overflow menu on every screen that carries `#shopping-btn`
  (`initShoppingEntry` in `site/js/shopping-ui.js`). It is shown whether or not
  the list is empty, with a count badge that hides at zero: the comment there
  says *"the entry stays, so the list is findable when it is empty"*. The order
  button is the model he names: `.order-fab` in `site/js/cart-ui.js` is built
  hidden and appears once an order has a line in it.

  **Re-checked 2026-12-27 (work run `6440e5aa`):**
  - "Two floating buttons" is wrong for the home screen. There the order button
    sits inside the bottom bar, beside Filters and "Pick for us", and `app.css`
    records that its full label did not fit at 390 px. A fourth control in that
    bar is the design problem. The order button floats only on the other pages.
  - The list syncs since 2026-12-20 (ADR 0178), so it can hold items on a phone
    that never opened a recipe.
  - An empty list would have no button. Adding to it happens on a recipe page, so
    little is lost.
  - Whether the ⋯ entry goes needs no question: he wrote *"and not in the menu"*.

  🎯 **For the owner: when there is something on your shopping list, on which
  screens should its button show?**
  - **(a) Home, Cook at Home and recipe pages, not restaurant menus.** A 🛒 with a
    count; on home it joins the bottom bar as an icon. The ⋯ entry goes. `[S]` to
    `[M]`.
  - **(b) Everywhere.** A menu page could then carry two floating buttons and the
    back-to-top arrow. `[M]`, with the most risk of covering a price.
  - **(c) Leave it in the ⋯ menu.**
  - **Recommended: (a).** In the supermarket you open Faves on its home screen,
    and nobody needs the shopping list while ordering dinner. Whether a fourth
    icon fits the bar has not been measured, and could change the answer.

  For the build: `to_top_check` guards collisions in that corner; read Theme 29
  (`300-…`), *things pinned over the menu*, first.
