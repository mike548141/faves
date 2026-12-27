- [ ] **Data defects the configuration survey saw in passing** `[S][data]` —
  found by `200/100`'s survey and listed in full in
  [its review](../../reviews/2026-10-03-0759-dish-configuration-survey.md)
  § *Defects seen in passing*.
  🛑 **None is verified against the source menu.** Each is a reader's
  observation of our record, and a correction overwrites while a venue's
  change appends (CLAUDE.md, *Refreshing a menu*). So open the intake for
  each one before touching it.

  ✅ **The sauces gap is closed, 2026-12-28 NZ (2026-12-27 UTC, work run
  `6440e5aa`).** The boards were read again: *"SAUCE"* is printed on Shawarmama box,
  Greek pitas, Turkish pita and Meat on chips (*"only comes with cheese and sauce"*).
  28 dishes now offer the counter card's twelve sauces, up to three. Not 30: the *Add
  salad* and *Add rice* lines under Meat on chips are extras, not plates.

  **Re-checked 2026-12-27 (work run `6440e5aa`):** **no decision here is left for
  the owner.** Three things came out of reading the 🎯 rows below again:
  - **Sauces on Iskender: he had already said so**, in his words, before this
    item existed (2026-08-16 04:31 UTC, session `abb55645`): *"a photo of the
    sauces you can choose to add to a kebab, iskendar etc."*, and *"I want 2 of
    the sauces … on my iskendar"*. The record is right to offer them.
  - **Sauces missing from four sections is our gap, not a choice.** Shawarma
    box, Greek pita, Turkish pita and Meat on chips (30 dishes) have no
    `sauces` group, while the counter boards and the online menu both give
    them sauce. **Ready to build:** open the board photos first, then add the
    group.
  - **Extras on Iskender and the pitas, and add-ons that differ by channel**,
    stay as they are. The counter card limits neither, and no screen would
    show a per-channel difference.

  Left after that: **a photo of Sprig & Fern Tawa's menu**, for its gluten free
  toast. The record holds both prices, $2 as a swap and $6 as a side, and both
  can be true. The 🎯 marks further down are history.

  Contents:
  - four prices that look mistyped: Noodle Canteen Sambal chicken $13.50
    and Wonton noodle soup $20.30, The Catch tempura udon, Abrakebabra's
    veggie burger large;
  - two descriptions that describe another dish (Satay Kingdom);
  - one thing at two prices: Sprig & Fern Tawa GF toast +$2 vs $6, and
    Gold Lining bacon $7 vs $8;
  - four add-on groups attached more widely than their dishes support
    (Wellington Kebab Grill `extras` and `sauces`, Abrakebabra `combo`,
    Dirty Little Secret `upgrades`);
  - The Victoria's Rosé section, whose three entries are all Pinot Noir;
  - RS Satay's three Seafood online prices.

  ✅ **Already refuted, so not in this list:** the three `required` groups a
  reader flagged as unsupported (Noodle Canteen `heat`, BurgerFuel
  `choppers-sauce`, The Borough `schnitty-side`). Their wording was moved
  into the group at `f56eda63`.

  📌 **Worked 2026-10-16 (faves-11 worker): every defect opened against its
  evidence; no data changed, seven rows remain for the owner.** 🛑 Method
  rule applied: a venue's *live* page today is not admissible, because it
  shows what the venue says now (a change appends; only our own error
  overwrites) and the owner directed no fetch. Admissible: the intake photos
  (`intake/menus/`, primary checkout), `data/intake/menu-sources.json`, and
  the record's git history. Corrections made: **0**. Prices changed: **0**.

  | Defect | Evidence read | Verdict | What changed |
  |---|---|---|---|
  | Noodle Canteen Sambal chicken $13.50 | `intake/menus/Noodle Canteen/IMG_9783.jpeg`, `IMG_9784.jpeg` | matches evidence: #12 prints $13.50, in a larger-type price tag than its $19.00 neighbours | nothing |
  | Noodle Canteen Wonton noodle soup $20.30 | `…/Noodle Canteen/IMG_9786.jpeg` | matches evidence: "Additional Menu" #35 prints $20.30 (column reads 19.50, 21.00, 20.30, 19.00) | nothing |
  | Gold Lining bacon $7 vs $8 | `intake/menus/Gold Lining Cafe/IMG_9740.jpeg` | matches evidence: the omelette prints "Add Bacon + $7"; the Add Ons block prints "Halloumi \| Bacon \| Grilled Chicken + $8". The menu contradicts itself | nothing |
  | RS Satay three Seafood online prices | in-store card `IMG_9833/9834.jpeg` (counter prices correct); online price from the record's git history (`c6558af0^`) | matches the original reading: the online reading held ONE row each, "Tom Yum Noodles Soup (Chicken or Seafood)" 33.8, "Mee Goreng (Chicken, Beef or Seafood)" 35.5, "Fried Rice (Chicken, Beef or Seafood)" 35.5. `c6558af0` split them by protein for the counter card and carried the one online price to both halves. The venue's online channel never priced them apart | nothing |
  | Wellington Kebab Grill `extras`, `sauces` too wide | `intake/menus/Wellington Kebab Grill/IMG_9776–9778.jpeg` (boards), `IMG_9781.jpeg` (the Extras & Sauces card) | 🎯 owner. The boards name "sauce" on Kebabs, Mixed kebabs, Shawarmama box, Greek pita, Turkish pita and Meat on chips, and name none on Iskender or Salad. The card is generic ("Choose up to 3 sauces", extras list) and says which dishes it applies to nowhere. So the menu is silent, which 200/010 says is an owner call. Also printed: "Combo $6" on Kebabs, Mixed kebabs, Iskender and Salad, as the record has it | nothing |
  | The Catch Normal Tempura Udon $25.30 | none stored. Source was the venue's own ordering page (`76675ec1`); no snapshot, not in `menu-sources.json` | 🎯 owner: cannot be settled from admissible evidence. The record has said $25.30 since its first transcription | nothing |
  | Satay Kingdom "Chicken Nasi Lemak" (beef rendang), "Black Pepper" (tom yam) | none stored; same ordering-page source (`76675ec1`) | 🎯 owner: cannot be settled. Circumstantial only: the descriptions carry the venue's own typos ("satyle tom yam") that a transcriber would not invent, which points to verbatim copy, not our error | nothing |
  | Abrakebabra Vegetarian Burger large +$0.50; `combo` on Nachos, Shish, Turkish Pizza | none stored; source was the venue's own site (`bf118cc9`) | 🎯 owner: cannot be settled. That commit says it dropped the site's separate VEGETARIAN list because it re-listed rows "at the same prices", which was never checked against a stored copy | nothing |
  | Dirty Little Secret `upgrades` offers "Beef patty" on the beef burger | none stored; source was the venue's PDF (`ade3542f`) | 🎯 owner: cannot be settled from a stored copy, and the question is a silence question in any case (200/010) | nothing |
  | The Victoria Rosé section, three Pinot Noir | none stored; source was the venue's drinks PDF (`2b5049ce`, whose message records Mt Difficulty "printed twice, $14 as a rosé and $18 as a red") | 🎯 owner: cannot be settled from a stored copy; the transcriber's own note says the heading was as printed | nothing |
  | Sprig & Fern Tawa GF toast +$2 vs $6 | none: the record has `verified: null` and no recorded source | 🎯 owner: cannot be settled. Both could be true (a bread swap on Eggs on Toast against an extra slice as a side); nothing admissible says | nothing |

  🔎 **Seen on the live sites 2026-10-16, NOT used as a basis for anything**
  (it can only say what the venues say now): RS Satay's online page lists the
  three combined rows at $33.80 / $35.50 / $35.50; Satay Kingdom's page shows
  the same two descriptions word for word; The Catch's page shows Normal
  Tempura Udon at $25.30; Abrakebabra's menu page prints Vegetarian (V) burger
  13.50 / 14 in the main burger table and 12.50 / 14 in its separate
  VEGETARIAN list, and its home page says "upgrade any of our meal … into a
  combo for only $7.00"; Dirty Little Secret's current PDF prints one
  UPGRADES box under Burgers & Sandwiches with Beef patty +7 and does not
  restrict it; The Victoria's Oct 2024 drinks PDF prints all three wines under
  ROSÉ; Sprig & Fern Tawa's site now carries a different (Spring) menu, so it
  says nothing about the one read earlier.

  ⏳ **What is left, and why the item stays open:** the seven 🎯 rows above
  (Wellington Kebab Grill sauces/extras; five rows whose source was a web
  page nobody stored; and Sprig & Fern Tawa, which records no source). The
  way to close them is to have the owner direct a re-read of those venues, so
  the reading is a dated one that either confirms the record or appends a
  change. File that as the next step rather than guessing from today's pages.

  ✅ **Owner ruled 2026-10-16 (asked by `faves-11`): yes, a dated re-read
  from the venues' own sites** — The Catch, Satay Kingdom, Abrakebabra, Dirty
  Little Secret, The Victoria, and Wellington Kebab Grill's extras. That makes
  the fetch owner-directed: what it shows either confirms our record or is a
  venue change, appended the proper way (history kept). Store what is read so
  it can be cited. Sprig & Fern Tawa's GF toast still needs a photo.

  📌 **Re-read 2026-10-16 (faves-11 worker), on the owner's direction: five of
  the seven settled, two still owed. No site data changed.** Pages were
  fetched from each venue's own site with TLS verification on (every
  certificate verified; The Victoria's old self-signed certificate is gone).
  What was read is fingerprinted in `data/intake/menu-web-sources.json`
  (URL, UTC fetch time, SHA-256, what the page said); the raw pages are in the
  primary checkout's gitignored `intake/menus/<venue>/web/`. `verified` is NOT bumped
  on any venue: only the listed rows were read, not whole menus.

  | Row | Today's page | Verdict | Change |
  |---|---|---|---|
  | The Catch, Normal Tempura Udon | `thecatchsushibar.co.nz/menu`: $25.30 beside Soba $23.00 | agrees; the venue prints the odd pair itself | none |
  | Satay Kingdom, Chicken Nasi Lemak and Black Pepper descriptions | `sataykingdomcafe.co.nz/menu`: both word for word, typos included | agrees; the venue's own wording | none |
  | Abrakebabra, Vegetarian Burger large | `kebabcentral.co.nz/our-menu/`: 13.50 / 14 in the burger table | agrees with the record. 🚩 The same page's separate VEGETARIAN list prints burger 12.50 / 14 (its other seven rows equal the main tables), so the venue contradicts itself; which is right is unknown | none |
  | Abrakebabra `combo` on Nachos, Shish, Turkish Pizza | home page: "upgrade any of our meal … into a combo for only $7.00"; the menu page says nothing | silent on which dishes beyond "any of our meal" | left as is |
  | Dirty Little Secret `upgrades` / Beef patty | own food-menu PDF: one UPGRADES box under Burgers & Sandwiches, prices equal the record | agrees; the box is not tied to particular burgers | left as is |
  | The Victoria, Rosé section | own drinks PDF: three Pinot Noir under ROSÉ, prices equal the record | agrees; the venue files them so | none |
  | Wellington Kebab Grill `extras` / `sauces` | own site has no menu; its ordering page (`easyeats.kiwi/store/wellingtonkebabgrill`) is an empty JavaScript shell | 🎯 NOT READ. Still the owner's: the in-store card (earlier note) is generic | none |
  | Sprig & Fern Tawa GF toast +$2 vs $6 | not in this direction (no source recorded) | 🎯 still needs a photo | none |

  ⏳ **Left, and why this stays `[ ]`:** (1) Wellington Kebab Grill's
  extras and sauces: the menu is loaded by script from a third-party
  ordering platform, so reading it needs a browser or a photo of the
  QR-menu; (2) Sprig & Fern Tawa's GF toast: a photo. Also a gap found on
  the way: the eleven pages sit under each venue's `intake/menus/<venue>/web/`
  (the backup's tree), but their fingerprints are in
  `menu-web-sources.json`, not `menu-sources.json` (whose `--rebuild` would
  delete a web row), so `backup_intake.py` must read that file's `sha256`
  rows too before they are backed up.

  📌 **Re-read 2026-12-05 (queue run worker, session 1523cc47): Wellington
  Kebab Grill read, no site data changed; the `backup_intake.py` gap was
  already closed.**

  **How it was read.** `easyeats.kiwi/store/wellingtonkebabgrill` rendered in
  a headless browser shows only the venue header and "Sorry we are currently
  closed. Please check back soon or pre-order for later!": no menu paints
  while the shop is closed. The page's own script fills its menu from two
  anonymous read calls to the platform (`get-business`, then `get-menu`);
  those were made directly (read only: no login, cart or order) and both
  responses are fingerprinted in `data/intake/menu-web-sources.json`
  (`wellington-kebab-grill-easyeats-get-business`, `…-get-menu`; fetched
  2026-12-05T16:22Z; the menu payload's own `updatedOn` is 2026-11-28T04:04Z).
  Raw bytes are in the primary checkout's gitignored
  `intake/menus/Wellington Kebab Grill/web/`.

  **What the online menu attaches, by category** (sauces: pick 1 to 3, free,
  "No Sauce" is one of the options; extras: pick 0 to 5, one of each):

  | Online category (dishes) | Sauces | Extras | Record today |
  |---|---|---|---|
  | Shawarma Box (3) | yes | yes | no group |
  | Kebabs (7) | yes | yes | sauces, extras |
  | Mixed Kebabs (6) | yes | yes | sauces, extras |
  | Gyrus Kebabs (3) | 2 yes, Mixed Gyrus none | 2 yes | sauces, extras |
  | Iskenders (7; 2 shish switched off) | 5 yes | **Falafel only** | sauces, extras |
  | Pita Breads (6) | yes | **no** | no group |
  | Salads (9; 2 shish switched off) | yes | yes | sauces, extras |
  | Meat On Chips (3) | yes | yes | no group |
  | Snacks: Loaded Chips | yes (toppings max 2) | no | no group |

  Online extras are Extra Meat $7, Extra Cheese $1, Extra Falafel (1 pce)
  $2.50, Extra Muciver (1 pce) $2.50, Extra Halloumi Cheese $2.50, Add
  Jalapeno $1, Extra Olives $1. The record's counter prices are $6, $1.50,
  $3, $3, $3 and has no jalapeno or olives. The online sauce list has no
  Tahini and a "No Sauce" option; the cap of 3 matches.

  | Row | Verdict | Change |
  |---|---|---|
  | `extras` / `sauces` too wide on Iskender and Salad | 🎯 owner. The online menu is the venue's own statement, but only for the online channel, and it conflicts with the counter boards (which name sauce on neither Iskender nor Salad; the online menu gives both sauces). It is also uneven inside itself: extras on one Iskender and not its four siblings, and Mixed Gyrus with no groups at all, which reads as setup slips rather than rules. Its extras prices differ from the counter's, so it is a different configuration, and an add-on option has no per-channel price or attachment to record it in | none |
  | 🔎 New, not in the original list: sauces are attached on **fewer** dishes than the venue says | The counter boards name sauce on Shawarmama box, Greek pita, Turkish pita and Meat on chips, and the online menu attaches sauces to the same four (and Loaded Chips). Two independent sources agree, and the record gives those sections no `sauces` group. Not changed here: it widens the picker, and the ruling asked about narrowing | none; ready to apply on the owner's word |
  | Extras not offered online on Iskender (except Falafel), Greek pita, Turkish pita | 🎯 owner. Evidence from one channel only; the counter card is generic | none |

  ✅ **`backup_intake.py` gap: already done, nothing to fix.** Commit
  `b5727f94` ("tools: backup reads menu-web-sources.json, and parses snapshot
  paths with spaces", 2026-10-17, on `main`) made the backup's selection read
  that file's `sha256` rows (`WEB_RECORD`), with a self-test case; it also
  fixed the snapshot-path parser, which had skipped every venue folder with a
  space in its name. The two new snapshots sit under the same `web/` folder, so
  that rule covers them.

  ⏳ **Still the owner's:** which of the rows above to apply to the counter
  record, and whether a per-channel add-on attachment is wanted at all (the
  data model has `priceChannels` for dish prices only). Sprig & Fern Tawa's
  GF toast still needs a photo. This item stays open on those.
