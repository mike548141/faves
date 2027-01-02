- [ ] 🚩 **Every chain we hold should carry all its Wellington-region
      branches** `[L][content]` — owner-directed 2026-08-16: *"Many of the
      restaurants are chains or at least have multiple branches/locations. Where
      that is true lets ensure that we at least have all their locations in the
      Wellington region added to Faves."* This is a standing instruction, not a
      one-off: a chain added later arrives with the same obligation.
      ⚠️ **The "5 records / 22 branches" figure this item used to carry was
      wrong, and wrong in the direction that hides work.** Re-derived
      2026-08-16 across all 55 records: **12** records carry a `locations`
      array, holding **29** branches — 19 with hours, 26 with a pin. The
      earlier count saw only the five *multi*-branch records (McDonald's 5,
      Subway 5, TJ Katsu 7, Sushi Bi 3, Pandan 2 = 22) and silently dropped
      every record whose `locations` array holds exactly **one** entry. Those
      seven are the point of this item, not a rounding error:
      **BurgerFuel, Gong Cha, Hell Pizza, Kaffee Eis, Noodle Canteen, Pizza
      Hut** and Sprig + Fern Tawa. Six of the seven are national chains with
      several Wellington-region branches each, all sitting in the corpus today
      as a single site. So the sweep is **eight chains, not two**, and the
      hidden six are the ones nothing has ever looked at. The five Sprig + Fern
      taverns remain separate records rather than branches, per the split that
      landed with ADR 0051.
      🔎 **The lesson is the measurement, not the number.** A count derived from
      "records with more than one branch" answers a different question from
      "records that are a chain", and reads identically in prose. Derive this
      one from `len(locations) >= 1` and re-derive it rather than quoting it —
      the same trap this file's `stub` count fell into three times.
      **What has to be true for each branch, or it is worse than absent:**
      `address`, `lat`/`lng` (geocoded from the address with the OSM tool —
      never invented; a wrong pin beats no pin only in the sense that both are
      bad), `phone`, and `hours` — the last because
      [ADR 0054](../../decisions/0054-the-branch-offered-first-is-the-nearest-open-one.md)
      now picks the branch that leads a card by *"nearest, and open"*, so a
      branch with no hours can never lead on merit. Adding branches without
      hours makes that rule weaker, not stronger.
      🔎 **Sequence this after the hours gap below, not before it.** Ten
      branches already lack hours; going wide before going deep multiplies the
      hole rather than filling it. And note the count matters to the UI: past
      five branches a venue needs the two-step "Show all" again (ADR 0054's
      `NEAR_BRANCH_LIMIT`), so a chain going from 5 to 9 changes how its card
      behaves — worth re-checking `branch_check.mjs` against whichever venue
      grows the most.
      ✅ **First pass done 2026-08-16** (`9cae14e`) — **18 branches added across
      three chains, every one with address, phone AND hours.** BurgerFuel 1→4,
      **Hell Pizza 1→14**, Kaffee Eis 1→3.
      🔎 **The sequencing rule was read as "no branches without hours", not "no
      branches"** — a branch added *with* hours strictly improves the ratio ADR
      0054 depends on, so a blocked chain does not block a readable one. Three
      chains were left at 1 branch under exactly that rule: **Gong Cha**
      (addresses and phones exist first-party, no hours anywhere on the site),
      **Noodle Canteen** (only a chain-wide blurb, which demonstrably disagrees
      with the Johnsonville hours we already hold — so it is wrong per-branch,
      not merely coarse) and **Pizza Hut** (no static store directory; same class
      as McDonald's).
      🚩 **Hell Pizza is now the corpus's largest chain and the first venue where
      "Show all" hides nine branches.** `branch_check.mjs` now drives it by
      default — its fixture comment had claimed tj-katsu was "the only venue left
      that still needs the second step", true when written and false the moment a
      chain grew, with nothing to say so. 33 assertions across three venues.
      ⚠️ **Two source claims were checked rather than trusted.** BurgerFuel's site
      renders "Temporarily Closed" on every Wellington store — it is a Webflow
      `w-condition-invisible` field, hidden by the site's own CSS, that markdown
      conversion flattened into visible text; it appears identically on a store
      verified in person the day before. And past-midnight hours use the existing
      **null-close** convention (ADR 0006), already used by `pizza-hut` and
      `sprig-and-fern-tawa` with test coverage, rather than a new one.
      🔎 **Hell Pizza's hours came from its own JSON API**, found by reading the
      site's `config.js`/`hell_api_service.js` when the store finder turned out to
      be a JS SPA needing a click. That is the same wall McDonald's and Subway
      present — and the lesson is that it is worth one look at what the SPA itself
      calls before declaring a chain unreadable.
      **Still open:** the three refused chains, and the rest of the region for the
      chains already in. Claim released.

  📌 **Claimed 2026-10-02 05:15 UTC (`faves-77`): the chains already held
  (not McDonald's or Subway, which are `130`'s), worker in a worktree.**

  ✅ **Sweep of the chains already held, 2026-10-02 (`faves-77` worker).**
  Every branch added has address, OSM-geocoded pin, phone and hours from the
  chain's own site or the API that site itself calls. Per chain, before to
  after:
  - Pizza Hut 1 to 15: its find-a-hut SPA calls the phdvasia API (client id
    and headers are in the page's own network traffic); store list plus
    carry-out opening hours, converted from UTC. Johnsonville's stored hours
    matched the API exactly. Refused: Wainuiomata (phone "04 428 01256" has an
    extra digit, unusable).
  - BurgerFuel 4 to 9: own store pages (Hataitai, Kāpiti Coast, Lower Hutt,
    Porirua, Upper Hutt). "Temporarily Closed" is the hidden Webflow tag again.
    Hataitai and Kāpiti pins are OSM's BurgerFuel shop node, as the street
    address alone gave only a street centroid.
  - Gong Cha 1 to 3: own store-locator JSON (Lambton Quay, Queensgate; the
    hours are in each store's detail panel). Queensgate pin is the mall's OSM
    node (address is the mall's corner). Refused: North City, Porirua, which
    lists no phone.
  - Hell Pizza 14 to 15: own API, Masterton (Wairarapa). Wellington region
    store list matches the 14 we held.
  - Noodle Canteen stays 1: 8 Wellington-region stores listed on its own site,
    but no per-store hours anywhere (only the chain-wide blurb, already shown
    wrong for Johnsonville). Refused: Paraparaumu, Upper Hutt, Porirua,
    Wainuiomata, Wellington City (Courtenay Place), Masterton, Lower Hutt.
  - Unchanged, own site lists exactly what we hold: Kaffee Eis (3), Pandan
    (2), Sushi Bi (3), TJ Katsu (7). Single-site records checked and found
    to be independents: Babaili, Abrakebabra, Crepes A Go Go, Satay Kingdom,
    Dragonfly, The Catch.
  Pizza Hut Paraparaumu: OSM puts 109 Kāpiti Road about 500 m from the
  chain's own coordinate; OSM house-level kept per the geocoding rule.
  Pizza Hut Te Aro: the chain's own coordinate was 570 m out; OSM agreed
  with its Courtenay Place shop node.

  ✅ **Merged 2026-10-02 (`faves-77`, PR #96, CI 8 of 8;** merged with
  `main` once, summaries regenerated, `branch_check` 147/0 on the merged
  tree). Orchestrator re-ran `audit_coords.py` over the merged corpus: every
  added branch that geocodes reads `fine` at house level; five added pins
  (BurgerFuel Hataitai, Kāpiti Coast and Upper Hutt, Gong Cha Queensgate,
  Pizza Hut Karori) are `no-geocode`. Their addresses do not geocode, so
  they rest on OSM's own shop or mall node, not on the address.
  **Still open, so the bracket goes back to `[ ]`:** Noodle Canteen's seven
  other stores (its site publishes no per-store hours); Pizza Hut
  Wainuiomata (the listed phone has an extra digit); Gong Cha North City
  (no phone); McDonald's and Subway (`130`).
  🔎 **Checked and left (orchestrator, same day):** the worker reported
  Sushi Bi's site showing Woodward Street open Saturday 10:30–5:00, where we
  hold it closed. The site says both: that store's block reads "Saturday,
  10:30 to 5:00pm", and the page's own Opening Hours footer reads "Saturday:
  temporally closed". With the source contradicting itself, the record stays
  closed; an in-person look or the owner settles it.
  📌 **Claim released.**

  🔎 **Re-read 2026-12-27 (work run `6440e5aa`): the McDonald's and Subway half
  points at an item that has closed.** This item parks both chains on `130`, and
  `130` finished on 2026-10-17: every Subway branch we hold now has hours, and
  three of McDonald's six. It never set out to add branches. So the rest of the
  region for those two chains is owed here, by the standing instruction above, and
  nothing on the board said so.
  - **We hold** 5 Subway and 6 McDonald's branches. OpenStreetMap, read
    2026-12-27, lists **27 Subways and 16 McDonald's** in the region. It is
    kept by volunteers, so it is a guide, not the chains' own count. It cannot
    supply the branches by itself: a street and number on 10 of 27 and 6 of 16,
    and hours on 8 and 6.

  **Re-checked 2026-12-27 (work run `6440e5aa`):** the question below used to say his
  word on hours might simply stretch to this. It does not:
  [ADR 0161](../../decisions/0161-google-maps-is-a-source-for-opening-hours-on-two-chains.md)
  makes a Maps reading speak for opening hours only, *"Not phone, not
  address"*. So a yes also needs a new ADR.

  ✅ **Answered 2027-01-02 (session `6440e5aa`): he picked "Yes, plus Noodle
  Canteen"**, from options a session wrote. Google Maps, read-only, in his signed-in
  Chrome, for the addresses and hours of the missing McDonald's, Subway and Noodle
  Canteen shops. It widens ADR 0161 (hours only), so the build starts with a new
  record, and `validate.py`'s method rule follows it. **Ready to build, `[M]`.**

  **The question as put.** May Claude use Google Maps, in his signed-in Chrome and
  only reading, to find the McDonald's and Subway shops we are missing, and
  take their address and hours from there (the pin from OSM as usual)?
  - **Yes, both chains.** The nearest shop really is the nearest. Cost: a long
    read-only browser job, and the app says where the details came from.
  - **Yes, and Noodle Canteen's seven other shops too** (recommended). Its own
    site gives no hours per shop, so it is stuck the same way.
  - **Addresses only, from OSM.** No browser. Most shops would have no hours, so
    the app could not say they are open.
  - **Leave it.** The app keeps sending people to a further shop.

  What he has picked before, each from options: Google Maps for these two
  chains' hours (2026-10-02, session `6716bbef`), for closures (2026-10-03, same
  session), and a read-only session in his Chrome for the ten branches then held
  (2026-10-16, session `c3550459`).
