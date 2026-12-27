- [ ] 💡 **Favourites becomes a filter on the home screen, and the Favourites page
      retires** `[M][ux]` — owner-raised 2026-11-18, for later.

  **Owner, verbatim:**
  > *"Consider removing favourites from the menu. Instead have a filter next to
  > open now for Favourites that,*
  > *\* Keeps the same UI elements using a card per restaurant view on the main
  > screen that lists all restaurants, but (a) filtered to just the restaurants
  > that are marked as a favourite or have dishes marked as a favourite and (b)
  > in a single column*
  > *\* Like on the favourites screen show the favourited dishes / recipes under
  > each restaurant.*
  > *Essentially this removes the favourites dedicated page and instead
  > re-orients the main page to focus on the favourites. It will generally look
  > similar to the existing favourites page only using the existing card for the
  > restaurant from the main page instead of the narrower UI element that the
  > favourites page uses for a restaurant.*
  > *We would retire the "Share these" button that the favourites screen
  > currently has."*

  **What shipped as at 2026-11-18 (read at `961875fc`).**
  - "Favourites" is a ⋯ menu entry on home (`#favourites-toggle`) that opens
    `#favourites-panel`; on a menu page it is a link to `index.html#faves`
    (`site/restaurant.html`). The view is built by `wireFavourites` in
    `site/js/app.js`.
  - "Share these" is `#favourites-share` in that panel.
  - "Open now" is `#open-now`, a `list-toggle` in the home list's toolbar,
    which is where the new filter would sit.

  **For whoever takes it.**
  - Every link to `index.html#faves` (menu page, recipe page, anything shared)
    needs a new target, most likely the home screen with the filter on.
  - The current view keeps a heart whose venue or dish no longer resolves,
    MARKED rather than dropped (ADR 0020, the comment above `wireFavourites`).
    A filter over the venue list has no card for a venue that is gone; that
    promise must survive the move.
  - Your own recipes sit under Cook at Home in favourites (`510/290`); they
    must still appear under its card.
  - Retiring "Share these" retires its `reo.js` string (`fav.share`) and any
    check that drives it.
  - Links already sent by "Share these" should still open after it goes.
  - **An earlier ruling to replace, not contradict quietly:** on 2026-08-17 he
    ruled the Favourites screen and the "one model for a person's data" work a
    single job, and rejected fixing Favourites first ([Theme 22
    README](../350-theme-22-the-personal-layer-holistically-owner/README.md)).
    This later ask picks the "filter, not a destination" shape listed there.
    Record his yes as replacing that ruling.

  🎯 **For the owner** (written 2026-12-27, work run `6440e5aa`; the page and
  "Share these" still ship as described). He has designed this already. What is
  missing is his go and one rule: **with Favourites on, should it show every
  favourite, even one that is closed or too far away?**
  - **(a) Every favourite, ignoring only the distance limit.** Open now and
    cuisine still narrow it if you turn them on. Nothing you saved goes missing
    unexplained.
  - **(b) Obey every filter.** The simplest rule, but a saved place in another
    city vanishes with no reason given.
  - **(c) Ignore every other filter.** Then Open now does nothing while Favourites
    is on.
  - **Recommended: (a).** His yes unblocks the build, at the large end of `[M]`.
