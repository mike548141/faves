- [ ] ⏳ **33e — booking links withheld at 33a, and why** `[S][data]` —
      filed 2026-10-18 by `faves-b4` from 33a's hand-back (ADR 0165 lists
      each venue and its reason).
  - **Now Book It is not loading** (Charley Noble, Rock Yard, The Victoria
    Tavern). Each venue publishes a link, but on 2026-10-18 the platform
    answered 200 to every account id, including a made-up one, and every page
    said *"We couldn't load the venue right now"*. A status code cannot tell a
    live link from a dead one there, so none shipped. ⏳ Re-check in a browser;
    ship each one that shows its own venue.

    **Re-checked 2026-12-05 (about 16:25 UTC): still failing, none shipped.**
    Each venue's own site still publishes its link (Charley Noble's
    `/reservations` page and Rock Yard's "Book a Table" page embed the widget
    in an iframe; The Victoria Tavern's home page does): account ids
    `f06dbc1e-…` (venue 7024), `16390f8d-…` (6403) and `2ee4857a-…` (7734).
    Rendered in headless Chrome and again through a second browser, each page
    said only *"We couldn't load the venue right now. Please try again in a
    moment."* — no venue name, address or booking form. The control, a made-up
    account id (`00000000-0000-4000-8000-000000000000`, venue 99999999), gave
    the identical text, so the page cannot tell a real venue from a fake one.
    Cause, from the page's own network log: the script's `nbi-config.js` now
    names the production API (`api.nowbookit.com`), but the page still asks
    `api-dev.nowbookit.com/bookings/accounts/<id>` and gets a 404 for every id,
    real or invented. Same fault as 2026-10-18, so a link would still show a
    reader an error at the moment they try to book. No `data/bookings/` row
    was written and no site data changed. ⏳ Try again when the widget loads a
    venue; the three links are the ones above.

    **Re-checked 2026-12-27 (about 13:55 UTC): still failing, none shipped, but
    half of it has moved.** The production API now tells a real account from an
    invented one (200 for Charley Noble and The Victoria Tavern, 404 for the
    made-up id; the dev API still 404s everything). The booking page has not
    caught up: rendered in headless Chrome, all three still say only *"We couldn't
    load the venue right now"*. Rock Yard was not re-read. Re-check by rendering
    the page; the API's 200 alone would now mislead. (Do not keep that API's
    reply: it names a staff member.)
  - **Pandan's Sipo link is per branch**, and `ordering[]` is per venue, so a
    venue-level "Book a table" would book Melling only. Needs a per-branch
    home for links, which is a schema question, not a data one.
  - A scheduled liveness re-check (Theme 31's 31c, unbuilt) would cover all
    booking links; a dead booking link fails someone at the moment they commit.
