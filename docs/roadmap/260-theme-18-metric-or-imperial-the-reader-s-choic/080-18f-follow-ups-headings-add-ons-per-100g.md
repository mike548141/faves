- [x] **18f follow-ups: measures outside a dish's name and description**
      `[S][ux]` — found 2026-12-05 by the build of
      [`060`](060-18f-measures-in-a-dish-s-name-and-description.md) (work run
      `1523cc47`; ADR 0173 lists each). Not converted today, deliberately
      left out of 060's scope:

  ✅ **DONE 2026-12-05** (work run `1523cc47`),
  [ADR 0176](../../decisions/0176-headings-notes-per-100-g-and-add-on-labels-convert-beside.md);
  shell `2026-12-06.5`. Same rewrite, same module, beside the venue's words.
  An NZ reader sees no change (every one of these is already metric); a US
  reader gets 19 new figures: one heading (`Beer (330ml [11 fl oz])`), three
  notes, two `per 100 g (3½ oz)`, twelve add-on labels (`500ml (17 fl oz)`,
  `1L (34 fl oz)`…), and Pizza Hut's `a metre (39 inches) box` (a spelled-out
  metre converts; a bare `m` never does, as it is as often minutes). The
  add-on picker converts only the drawn label: its value, the selection, the
  order line, cart and share text keep the venue's words, pinned by
  `measure_check` (24/0) and source tests; a probe that leaked the figure into
  the order line failed three assertions. Photo `alt` text is left as written.
  Verified at the landing: `node --test`, the CI Python gates, `boot_check`,
  `measure_check`, and `addon_check` 220/0 (its first run was a harness
  timeout, exit 2, under load; the re-run passed).
  review: not warranted — display-only and reversible; the leak into what is
  ordered, its worst failure, is pinned by browser and source tests.

  - **Section headings** and **notes** that carry a measure.
  - **Add-on option labels** (a size option written `16 inch`).
  - **`per 100 g`** style unit prices.
  - One description with **"a metre box"** (metres are not converted).

  Each is the same render-time, beside-not-instead rewrite through
  `site/js/menu-units.js`, plus a line in the per-reader change fixture.
