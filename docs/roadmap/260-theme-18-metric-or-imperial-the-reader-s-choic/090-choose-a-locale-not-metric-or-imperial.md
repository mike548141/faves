- [~] **Choose a locale, not "metric or imperial"** `[M][design][ux]` —
      owner-raised 2026-12-05 (work run `1523cc47`'s close). Nothing built.

  (claimed 2026-12-20-1432, session 505cd8cd, worktree work-faves-1-1333:
  the design, as a proposed ADR for the owner to rule on; no build)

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
