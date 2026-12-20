- [ ] **Choose a locale, not "metric or imperial"** `[M][design][ux]` —
      owner-raised 2026-12-05 (work run `1523cc47`'s close). Nothing built.


  **The ask (owner, spelling corrected):** *"From this and past sessions where
  we discuss units of measure like temp, length, volume etc we get in long
  discussions about for the US or GB they use a bit of metric here and a bit
  of imperial (or whatever) there for use cases like drink size, or oven
  temperatures. This tells me we probably have something wrong in the design
  thinking that you keep stumbling over this and ask me very similar
  questions dozens of times. We want to make it easy for the user to use the
  app (configure their preferences), to understand the menu/recipe, and to
  use the app to order or cook it. Do we need to use a locale selection
  rather than metric vs imperial in the app settings and then a locale uses
  whatever is the typical selection of standards of that locale. i.e.
  Language and locale. Put it on the board."*

  **What exists on 2026-12-05 (read from the tree):**
  - Three separate localisation settings, language, units and currency
    (`site/js/settings.js`), each with a **Local** option that follows the
    device's country (`site/js/locale.js`, `deviceCountry`).
  - For units, Local already resolves to a **per-kind usage table** (ADR
    0087: `distance`, `oven`, `cooking`), so GB is miles on the road and °C
    in the oven. But the explicit choices are only two words, *Metric* and
    *US customary* (`UNIT_OPTIONS` in `site/js/units.js`); "UK is something
    Local does, never a choice". A reader cannot pick a country's
    conventions, only one of two pure tables.
  - Each new kind of measure has been decided feature by feature, not once
    per locale.

  **The evidence that the design question is real: the same question, asked
  per feature.**
  - 18d: GB miles with a °C oven ([`030`](030-18d-units-resolve-as-region-usage-not-one-word.md)).
  - GB imperial rewrote ovens to °F ([`020`](020-gb-imperial-rewrites-oven-temperatures-to-f.md)).
  - 18e: whether GB gets cups (asked 2026-12-05; kept metric).
  - 18f: converted figure beside or instead; café cups like `8oz` as a size
    name; the US bracket on 96 drinks volumes (asked 2026-12-05; kept).
  - 17h: tin sizes in inches for a US reader.

  **What the item has to settle (the design, an ADR superseding the parts of
  ADR 0029 and ADR 0087 it changes):**
  - A locale (a region, beside the language) as the thing a reader picks or
    Local resolves, carrying that region's typical usage for **every** kind
    of measure Faves shows: road distance, oven, recipe weight and volume,
    drinks and cup sizes, lengths and tins, and anything later.
  - Whether a reader can still override one kind (a British reader who wants
    °F), and how that reads in Settings without becoming a matrix.
  - How the existing stored words (`metric`, `imperial`, `local`) migrate,
    through backup, import and sync, without a reader's choice changing.
  - The rule for a NEW kind of measure: one row per locale in one table,
    decided there once, so a feature build stops asking it.

  Related: ADR 0029, 0087, 0170, 0172, 0173, 0174, 0176; currency's Local
  (ADR 0045) is the same pattern already.

  ## 📐 Proposal, 2026-12-20 (work run `505cd8cd`) — for the owner to rule on

  Read from the tree the same day (survey by a Sonnet agent, spot-checked:
  `site/js/locale.js` `REGION_USAGE`, `site/js/units.js` `UNIT_OPTIONS` and
  `unitUsage`, `site/js/settings.js` sanitiser and `resolveLocals`). Nothing is
  built; the ADR is written when he rules.

  **The finding: the design is already a locale table, but the reader cannot
  pick a row of it.** Since ADR 0087, Local resolves the device's country to a
  per-kind row (`REGION_USAGE`: GB is miles, °C oven, metric cooking; US is
  imperial throughout; everyone else, and no signal, is metric), and every
  converter reads that row, never the stored word (`settings.get().units` is
  always a table). The explicit choices, though, are two pure rows, *Metric*
  and *US customary*, so a reader whose country is guessed wrong, or who wants
  another country's conventions, has no way to say so (ADR 0087 named this
  cost). And the table has only the kinds a feature happened to add
  (`distance`, `oven`, `cooking`; drinks sizes, tins and menu inches ride on
  `cooking`), so each new feature asks the owner the per-country question
  again. That is the stumbling he describes.

  **Recommended design:**
  1. **The reader picks a region for measures, not a system.** Settings →
     *Language & units* keeps three choices: Language, **Region** (replacing
     Units) and Currency. Region offers *Local — match where I am* (the
     default, as now), then one entry per row of the table, each named by
     place and saying what it changes: *New Zealand, Australia and most of the
     world (km, °C, grams)*, *United Kingdom (miles, °C, grams)*, *United
     States (miles, °F, cups)*. The British row is offered by its country's
     name, never as "imperial", which is the trap ADR 0087 avoided by not
     offering it at all.
  2. **One table decides every kind, and a new kind is a new column filled
     for every row in the same change.** `REGION_USAGE` becomes the single
     place, with a default row; a test fails if any row lacks any column. A
     feature that adds a kind of measure fills its column for each row and
     says why in its ADR; the owner overrules by changing a cell, not by being
     asked feature by feature. This is the process fix his question is about.
  3. **No per-kind override.** A British reader who wants °F picks another
     row. ADR 0087 and 0170 record his "no setting per kind of measure"; this
     keeps it, and the row names say what each one changes, so a mismatch is
     visible rather than a matrix.
  4. **Currency's Local follows the chosen region** instead of the device:
     pick United Kingdom and leave currency on Local, and prices read in GBP.
     A chosen currency still wins. Language stays its own choice (he wrote
     "Language and locale": two things).
  5. **Storage: the same field, a wider vocabulary, no migration.** `units`
     keeps `local`, `metric` and `imperial` with today's meaning (metric is the
     metric row, imperial the US row), and gains region codes (`GB` first). No
     stored value changes, so backup, import and sync need no step.
     `STORE_SCHEMA.settings` goes 1 → 2, because a build that cannot read `GB`
     resets it to `local` and would sync that back (the same reason 0177 and
     0178 bumped). The pause costs nothing extra: every copy written since
     2026-12-20 already pauses builds older than that (`profiles: 2`).
  6. **Rows to start with: the three the table already knows** (metric, GB,
     US). Canada and Ireland stay on the metric row until somebody checks them
     (`020` names both as untested); adding a row later is one line and a test.

  **Rejected:** a list of every country (most rows would be identical and the
  choice would hide the three that differ); keeping *Metric / US customary*
  and adding *UK* as a third word (the word invites the °F mistake); a per-kind
  matrix (his earlier ruling); a second settings field for region beside `units`
  (an older build carries it unread while changing `units`, and the two
  silently disagree).

  🎯 **Owed asks, not put to him yet (headless run):**
  - **A. The design above, as a whole:** region instead of units, one table,
    a new kind decided once per row. Recommended: yes.
  - **B. Per-kind override** (a British reader who wants °F): recommended no,
    as he ruled before; a yes needs its own Settings design.
  - **C. Currency's Local follows the chosen region**: recommended yes.
  - **D. The pause** (`settings: 2`, older builds show "Update Faves"):
    recommended yes; free after tonight's `profiles: 2`.

