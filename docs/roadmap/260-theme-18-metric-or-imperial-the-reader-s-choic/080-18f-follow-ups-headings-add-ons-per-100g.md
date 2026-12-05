- [~] **18f follow-ups: measures outside a dish's name and description**
      `[S][ux]` — found 2026-12-05 by the build of
      [`060`](060-18f-measures-in-a-dish-s-name-and-description.md) (work run
      `1523cc47`; ADR 0173 lists each). Not converted today, deliberately
      left out of 060's scope:

  (claimed 2026-12-05-1553, session 1523cc47, worktree faves-qr-1523-menu2)

  - **Section headings** and **notes** that carry a measure.
  - **Add-on option labels** (a size option written `16 inch`).
  - **`per 100 g`** style unit prices.
  - One description with **"a metre box"** (metres are not converted).

  Each is the same render-time, beside-not-instead rewrite through
  `site/js/menu-units.js`, plus a line in the per-reader change fixture.
