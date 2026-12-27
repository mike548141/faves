# Architecture

## Shape

A **zero-build, static, installable web app (PWA)**. The `site/`
directory is the complete deployable artifact: hand-written HTML, one
CSS design system, vanilla ES-module JavaScript, and JSON data files.

```
site/
  index.html            app shell (list, filters, global search, picker)
  restaurant.html       menu view (?id=<restaurant-id>)
  css/app.css           design tokens + components (single file)
  js/                   ES modules, one per concern (data, filters, ranking,
                        hours, search, cart, favourites, settings, …) — model
                        split from *-ui.js where a feature has both
  data/index.json       ordered list of restaurant ids (display order; still
                        read by recheckReferences and the no-JS fallback)
  data/summary.json     GENERATED (tools/gen_summaries.mjs) — the home
                        screen's card/ranking/filter fields for every venue,
                        no menu, one dish COUNT (roadmap 510/020)
  data/search-index.json GENERATED — dish identity + search text, grouped
                        ONCE by venue then section (never once per dish);
                        the browser rebuilds search.js's runtime shape from
                        it plus the loaded summaries (rebuildIndex())
  data/restaurants/     <id>.json — one file per restaurant, menu included;
                        fetched only when THAT venue's own page opens
  img/                  icons, photos (lazy-loaded)
  manifest.webmanifest  PWA manifest
  sw.js                 service worker (precache shell + data)
```

## Decisions and rationale

This table is the compact current truth. The fuller deliberation behind
the significant calls — the alternatives weighed and why they lost —
lives as ADRs in [`decisions/`](decisions/); write a new one before
deviating from the architecture.

| Decision | Choice | Why |
|---|---|---|
| Framework | **None** (vanilla) | 7–20 restaurants is trivially small. No toolchain exists on the dev machine (no Node/brew) and none is wanted: nothing to install, nothing to rot, instant onboarding for any future editor (human or AI). Performance ceiling is higher than any framework. |
| Build step | **None** | `site/` is what ships. Removes a whole class of failure. |
| Data | **JSON, one file per restaurant** | Adding a restaurant = add one file + one id in `index.json`. Git is the CMS: history, review, rollback for free. |
| Offline | **Service worker precache** | Menus are small text; precache everything. Whole app works in flight mode / dodgy reception outside the takeaway. |
| Hosting | **Cloudflare Pages** (`lets-eat.myspot.nz`) | Decided 2026-07-07 (ADR 0004); AWS S3 + CloudFront is the host-agnostic fallback. See "Hosting" below. |
| Rendering | **Client-side from JSON** | Two tiny HTML shells + fetch. Precached data makes it instant; no SSG needed at this scale. |
| Repo | **Public** since 2026-08-09 (`a207a15`, Theme 8); site public | A push *is* publication, irreversibly and including git history. The bar on personal data in `site/data/` follows from it; `tools/check_visibility.py` holds this row to what GitHub actually reports. This row said "Private" until 2026-09-08 — a month after the fact, and the one row a reader checks before deciding whether a push can be taken back. |
| Time | **Dated in the data, resolved before the UI** | Prices, menus and venues change; git dates our *edits*, never the world. Optional dated primitives + one pure resolver (`temporal.js`) run in `data.js`, so the app stays time-blind and the dinner-choosing UX is untouched. Decided 2026-08-08 (ADR 0023); atelier PRINCIPLES §9. |

## Hosting

**Cloudflare Pages at `lets-eat.myspot.nz` (decided 2026-07-07, ADR 0004).**
Connects to the GitHub repo (public since 2026-08-09): push to `main` →
deployed (no build command, output dir `site/`); free tier, global CDN,
automatic HTTPS, custom
domain via the existing Cloudflare DNS, per-branch preview URLs. Provisioned as
code — [`tools/deploy.json`](../tools/deploy.json) declares the Pages project,
build config and domain; [`tools/deploy.py`](../tools/deploy.py) reconciles it
idempotently against the Cloudflare API (stdlib only). A **subdomain**, not a
`myspot.nz/lets-eat` path, because a Pages project serves a whole hostname at
root (a path prefix would need a Worker router); the app is already
origin-portable (relative paths, `./`-scoped manifest), so the subdomain needs
no app changes. Runbook: [`docs/DEPLOY.md`](DEPLOY.md).

**Fallback:** a public AWS S3 bucket (cents/month) fronted by CloudFront or
Cloudflare — the PWA's service worker requires HTTPS, so a bare S3 website
endpoint won't do, and a bare bucket has no custom domain or repo integration
(`aws s3 sync site/ …` to deploy). The app is host-agnostic, so the choice is
reversible in an afternoon.

## Data model

**Two stores, cut on rendered / not rendered (ADR 0047).** `site/data/` is a
**payload** — the service worker precaches every venue file, so a field added
there is downloaded by every phone whether a screen reads it or not. It holds
exactly what a screen can show. `data/` at the repo root is the **record** —
never served, never precached, never referenced from `site/` — and holds
everything else, kept forever: superseded prices (`data/history/prices/`),
departed dishes (`data/history/dishes/`), the ownership graph
(`data/ownership.json`, ADR 0046 — with `data/entities/` and `data/people/` the
shape `tools/registry.py` enforces for the first record, not yet directories on
disk), recipe time and serving estimates with their workings
(`data/estimates/`, checked by `tools/recipe_estimates.py`), the provenance and
rights for every photograph the app ships (`data/images/`), rows pulled from the
payload by policy rather than by the shop (`data/withdrawn/`, ADR 0085 — both
checked by `tools/check_records.py`), and the packaged-product store
(`data/products/`, ADR 0090 — labels off the owner's own pantry photographs,
validated by `tools/products.py`, with no screen reading them yet, no eating
event permitted in one, and — since ADR 0115 superseded ADR 0090's rule 1 —
no **coordinate**: where a product was seen may be a venue reference or a shop
name, never a number, and reading GPS at intake is explicitly untouched), and
two records **about the intake material itself** (`data/intake/`): the bursts
read and deliberately not a product (`not-products.json`, shape-checked by
`tools/products.py` and reconciled against the photographs by its `--coverage`
mode) and the name index
of the prior food exports ADR 0090 promised (`name-index.json`, generated by
`tools/intake_index.py` — names and source file only, never a nutrition figure
from those exports). The record
keys on the venue `id` from its own side only, so the payload needs no field to
gain an owner or a history. Before adding a field to a venue file, name the
screen that renders it; `data/README.md` has the full rule and the table of who
writes and checks each store, and `tools/split_data.py --check` proves the two
stores still reconstruct the pre-split corpus.

**A history row is joined to its dish by `sectionId` and `dishId` (ADR 0099),
and to its venue through `formerIds`.** That sentence was true of the documents
and false of the store from the day it was written until 2026-09-08: 226 of 227
rows carried no `dishId` and none carried a `sectionId`, so the join really ran
on the section heading and the dish name — the two things ADR 0051 and ADR 0058
exist to let a shop rename. `split_data.py --check` now prints how many rows are
still joined on the name alone, and fails on a history file no venue read.

Personal data is barred from the payload absolutely. It is permitted in the
record only under ADR 0046's provenance rule — name, email and phone, sourced
either `public-record` or `given`, with `tools/registry.py` erroring on a
record that cannot say which. Home addresses of people and health detail are
excluded from both stores, always.

`site/data/restaurants/<id>.json`:

```jsonc
{
  "id": "kk-malaysian",              // kebab-case, matches filename
  "name": "KK Malaysian",
  "cuisine": ["Malaysian"],          // 1..n, sentence case
  "area": "Te Aro",                  // suburb-level grouping for filters
  "city": "Wellington",
  "address": "Ghuznee St, Wellington",
  "timezone": null,                  // optional IANA zone, e.g. "Europe/London".
                                     //   Absent = the collection's home,
                                     //   Pacific/Auckland. May also sit on a
                                     //   branch. Decides open/closed (ADR 0043)
  "currency": null,                  // optional ISO 4217, e.g. "GBP". Absent =
                                     //   NZD. Venue-level: one menu, one currency
                                     //   (hemisphere is DERIVED from lat, never stored)
  "language": null,                  // optional BCP-47 tag the record's own
                                     //   name/desc/section strings are written in,
                                     //   e.g. "th-Latn". Absent = "en-NZ" (ADR 0044)
  "formerIds": [],                   // optional: ids this record used to have.
                                     //   MUST agree with site/js/renames.js — an
                                     //   old shared link resolves through it
  "lat": -41.29310,                  // optional decimal degrees (WGS84); both or neither
  "lng": 174.77551,                  // feeds the native-maps handoff + (later) distance sort
  "phone": "+64 4 ...",              // tel: link for ordering. String or null
                                     //   only — unlike `price`, `phone` and
                                     //   `address` do NOT take a dated series
                                     //   (checked: validate.py rejects it)
  "lifecycle": {                     // REQUIRED. The venue's dated life (ADR 0023)
    "opened": null,                  //   world time: business started; absent = unknown
    "added": "2026-07-06",           //   record time: entered Faves (required)
    "events": [                      //   0..n dated transitions, oldest first
      { "type": "closed-temporarily", "date": "2026-06-01",
        "until": "2026-09-01", "note": "kitchen refit" },
      { "type": "reopened", "date": "2026-09-03" }
    ]
  },
  "website": null,                   // or URL (the venue's own site)
  "ordering": [                      // 0..n online-order links (link out, never build)
    { "platform": "Uber Eats", "url": "https://..." },
    { "platform": "ResDiary", "url": "https://...",   // optional `kind`; the only legal
      "kind": "booking" }                              //   value is "booking" (ADR 0165)
  ],
  "orderMode": ["dine-in", "takeaway", "delivery"],  // the DOORS this venue opens;
                                     //   (`services` until 2026-10-02, roadmap 010);
                                     //   "delivery" added 2026-09-09 (ADR 0117).
                                     //   Declared, never derived from `ordering`
                                     //   or from a dish's `prices.delivery`
  "hours": null,                     // null, or a full week (see below)
  "locations": [                     // OPTIONAL: for a venue with several branches
    { "label": "Courtenay Place",    //   sharing this name/menu (see "Multi-location"
      "id": "courtenay-place",       //   below + ADR 0011). REQUIRED identity, seeded
      "address": "…", "lat": -41.29, //   from the label once (ADR 0103) — the label and
      "lng": 174.78, "phone": "…",   //   the array POSITION are both mutable. When
      "hours": { /* week */ },       //   present, the branches carry address/lat/lng/
      "timezone": null,              //   phone/hours — those five must then be ABSENT
      "detailsVerified": null,       //   at the top level. `timezone`, `detailsVerified`
      "detailsVerifiedBy": null,     //   and `detailsVerifiedBy` are DIFFERENT: legal at
      "lifecycle": {                 //   both levels, branch winning, top level the
        "events": [ … ] } }          //   default (ADR 0043; per-branch provenance).
  ],                                 //   `lifecycle` (optional, ADR 0132): the venue's
                                     //   block one level down, `added` optional — one
                                     //   branch shut while the others trade. The venue's
                                     //   closure is the floor; never on a sole branch.
                                     //   `address` may instead be EXACTLY
                                     //   {"anywhere": true} — the public branch of a
                                     //   recipe collection that matches every place
                                     //   (ADR 0155): no lat/lng/phone with it

  "image": null,                     // optional self-hosted card photo, e.g. "img/kk/hero.jpg"
  "alt": null,                       // required when image is set (a11y)
  "vibe": ["quick-eats", "byo"],    // CLOSED vocabulary — site/js/vibes.js (ADR 0084)
  "picks": ["Char kway teow"],       // "our picks" — a dish name or a dishId; must
                                     //   resolve to EXACTLY one dish (ADR 0051)
  "priceBand": null,                 // optional curated "$"|"$$"|"$$$" — overrides the
  "pricePerPerson": null,            // median (price.js) when it misleads; figure optional
  "verified": null,                  // ISO date the MENU was last read, e.g. "2026-07-10"
  "verifiedBy": null,                // HOW it was read — closed set, see "Derivation" below.
                                     //   Required alongside `verified` on any NEW reading.
                                     //   Together these decide the "needs a refresh"
                                     //   caveat: first-party method + under 12 months
                                     //   old = no caveat (ADR 0036).
  "detailsVerified": null,           // ISO date the venue's DETAILS — phone, address,
  "detailsVerifiedBy": null,         //   opening hours — were last checked, and how.
                                     //   Same closed method set. Optional and usually
                                     //   absent: `verified` above dates the menu and
                                     //   says nothing about the hours printed beside
                                     //   it, so the menu screen only claims these were
                                     //   checked when this pair says so (ADR 0037).
                                     //   Unlike `verified`, a date here without a
                                     //   method is an ERROR — no legacy corpus.
                                     //   ALSO valid on a branch, which wins; here it
                                     //   is then the default for branches that omit
                                     //   it (per-branch provenance, below).
  "rating": null,                    // optional curated household rating, integer 1..5 (ours,
                                     //   static). Distinct from device-local personal ratings.
  "status": "stub",                  // stub | menu-complete | verified
  "addOnGroups": [                   // OPTIONAL: priced extras, defined ONCE per
    { "id": "sauces",                //   venue and named by id from a section or a
      "name": "Our sauces",          //   dish (ADR 0048) — see "Add-ons" below
      "kind": "adds",                //   OPTIONAL: "adds" (absent = adds) | "selects"
                                     //   — a variant ladder, see "Add-ons" (ADR 0130)
      "select": "many",              //   "one" | "many" ("adds" only)
      "required": true,              //   OPTIONAL, true only: the menu makes this
                                     //   choice compulsory ("choice of…"). pick-one
                                     //   "adds" groups only (ADR 0156)
      "mustSee": true,               //   OPTIONAL, true only: pressing Add on the dish
                                     //   OPENS this picker (ADR 0159). Not on a
                                     //   "selects" group (always must-see) or a
                                     //   "required" one (Add already waits)
      "min": 2,                      //   OPTIONAL, "many" only, integer >= 1: the fewest
                                     //   picks the reader must make; exactly N is
                                     //   min == max. Add waits (ADR 0163)
      "max": 3,                      //   optional cap, "many" only, <= option count
      "included": 1,                 //   OPTIONAL with extraPrice, "many" only: picks
      "extraPrice": 4,               //   covered before a fee; each pick beyond costs
                                     //   extraPrice. Options must be free (ADR 0163)
      "replaces": "milk bun",        //   OPTIONAL, pick-one "adds" only: what this swap
                                     //   takes the place of, in the MENU's words —
                                     //   a noun phrase; the app says "instead of the
                                     //   …". The dish (or its section note) must
                                     //   state it. Naming only (ADR 0168)
      "price": 0,                    //   optional group default for its options
      "options": [                   //   1..n. tags is REQUIRED on every option and
        { "name": "Satay",           //   may be [] ("not stated"); a price must
          "id": "satay",             //   REQUIRED, immutable, unique in the GROUP —
                                     //   the order line keys on it (ADR 0126)
          "price": 2.5,              //   resolve from the option or its group, and
          "tags": ["contains-peanuts"] }
      ] }                            //   is NEVER null — free is written as 0
  ],
  "menus": [                           // ONLY where branches serve different menus
                                       //   (ADR 0180). Absent = one menu, everywhere.
    { "id": "restaurant", "name": "Restaurant", "branches": ["allen-street"] },
    { "id": "food-truck", "name": "Food truck", "branches": ["food-truck"],
      "verified": "2026-11-14", "verifiedBy": "in-store" }
                                       // The FIRST menu's reading is the venue's; any
                                       //   other states its own, null included.
  ],                                   // No venue ships this yet.
  "menu": [                            // EVERY section of EVERY menu, in one list.
    {
      "section": "Noodles",
      "menu": "restaurant",            // which of `menus`; required with them,
                                       //   refused without.
      "sectionId": "noodles",        // REQUIRED, immutable, unique in the venue.
                                     //   The anchor `#section-<id>` comes from
                                     //   THIS, never from the heading, so a
                                     //   rename no longer breaks every link to
                                     //   the section (ADR 0058). Seeded once by
                                     //   tools/seed_section_ids.py; after that,
                                     //   never rewritten
      "note": null,                  // optional subtext under the heading: the
                                     //   qualifier the venue prints beside it
                                     //   ("served till 2pm"). NEVER inside the
                                     //   name — the name is also the jump-nav
                                     //   chip (ADR 0057). Prose, because the
                                     //   machine-readable window is `served`
                                     //   below; prose is still right for a
                                     //   qualifier that isn't a timetable
                                     //   ("12 and under")
      "translations": {},            // optional: {field: {bcp47: text}} on the SECTION
                                     //   too — a heading is read before any dish
                                     //   under it (ADR 0044)
      "served": null,                // optional: the hours of the day this section
                                     //   is actually served (ROADMAP 28c). EXACTLY
                                     //   a venue's `hours` shape — all 7 day keys,
                                     //   each [[open, close], …] in "HH:MM", [] =
                                     //   not served that day — so hours.js's week
                                     //   reasoning applies unchanged. One extension:
                                     //   `open` may be NULL, "from opening", the
                                     //   mirror of the null close `hours` already
                                     //   allows; a menu that says "served till 2pm"
                                     //   states no start, and writing one would be
                                     //   inventing evidence. A close BEFORE its open
                                     //   means the next day here too (ADR 0094) —
                                     //   one engine, one dialect.
                                     //   IT ANNOTATES, IT NEVER FILTERS — unlike
                                     //   `available`, an out-of-window section is
                                     //   still rendered, still readable and still
                                     //   reachable by `#section-<id>`; it just
                                     //   gains a quiet "not served right now ·
                                     //   next served …" marker. Filtering would
                                     //   change the menu under a reader mid-session
                                     //   (`available` resolves once per DAY, this
                                     //   would resolve per minute), hide the fact
                                     //   that the venue has the menu at all, and
                                     //   make a shared deep link 404 as a function
                                     //   of the clock. Section-only: a per-dish
                                     //   window is rejected until a menu needs one
      "available": null,             // optional window/season for a WHOLE section
      "addOns": [],                  // optional add-on group ids, offered on every
                                     //   dish in this section (ADR 0048)
      "addOnsOnly": false,           // optional: these rows are offered as add-ons,
                                     //   so don't print the section too (ADR 0049).
                                     //   The rows STAY — old hearts/links resolve;
                                     //   validate.py requires every one of them to
                                     //   be reachable as an option first
      "items": [
        {
          "name": "Char kway teow",
          "dishId": "char-kway-teow", // REQUIRED. The dish's IDENTITY (ADR 0051) —
                                     //   anchors, hearts, ratings, picks and order
                                     //   lines all key on it. Seeded ONCE from
                                     //   slug(name) — run tools/seed_dish_ids.py —
                                     //   and then IMMUTABLE: a rename changes the
                                     //   name and leaves this alone, which is what
                                     //   carries links, hearts, ratings and price
                                     //   history across it. Never recompute it from
                                     //   a name; that is the bug this field exists
                                     //   to prevent. Unique within the record.
          "formerIds": [],           // optional: ids this dish used to have, for the
                                     //   rarer case where the id itself had to move.
                                     //   A live id always wins over another dish's
                                     //   former one (ADR 0051)
          "code": null,              // optional: the venue's own order number ("14"), if it takes orders by number
          "desc": "Flat rice noodles wok-fried with egg, bean sprouts and soy.",
          "price": 18.5,             // NZD **at the counter**; null if market/varies.
                                     //   May instead be a dated series — see "Time"
          "minQty": 3,               // optional, integer >= 2: the least the venue will
                                     //   take ("minimum order 3"). The sheet's stepper
                                     //   starts there and won't stop short of it; the
                                     //   row says "Minimum 3". Only where the menu
                                     //   prints it; ADR 0166
          "unit": "each",            // optional: what `price` is FOR, from a closed set:
                                     //   "each" | "per person" | "per 100 g". Shown
                                     //   beside the price. Never inferred; needs a
                                     //   price. "per 100 g" is WEIGHED: its line is
                                     //   not in the total, and carries no minQty
          "measure": "name",         // optional: what a measure in this dish's own text
                                     //   IS where the default reading is wrong
                                     //   (ADR 0173): "name" = the measure is the dish's
                                     //   name (Quarter Pounder), so its NAME is never
                                     //   converted for a reader; "fluid" = a bare `oz`
                                     //   here is a fluid ounce (a cup), not the weight
                                     //   ounce. Read by menu.js at render; never on a recipe
          "prices": {                // optional: the same dish through another door
            "delivery": 24           //   (ADR 0089). Every key must be declared in the
          },                         //   venue's `priceChannels`, and `price` must exist
          "available": null,         // optional: on the menu only in this window/season
          "revisions": [],           // optional: dated log of what changed about the dish
          "needs": [                 // optional: what we know we DON'T know about it
            { "what": "price",       //   closed set — see "What we still owe a dish"
              "note": "The label sat behind the cabinet frame.",  // optional, why
              "since": "2026-08-07" }                             // optional, record time
          ],
          "tags": ["spicy-1"],       // see tag vocabulary
          "trace": ["contains-nuts"], // optional: "may contain" — allergen tags the
                                     //   source says MAY be present, never a tag
                                     //   (ADR 0136). Needs `traceSource`; never
                                     //   overlaps `tags` (present wins)
          "traceSource": "Example label", // who said "may contain"; shown in the tip
          "image": null,             // optional self-hosted dish photo (lazy-loaded)
          "alt": null,               // required when image is set
          "rating": null,            // optional curated household rating, integer 1..5 (ours)
          "goesWith": ["Roti"],      // optional pairings: dish names, or "id#Dish" cross-record
          "addOns": ["sauces"],      // optional add-on group ids for THIS dish, on
                                     //   top of any its section names (ADR 0048)
          "attribution": null,       // optional: whose recipe this is, for a dish that
                                     //   carries one (37e). Free prose, shown on the
                                     //   recipe page. The ONE place a family name may
                                     //   appear in the payload — owner-approved
                                     //   exception 1, see CLAUDE.md
          "attributionUrl": null,    // optional: https link to the recipe as its source
                                     //   published it online; links the credit, so
                                     //   it needs an attribution (owner, 2026-09-28)
          "translations": {}         // optional: {field: {bcp47: text}} (ADR 0044). The
                                     //   field must be one the record actually has, so
                                     //   a translation can never invent a dish
        }
      ]
    }
  ]
}
```

### Cook at Home (recipes) — `kind: "recipes"`

The one non-venue record type. A single collection,
`site/data/restaurants/cook-at-home.json`, holds home recipes so "cook
tonight" sits in the same list (and the "pick for us" shuffle) as the <!-- datescan:allow: product vocabulary — "open tonight" is the question this app answers, not a dated claim -->
takeaways. It reuses the restaurant shape with a `kind` discriminator:

- `kind`: `"venue"` (default when absent) or `"recipes"`.
- For `"recipes"`, the venue-only fields relax: `area`/`city`/`address`
  may be `null`, `orderMode` is an empty list (a recipe is neither
  dine-in nor takeaway), and there is no contact/order card.
- **That relaxation is declared, not scattered (ADR 0065).**
  `site/js/kinds.js` is the one table saying what each `kind` has and can
  do — `hasLocation`, `hasHours`, `hasPrices`, `canOrder`, `canReport`,
  `hasFreshness`, `inFacets`, `pinnedFirst`, `hasContactCard`,
  `itemsHaveRecipeFields`, `itemPage` — plus the words the kind supplies
  for itself. Every screen asks it (`kindOf(r).hasHours`) rather than
  testing the discriminator, so `"recipes"` appears as a literal in that
  module alone. A capability goes in only when a call site reads it, and
  never derived from whether a field happens to be present: an unrecorded
  fact and an absent capability are different things. The one identity
  question left, `isRecipeKind()`, exists because that answer is
  **persisted** in hearts, ratings and share URLs.
- Each menu item may carry recipe fields, all optional:
  - `serves`: integer (shown where a dish price would be).
  - `time`: string, e.g. `"40 min"`.
  - `ingredients`: list whose entries are EITHER a plain string (one ungrouped
    line) OR a group `{ component, items: [string, …] }` (ADR 0070). Read every
    consumer through `ingredients.js` — the line's tick KEY is
    `"<component>: <text>"` for a grouped line and the bare text otherwise, and
    the component is part of the identity, not decoration. A quantity is parsed
    out of the string at RENDER time for scaling (ADR 0076); nothing about a
    quantity is stored.
    **A line may also be an object** (ADR 0138, 22e step 4), top level or as
    a group item: `{ text, tags?, trace?, traceSource?, note?, noteSource? }`.
    `text` is what shows, scales and keys the tick, exactly as the string did.
    A line with `tags` is a **part**: `data.js` composes the dish's tags from
    its own plus its parts' through `addons.js` `composeTags` (allergens union,
    diet claims intersect; an untagged part is unknown). The dish's served
    `tags` are the composed set, its own kept as `ownTags`, a part's trace as
    `partTrace`. `note` opens from an ⓘ on the line; `noteSource` is `owner` ·
    `publisher` · `inferred`, and an inferred note says "Our suggestion" on
    screen. `validate.py` refuses a dish diet claim that a part does not state,
    so composition never drops a claim silently. The tagger never reads a
    part's words (they would put its allergens on the whole dish).
  - `steps`: list of strings (the method, rendered as an ordered list).
  - `prepMinutes`, `cookMinutes`: whole minutes; `difficulty`: `very-easy` ·
    `easy` · `medium` · `challenging`. The recipe page's stats panel (ADR 0125).
  - `yield`: what the recipe makes, in its own words ("12 waffles"; optional,
    string, ≤ 80 characters) — not `serves`. Only a yield the recipe STATES ships
    (the page cannot label an estimate of it); `recipe_estimates.py --check`
    holds it to `data/estimates/`. Shown as the panel's "Makes" cell and kept
    "as written" at any scale but 1× (ADR 0162). The recipe page also offers
    "Serve N people" wherever `serves` is a whole number (ADR 0162).
  - `estimated`: which of `serves`, `prepMinutes`, `cookMinutes` and
    `difficulty` are OUR estimate rather than the recipe's. The panel shows them
    unmarked (ADR 0135); the list says "Serves ~N" (ADR 0141). The number's working
    lives in `data/estimates/recipes.json`, and `recipe_estimates.py --check`
    fails when the two disagree.
  - `vessels`: a sized tin, or a count of vessels, that a method step names
    (optional; ADR 0175). `[{ text, shape, size | count, noun, unit?, doneness? }]`.
    `text` is the exact words the method uses, found in exactly one place (it is the
    key: no step number to drift); `shape` is `round` · `square` · `rect` · `count`;
    `size` is the figures the words state (one for round and square, two for rect),
    in `unit` (`cm` default, or `in` where the recipe writes inches); a `count`
    vessel carries `count` instead (8 ramekins). `noun` is the word the suggestion
    uses ("tin", "ramekins"). `doneness` is the recipe's own words for its test
    ("until a skewer comes out clean"), verbatim from a step and never holding a
    figure. `validate.py` checks every claim against the words, and a word-only
    vessel ("a large bowl", "a tin") gets no record. Rendered by the recipe page's
    method and cook mode through `vessels.js` `showStep`: at any scale but 1× the
    vessel's own words stay and a bracket follows them ("a 20cm cake tin (at 2×: a
    28cm tin, or two 20cm tins)"), in the reader's units; no cooking time is
    shown or changed.
- `section` groups recipes (e.g. "Weeknight dinners"); `picks`, `tags`,
  `desc`, search and dietary chips all work unchanged.

Rendering: the recipe page leads with a hero (photo, title, stats panel) and,
from 60rem, stands the ingredients in a column beside the method (ADR 0125).
The menu screen shows ingredients + method in a collapsed
`<details>` per recipe; the home card is an accent-tinted pin with a recipe
count; the collection is excluded from the area/cuisine facets. Each recipe
name also links to a focused page `recipe.html?id=<collection>&dish=<slug>`
(`site/js/recipe.js`) — the whole recipe + pairings, deep-linkable, SW-served
via `ignoreSearch` like `restaurant.html`, and the one sanctioned extra page
type (recorded per the docs-as-code rule; no others planned).

**Cook mode** (ADR 0034) sits on top of that rendering, not beside it: a modal
full-screen `<dialog>` built by `site/js/cook-ui.js` over whatever page you are
on, offered from both the recipe page and the list's expanded detail wherever
`steps` is non-empty. One step at a time, a "Step _n_ of _m_" counter, saturating
Back/Next (no wrap) with arrow-key equivalents, and the ingredients THIS step
needs on the step itself. The **toggle** described here until 2026-09-08 went on
2026-08-16: the panel is no longer a control, it is derived — `ingredientsForStep`
matches the step's prose against the ingredient lines, and the panel is simply
absent on a step that needs none. `site/js/cook.js` holds the step machine
and a `navigator.wakeLock` lifecycle — request on open, re-acquire on every
`visibilitychange` (the OS releases the lock when the page hides and never
restores it), release on close — all dependency-injected and unit-tested.
Unsupported (iOS &lt; 16.4) and refused both degrade to silence.

### Time — every fact can say when (ADR 0023)

Doctrine: atelier `PRINCIPLES.md` §9. Data carries the time dimension its
domain implies. All four primitives below are **optional and additive** — a
record with no dates in it is still valid and resolves to itself — except
`lifecycle.added`, which every venue must have.

**Two clocks, never collapsed into one.**

| | Fields | Means |
|---|---|---|
| **World time** | `from` · `to` · `date` · `opened` | when it was true out there |
| **Record time** | `recorded` · `offBy` · `added` · `verified` | when we read or wrote it |

They diverge here as a rule, not an exception: we learn a price by reading a
printed menu, long after the shop changed it. So an entry takes effect on its
`from` when we know it, and otherwise on its `recorded` — the day we saw it, by
which it was demonstrably already true.

Dates are ISO 8601 and **may be reduced precision**: `"2019"`, `"2019-05"` and
`"2019-05-21"` are all valid. A menu scan dated only by its year is recorded as
`"2019"`; comparisons widen a partial date to its full interval, so it never
reads as 1 January by accident. Rounding an unknown day up to a precise one
would be inventing evidence.

1. **Temporal value** — `price` (top level and per dish) is either the plain
   value, or a dated series written **oldest first**. `address` and `phone`
   are **not** temporal: `validate.py` requires a plain string or null on
   both, top level and per branch — a dated series there is refused, not
   silently accepted, and this correction (2026-08-17) is what makes the two
   things agree:
   ```jsonc
   "price": [
     { "value": 10.5, "recorded": "2019", "note": "2019 menu scan" },
     { "value": 17.5, "recorded": "2026-08-08", "method": "in-store" }
   ]
   ```
   An entry may carry its own `method` (same closed set as `verifiedBy`);
   omit it and the entry inherits the venue's. Only state it when *that*
   reading came from somewhere other than the venue's last reading.
   A plain value means "true now; we never established since when" — which is
   honest for most of this data, and cheap: the venue's `verified` date already
   supplies the record time. **A price that moved NEEDS the series form; a
   single reading may use it, to date that reading.** 265 dishes carry a
   one-entry series and every one of them is correct: 213 are what ADR 0047
   leaves behind, since splitting a moved price out of the payload keeps exactly
   its newest entry, and the other 52 (1841 Bar & Restaurant) are one dated
   reading of a menu we have read once. This paragraph read *"only a price that
   actually moved needs the series form"* until 2026-09-08, and the Theme 38
   cold review read it — correctly, as written — as saying those 265 were wrong.
   "Needs" was doing work "may only use" was never entitled to.
   A future-dated `from` is a scheduled change: the current day
   keeps its own price and `pending()` returns the announced one ("coffee is $6
   from Wednesday" — ROADMAP Theme 13).
2. **Lifecycle** — dated transitions (`closed-temporarily` · `reopened` ·
   `closed-permanently`), never a `closed: true` flag: a flag loses *when*,
   cannot express a reopening, and rewrites history as it flips. A temporary
   closure whose `until` has passed with no `reopened` event is reported
   `overdue` rather than silently assumed back.
3. **Availability** — `{from?, to?, offBy?, season?, note?}` on a section or a
   dish. `from`/`to` are world time and `to` is the **last day it was on the
   menu, inclusive**. `offBy` is record time — the day we confirmed it was gone,
   for the usual case where the real removal date is unknowable. `season` is
   `summer`/`autumn`/`winter`/`spring` in **NZ months** and recurs every year,
   so a winter menu is one fact rather than a row per year.
4. **Revisions** — `[{date?, recorded?, change}]` on a dish: the dated log of
   what changed about it (the muffin that went vegan). Needs at least one of
   the two dates. Data only at present; nothing renders it yet.
5. **Derivation** — `verifiedBy` beside `verified`: *how* the menu was read,
   not only when. See the next subsection.

#### Derivation — how we know, not only when (ADR 0031)

§9 again: *"a stored result carries how it came to be true, not only when"*.
A date alone cannot separate someone standing at the counter from a stale
directory listing, and those two are not equally likely to be wrong — so
`verified` (record time, **full** `YYYY-MM-DD` precision: a reading happens
on a day we know) gains **`verifiedBy`**, a closed set of **source classes**.
Never a person — the no-personal-data rule binds the schema too.

| `verifiedBy` | What it means | Why it can be wrong |
|---|---|---|
| `in-store` | Someone stood in the venue and read the board, card or cabinet (or photographed it there). | Least — first-party and current at the reading. Transcription only. |
| `paper-menu` | A physical or scanned menu document read away from the venue: takeaway card, PDF, photo of a menu. | As old as the document. A 2019 scan and a freshly printed card share this method and differ only by their date. |
| `official-site` | The venue's own website or its own online-ordering storefront. | Sites go stale silently and rarely carry a date; the venue's own claim, not a checked one. |
| `phone` | Someone rang the venue and was told. | First-party and current, but spoken, unrecorded, and usually covers only a few items. |
| `delivery-app` | A third-party ordering platform (Uber Eats, Delivereasy…). | Not the venue's own statement, and prices there are commonly marked up — a *biased* error, not a random one. |
| `third-party` | Any other second-hand listing: directory, aggregator, review site, article. | Weakest. This is where a scraper's guess lands, and the reason the field exists. |

**Three states stay distinguishable** — §9's "unknown is not none":

- no `verified` → we have never read this menu.
- `verified` with no `verifiedBy` → we read it then; how was never recorded.
  Pre-ADR-0031 only. `validate.py` **warns**, never errors: no backfill.
- `verified` + `verifiedBy` → the full derivation. Required on any new reading.

`status: "verified"` is a claim that this menu is current, so it **errors**
without both halves. Everything else is a warning, and `verifiedBy` without
`verified` is an error (a method with no date establishes nothing).

Rendering is deliberately small: the menu header's date line reads
"Read from a paper menu, 8 Aug 2026". <!-- datescan:allow: quoted UI copy — the date as the menu screen prints it, not a dated claim -->

**Where a reading comes from (ADR 0038).** Off the source file's own embedded
metadata, never off the import: EXIF `DateTimeOriginal` supplies `verified`
(the file's mtime never does — copying a photo rewrites it, which would claim
a *fresher* check than the evidence supports), GPS is evidence for `in-store`
rather than an assertion of it, and a PDF trailer's `/CreationDate` bounds a
`paper-menu` document's age. `tools/intake_exif.py` reports all of it, stdlib
only. It **suggests** a method and never writes one — the same card is
`in-store` at the counter and `paper-menu` on a kitchen table, and only a
human looking at the image can tell. GPS sorts loose files to a shopping
strip; it does not pin a shopfront (four Johnsonville venues fell inside one
25 m error circle), so coordinates still come from the geocoded address.

#### Details are a second reading, not the same one (ADR 0037)

`verified` dates the **menu**. `detailsVerified`/`detailsVerifiedBy` date the
**venue's details** — phone, address, opening hours — because they are
separately true and rot separately: a card photographed at the counter dates
the prices on it, and the hours printed alongside may be a year old. Same
shape, same closed method set, same full-date precision.

Absent means those were never checked as a distinct act — the honest majority
case, and the menu screen then declines to mention them at all rather than
letting the menu's date cover them.

#### Details belong to a branch, not to a chain

The pair is valid on a **branch** as well as the venue, and the branch wins —
the same default-and-override shape as `timezone`, not the
must-not-be-both rule that governs address / phone / hours. A venue-level value
is the default for branches that omit it, so every existing record is unchanged.

Because a chain's branches are not checked from one source. Pandan's Melling
address, phone and hours are all from Pandan's own site; Press Hall's hours are
its *landlord's* statement about its own building. One venue-level field must
read as weakly as its weakest input, which throws away the truth about the
stronger branch — Melling read as `third-party` for the sake of a fact about a
different address. The pair is taken **whole** from one level or the other: a
branch date welded to the venue's method would describe a reading nobody did.

`temporal.js` `detailsVerification(record, branch)` resolves it and reports a
`scope` of `"branch"` or `"venue"`. The menu screen's ⓘ passes the **nearest**
branch — the same one whose hours already drive the open/closed status — and
names it when the reading is that branch's own and there is more than one branch
to tell apart: *"Phone, address and opening hours at Melling checked against the
place's own site on 15 Aug 2026."* <!-- datescan:allow: quoted on-screen copy — niceDate's reader-facing format, not a stamp -->


**`detailsVerifiedBy: "google-maps"` (ADR 0161)** is the one method that speaks
for a single fact: a business's Google Maps listing is a source for a branch's
**opening hours** and nothing else. `validate.py` accepts it only on a branch,
only of `mcdonalds` or `subway`, only where that branch has hours, and never as
a menu, price-revision or price-channel method. `temporal.js` `detailsClaim()`
gives the ⓘ sentence its subject ("Opening hours", not "Phone, address and
opening hours"), and it is deliberately not a trusted method. A round-the-clock
day is `["00:00", null]`, which `formatDay` reads as "Open 24 hours".

Ageing this field per *kind* — one decay limit for hours, another for phone and
address — is a separate owner-ruled change whose numbers do not exist yet. It is
not built.

#### The "needs a refresh" caveat — the method decides, the date ages it (ADR 0036)

`temporal.js` `refreshCaveat(record, asOf)` is the single answer to *does this
menu still need a refresh?* — pure, and the only thing `menu.js` asks. **A
reading counts as a check when it came from the shop itself** (owner's ruling,
2026-08-09), and only until it ages out:

| `verifiedBy` | Counts as a check? |
|---|---|
| `in-store` · `paper-menu` · `official-site` · `phone` | ✅ first-party — no caveat while fresh |
| `delivery-app` · `third-party` | ❌ someone else's transcription — **always** caveats |

**Age limit: `VERIFY_MAX_AGE_MONTHS = 12`** — a house default, not an owner
number, and a one-line retune in `temporal.js`. NZ hospitality reprices roughly
annually; a shorter limit would re-flag the whole corpus within two refresh
cycles and put the caveat back on everything.

Four reasons, kept distinct so the screen can say which (§9, "unknown is not
none" — one null used to stand for the first two):

| `reason` | When | What the caveat says |
|---|---|---|
| `never` | no `verified` | "Menu items and prices need a refresh" |
| `unknown-method` | `verified`, no readable `verifiedBy` | same wording — absence of a method is not evidence of a trusted one |
| `untrusted` | `delivery-app` / `third-party` | names the source: "These prices came from a delivery app, not the place itself" |
| `stale` | trusted method, older than the limit | "It's been a while since we read this menu" |

Exactly *at* the limit is still fresh; a partial `verified` widens to its
**earliest** day, so "read sometime in 2025" cannot borrow 31 December's
freshness. Recipes (Cook at Home) never caveat — they are ours, and there is no
shop to check with. The caveat copy stays English like every other caution here
(`reo.js`'s safety note).

**Both answers are shown, from one control (ADR 0037).** The ⓘ beside the venue
name is always present and only its *tone* changes: ⚠ amber for the caution
above, ⓘ blue for "menu and prices checked in store on 15 Aug 2026" — because <!-- datescan:allow: quoted UI copy — the date as the menu screen prints it, not a dated claim -->
showing it only on bad news made its absence ambiguous, and "we checked" and
"no comment" are not the same fact. `--info` and `--warn` sit 1.06:1 apart in
luminance, so the **glyph and the accessible name** carry the distinction and
colour only reinforces it; `--info` is deliberately not `--ok`, which already
means "open right now". **Both** notes state the **currency** — never appended
to individual prices, and no longer in About as well (ROADMAP 23a, 2026-08-17:
39 of 55 venues were in the amber tone, which said nothing about currency, so
About was carrying the fact for most of the corpus from a screen nobody asks it
on). Amending ADR 0037's "stated twice" to *stated once, where it is asked*.

**A dish is never deleted when it leaves the menu** — it keeps its record and
gains `available.offBy` (or `to`). A hard delete destroys every date attached to
it, including that it ever existed.

#### Refreshing a menu — append, never overwrite

**This is the rule the whole time dimension depends on.** A refresh is a dated
*reading* of the menu, not a replacement of what we knew.

**Where the append lands changed with ADR 0047.** The payload keeps *one*
price entry per dish — the current one, with its `recorded` date and
derivation, because the app renders how old a price is. The superseded entry
is appended to `data/history/prices/<venue>.json` in the record store, and a
dish confirmed off the menu moves whole to `data/history/dishes/<venue>.json`
instead of staying in the payload behind an `available.offBy` marker no screen
reads. Nothing is lost and nothing is deleted; it simply stops being
downloaded. `tools/split_data.py` performs the move, and `--check` proves the
two stores still reconstruct the pre-split corpus between them — run it after
any refresh.

When you transcribe a new menu for a venue that already has one:

1. **A price that changed** → make it a series (or add an entry to the existing
   one): keep the old value, add the new with `recorded` set to the day you read
   the new menu. Do **not** replace the number.
2. **A price that didn't change** → leave it as it is. There is no history to
   record, and the venue's `verified` date already says when we last looked.
3. **A dish that has gone** → add `available.offBy` (the day you confirmed it
   was gone). Do **not** delete it. Where a whole section has gone, mark every
   dish in it and leave the section there: `split_data.py` moves the dishes and
   takes the empty heading with them, marked so it can be put back.
4. **A dish that was renamed** → change the `name` and **leave `dishId` exactly
   as it is** (ADR 0051). That is the whole procedure. The id is what carries
   the price history, every shared link, and every heart and rating on a family
   phone across the rename, so an id that never moves means none of them move
   either. Treating a rename as "one dish dropped, one added" is a false claim
   about the world and silently loses all four.
   🚩 **Never "correct" a `dishId` to match a new name.** It will look tidier
   and it will detach every heart, rating and shared link pointing at that dish,
   silently, on every phone. If an id genuinely must change, record the old one
   in the dish's `formerIds` so it still resolves.
5. **Correction vs change** — if you are fixing something we recorded *wrong*
   (a typo, a price we never knew), that is **not** a price change: overwrite it
   and add no entry. Recording a correction as a series fabricates a price rise.
   The test: *did the shop change it, or did we?*
6. Bump `verified` to the day you read the menu **and set `verifiedBy` to how
   you read it** (a refresh from a delivery app is not a refresh from the
   counter, and the record has to say which). Then re-run
   `node tools/gen_summaries.mjs` — its fingerprints are what tell installed
   phones to fetch this venue (roadmap 510/030; this step used to be "bump
   `DATA_VERSION`", a constant that no longer exists).

Done this way every refresh adds a free, honest reading to the corpus. Done the
old way it destroys one — which is exactly what happened to Takeaway @ Churton's
2019 prices, recoverable only because git held them (ADR 0023).

**Resolution — why the UI never changed.** `site/js/temporal.js` is a pure
resolver; `data.js` runs `resolveRecord()` on every record as it loads, so the
rest of the app receives the same shape it always did: `item.price` is a number,
out-of-season and retired dishes are already gone, `picks` never dangles. Only
two things are added to the resolved record — `closure` (the folded lifecycle)
and, where real history exists, `priceSeries`/`priceNext` — which **nothing
reads**. This said "for the future trend view" until 2026-09-08; Theme 13 ruled
on 2026-08-16 that there is no such surface, *"not 'not yet': not ever"*, so
that phrase named a screen the house has decided against. The two fields are
computed and unconsumed, and that is the current truth rather than a staging
post. Time lives in the data and in that one module.

The single exception where time reaches the screen is a **closure**
(`closure-ui.js`): a badge on the card, a banner on the menu header, a badge on
every branch heading in the contact card, and `ranking.js` treats a closed venue
as unavailable whatever its posted hours say. A stale price costs a dollar; a
closed venue costs a wasted trip.

**Closure is per branch, and the venue's closure is the floor (ADR 0132).**
A branch may carry its own `lifecycle` (same block, `added` optional), folded by
the same `venueState` into `branch.closure` — only where one exists, so an
ordinary record resolves exactly as before. `temporal.branchClosure(r, b)` is
the one answer every branch surface reads: the **more severe** of the venue's
closure and the branch's own wins, and a tie goes to the venue — so a
venue-level closure still shuts every branch, and a branch that has gone for
good stays gone when its chain reopens from a refit. A closed branch states it
once on its heading and prints no live open/closed chip anywhere; its week
stays, as the record of when it traded. `leadBranch` hears `"shut"` for it (not
`"closed"`) and never leads with it while any branch still trades, even one
shut by its hours right now; `nearestBranch` skips it for the same reason, so
the home card, "Open now" and ranking agree with the menu page's card. A shut
branch is never recorded by deleting it (ADR 0023). `validate.py` refuses a
lifecycle on a sole branch, a branch added before its venue, and every branch
gone while the venue trades. Guarded by `tools/branch_check.mjs` and the
`one-branch-shut` / `one-branch-refit` fixture states — nothing in the corpus
is closed.

#### Intake — a choice on one dish, or two dishes? (roadmap 28r)

**This restates rules already made; it makes none.** Each line names its source.
A case none of them answers is not yours to decide: leave the rows as the menu
prints them, and note it for the owner.

1. **The test** (28a's argument, which 28p uses as its rubric). Ask whether the
   variant needs its own `desc`, `tags`, `section`, availability and `addOns`.
   **All five ⇒ two dishes. None ⇒ one dish** with a `"kind": "selects"` group,
   the choice made at order time (owner-ruled 2026-09-09, `490/050`; ADR 0130).
   Somewhere between is a judgement, and 28p makes it one group at a time with
   the outcome written down — never merge on a hunch.
   - A second price for the same plate is a `selects` group, **not a sentence
     in `desc`** (28n converted every ladder the rules allow;
     `tools/find_addons.py` lists what is left).
   - Run `python3 tools/find_variants.py --only <venue>` after transcribing. It
     reports and exits 0. A group it calls *mechanical* differs only in name
     and price (28o's); *needs-human* names the field that disagrees (28p's).
     Its protein and size word lists are a judgement, so eyeball its output.

2. **Dietary claims decide first — this is a safety rule.** A variant carries
   exactly its dish's dietary claims (`v`, `vg`, `gf`, `df`); `validate.py`
   refuses anything else (ADR 0130 §3; owner-ruled 2026-09-09, 28i option 3).
   So a protein ladder whose rows disagree on a claim (Falafel `v`, Chicken not)
   **stays separate dishes**, and you do not strip or add a claim to make it
   merge: intersection (ADR 0048 §3) can only remove one, and a variant cannot
   restore one. Allergens differ freely: a variant may add a `contains-*`, and
   it unions on (ADR 0130 §3).

3. **Ids.** The merged base dish gets a **fresh** `dishId` seeded from its own
   name (ADR 0051; owner-ruled 2026-10-16, 28o), never a surviving sibling's.
   **Every** merged sibling's id goes in its `formerIds`, so hearts, ratings and
   the favourites filter follow (ADR 0153; `tools/rename_check.mjs`). Leave
   price-history rows where they are (ADR 0153 rejected re-keying them) and run
   `python3 tools/split_data.py --check`. `validate.py --against <ref>` fails
   any id nothing answers for. A plain rename still keeps the id (step 4 above).

4. **Not ladders — do not merge these** (refusing one is a result: 28p).
   - An alcohol-free drink beside the same beer (Heineken 0.0) — Theme 28
     README, 28p.
   - Numbered platters — nine compositions at $70–$90 (Sushi Bi's 1–9), or
     two at one price with different contents (Hell's Splatter Platter 1, 2) —
     Theme 28 README, 28p.
   - A Kids row that is a different *composition* rather than a smaller
     portion (`490/050` option (a): the Kids cheeseburger stays its own dish).
   - Add-on rows ("Extra falafel") and combo bundles ("Double Value Deal") —
     `tools/find_variants.py` excludes both (28h).
   - Toppings are not fillings: Ham, Cheese and Egg burgers are different
     recipes (`tools/find_variants.py` header), unlike Chicken / Fish /
     Vegetarian.
   - Two dishes printed on one line, a happy-hour "$1 off", a combo's "without
     drink" price, a section note ("All pizzas $24") — 28n found none a ladder.

5. **Not expressible yet — leave as separate dishes or prose; do not work
   round it.** Two `selects` groups on one dish (size × protein), and a
   per-channel `prices` beside a ladder: both are `validate.py` errors, open
   (ADR 0130 §4). A `dishPrice` is never `null` (ADR 0130 §2). 28o's part 1 also
   left siblings that differ in `tagNotes`, in order `code` or in photograph
   unmerged, for losing something a merged dish has one slot for.

6. **Unlabelled stays unlabelled; unstated stays unstated** (28b's refusals).
   - The menu prints a second price and never names the size: an option with no
     `name`, its `id` written by hand, shown as "$24 size" (ADR 0130 §2,
     ADR 0133; owner-ruled 2026-10-02, 28n). Do not invent a name.
   - The menu states no price for a size: no option, no invented price; it stays
     in the prose (ADR 0130 §2). Two volumes printed at one price may share a
     `dishPrice` (ADR 0130 §2); never make up a second.
   - The default is the option the menu names ("regular") or headlines, else
     the cheapest (ADR 0157, owner-ruled 2026-10-03).

#### What we still owe a dish — `needs` (ADR 0041)

A dish may carry `needs`, a list of `{what, note?, since?}` naming the facts we
know are missing. It does two jobs at once.

**It splits a meaning `price: null` was carrying twice.** A null price meant
both "the shop prices this on application" (market fish) *and* "we tried to read
it and couldn't" — indistinguishable to a reader and to the next transcriber.
With a `needs: price` entry the menu screen shows **`?`**; without one it keeps
the **`—`** that has always meant *ask*. Same absence, two different admissions.

**It is the worklist.** These gaps used to be typed into `ROADMAP.md` by hand,
which goes stale the moment someone brings a fact back — the trap the stub count
fell into three times. `python3 tools/needs.py` derives the list from the data
instead (`--what`, `--venue`, `--count`, `--json`), so the roadmap points at a
command rather than naming dishes it cannot keep up with.

`what` is a closed set — `price` · `ingredients` · `allergens` · `name` ·
`availability` — written down in three places (`site/js/needs.js` holds the
labels and the *fix* text, `tools/validate.py` decides what is legal,
`tools/needs.py` reports). `test_validate.py` fails if the three drift: a kind
the renderer doesn't know is dropped silently, so the data would claim a gap no
reader ever sees. `since` is record time (the day we noticed), never world time
— nothing happened out there. A dish that has both a price and a `needs: price`
is an **error**, not a warning: the indicator would not render, so the stale
claim would sit in the data invisibly while `needs.py` kept reporting a job
already done.

Rendering (`needsRow` in `menu.js`): one small `?` pill per gap, sitting between
the description and the tag row, opening the same disclosure control the venue
header uses. Deliberately **not** in the tag row — two of those chips are
allergen warnings, and a record-keeping note among them would dilute exactly the
chips that must not be diluted. It never borrows the `⚠` glyph for the same
reason. English only, like the refresh caveat, per `reo.js`'s safety boundary.

### Tag vocabulary (closed set — extend here, not ad hoc)

- Dietary: `v` (vegetarian), `vg` (vegan), `gf`, `df`
- Allergens (warnings, rendered prominently): `contains-nuts`,
  `contains-peanuts`, `contains-shellfish`, `contains-fish`, `contains-egg`,
  `contains-dairy`, `contains-gluten`, `contains-soy`, `contains-sesame`.
  **`contains-fish` and `contains-shellfish` are two allergens, not one**
  (added 2026-09-07, owner-ruled 2026-08-16): a finfish sensitivity and a
  crustacean/mollusc one are different, so neither tag implies the other and
  a dish may carry both. It is also **not** `has-fish` below — that is a
  *dietary* marker on an add-on option, a different axis, and neither is
  written in terms of the other.
- **Pork** (ADR 0140, owner-ruled 2026-09-29): `contains-pork` — **not an
  allergen**, a presence tag in the `contains-` namespace so every allergen
  path carries it (tagger, tips, add-on union, the ⚠ flagged treatment).
  Inferred by `tag_allergens.py` (named pig products always; sausage,
  pepperoni, salami and kin unless another meat is named). Contradicted by
  `v`/`vg`/`halal`/`kosher`, never by `v-option`. No avoid chip: a reader
  reaches it through the Halal or Kosher food preference.
- **Venue-stated claims** (ADR 0140): `halal`, `kosher` — **only ever written
  from the venue's own words, never by a tool**, and never inferred from an
  absence of `contains-pork`. Dish-level. A chip ("As the venue marks it"),
  a search word, and a claim composition INTERSECTS (`addons.js`) — never a
  filter, so nothing dims on them. Kosher is also contradicted by
  `contains-shellfish`.
- Heat: `spicy-1` … `spicy-3`
- **What an add-on option IS** (ADR 0092): `has-meat`, `has-fish` — **legal on
  an add-on option, an ERROR on a dish** (`validate.py` `OPTION_ONLY_TAGS`).
  Positive claims read off the option's own name, so the picker can say
  *"Bacon is meat, so this is no longer vegetarian"* instead of *"we can't
  say"*. Deliberately **not** in the `contains-` namespace: meat is not an
  allergen, and a ninth `contains-` tag would have joined the four allergen
  tables (`menu.js`/`recipe.js` chips, `settings.js`'s avoid list,
  `report.js`'s prefix filter) as one nobody could filter on. They contradict
  `v`/`vg` in `addons.js` `CONTRADICTS` and nothing else. Applied by
  `tools/tag_addon_options.py`; `menu.js` `tagChip` has no label for them,
  which is why a dish may not carry one. Since 2026-09-07 the dish chip row is
  re-rendered from the **composed** tags when a dish is configured (roadmap
  `200/060`), so an option's tags do now reach the row — and `menu.js`
  `isChipTag` filters it to the tags that have a reader-facing branch, which
  keeps these two off it (ADR 0096). The chips, `dataset.tags`, `dish-flagged`
  and the picker's warning now describe the same dish.
- Options: `gf-option`, `v-option`, `df-option`, `vg-option` — one per dietary
  claim, so "available on request" is sayable about all four (owner ruling,
  2026-08-16). An `-option` tag asserts the **venue offers the substitution**;
  it never says the dish as served meets the claim, and it never suppresses an
  allergen. `site/js/dietary.js` decides which filter each satisfies:
  `vg-option` satisfies **vegan only**, deliberately not vegetarian as plain
  `vg` does — the reasoning is in that file's comment, and it is the one place
  the four are not perfectly parallel.

Unknown is distinct from safe: **no tag means "not stated"**, and the
UI must never present absence of an allergen tag as "allergen-free".

**"May contain" is not a tag (ADR 0136).** Only a PRESENT allergen is a
`contains-*` tag (owner, 110/020, ruled 2026-08-16 and 2026-09-09). A source's
trace statement — Pizza Hut's `T`, a chocolate label's "may be present" — goes
in the dish's `trace` list with a `traceSource`, in `site/data/` (ADR 0137
records that exception to ADR 0047). It renders two ways (`tags.js`): a line
in every tip on the dish, and a dashed "May contain …" chip **only for a
reader who flagged that allergen**, never folded. `dishFlagged` and the row
accent stay present-only. `validate.py` `check_trace` keeps the tiers apart.

### Add-ons — what the menu offers on top of a dish (ADR 0048)

A venue defines its priced extras once, in `addOnGroups`, and a section
(`section.addOns`) or a dish (`item.addOns`) names the ids that apply. A
dish gets its section's groups first, then its own; a group named by both
is offered once. So "brunch sides" attaches to eight brunch dishes
without being written eight times, and a sauce board spanning every
section is written once.

- `id` is kebab-case and unique within the record. `name` is whatever the
  venue calls the group ("Our delicious sauces"), not a slug.
- `select` is `"one"` or `"many"`. `max` caps a pick-many group ("choose
  up to 3"); it is a rule the venue set, so it lives in the data rather
  than the UI, and it may not exceed the number of options.
- **`required: true`** (ADR 0156) marks a pick-one group whose choice the menu
  makes compulsory ("choice of…", "choose…"): the picker offers no None,
  pre-selects nothing, and ＋ Add (picker and row) waits, `aria-disabled` with
  the reason in words, until it is answered. Only `true` is valid (absent =
  optional); it is an error on a `selects` group and on a pick-many group.
  It never changes tags or warnings. Set it only where the wording is
  compulsory; when unsure leave the group optional.
- **`min`** (ADR 0163) is how many picks a **pick-many** group *requires*:
  the picker says "Required — choose 2", Add (picker and row) waits with the
  reason in words ("choose 2 under “Choose two”", then "1 more"), unticking back
  under the minimum puts the gate back, and a stored or recalled line short of it
  is flagged on the order sheet and finished there (ADR 0158) with checkboxes.
  **Exactly N is `min == max`.** It is the same mechanism as `required` (one
  question, `owed`, answers both); `required` stays a pick-one word. An integer
  >= 1 only: `0` is a second spelling of absent and is an error, as is `min`
  above `max` (or above the option count when uncapped), on a pick-one or
  `selects` group, or beside `mustSee` (Add already waits).
- **`included` + `extraPrice`** (ADR 0163) go together: the first `included`
  picks are covered and each pick beyond costs `extraPrice` ("1 included, then
  $4 each"). The fee belongs to the group, so it rides in the order line's
  `price`, not on an option; the picker says it in words as it starts to apply.
  `included` is an integer >= 1 below the group's cap (or option count), the fee
  a number > 0, and **the options must be free** (an allowance over priced
  options would not say which picks are the included ones). A group that states
  none of `min`, `included`, `extraPrice` behaves exactly as before.
- **`replaces`** (ADR 0168) turns a pick-one group into a **named swap**: the
  picker says "No gluten added bun, instead of the milk bun" and the order line
  reads "No gluten added bun (instead of the milk bun)", so the kitchen is not
  left to infer what the bun is a bun *instead of*. A noun phrase in the menu's
  own words, with no leading article or "instead" (the app supplies "instead of
  the"). **Every dish that offers the group must say it** in its `desc` or its
  section `note` (case-insensitive) — an error otherwise, because the wording
  would be a claim about food nothing on the menu supports; where one group is
  shared by dishes that say different things, leave it out. An error on a
  `selects` group (a variant takes the place of nothing) and on a pick-many one.
  **It is words only: `composeTags` never reads it, so a swap still unions its
  allergens in and removes none** — whether a swap may drop the replaced
  component's allergen is the owner's decision and has not been made. The words
  are written into the line's option `name` (`lineName`), the one field every
  line-carrying table already carries, so the share codec, backup, saved orders
  and collect mode need no change; the line is still keyed on the option `id`.
- **A dish's `minQty` and `unit`** (roadmap 200/170, ADR 0166) say how it is
  sold, and are read from the venue's live record when the sheet is drawn,
  never stored on an order line (so a line made before the rule, or one that
  arrived in a link, is judged by today's menu). `minQty` means the price is
  per counted unit and the quantity counts those units: a new line starts at
  the minimum, ＋ on a line short of it jumps to it, and − at the minimum takes
  the line off (✕, worded) instead of stepping below. A recalled saved line
  under it is raised and said ("Raised to the minimum order"). A `unit` of
  `"per 100 g"` cannot be totalled honestly (two steaks are not 2 × $26), so
  the sheet shows its unit price, leaves it out of the subtotal and total, and
  says so under the total. How a party size changes the dish ("select 4 mains for
  a table of 6-7", "one set menu per table") stays in prose. A selects option
  has neither field: no menu needs it.
- **`mustSee: true`** (ADR 0159) makes pressing the row's ＋ Add open the
  picker, so a choice the reader would otherwise never look at is shown to
  them. The dish is still added. **Every `selects` group is must-see by rule**
  (owner-ruled 2026-10-03) and needs no flag; a purely optional group has none
  and stays closed on Add. Only `true` is valid (absent = not must-see), and it
  is an **error** on a `selects` group (redundant: it is by rule) and on a
  `required` group or a group with a `min` (redundant: Add already waits for it,
  0156, 0163), for the same
  reason `required` is an error on a `selects` group: a field that does
  nothing is one a transcriber believes is doing something. It opens the
  picker once per Add (not on ＋), never moves focus, and changes no tag,
  warning or price. A change made in the picker it opened **moves the one unit
  just added** to the new configuration instead of making a second line, until
  the reader presses ＋ or − or closes it (`cart.js` `moveOneItem`). Set it
  only where a silent default changes the dish or the bill; which groups is a
  per-group content call, not a rule.
- **A price must be resolvable** — the option's `price`, or its group's as
  a default. Absent at both levels is an **error**, not a zero: a
  forgotten price would otherwise become a silently free add-on and an
  under-stated total. **Free is written as `0`.**
- **An add-on price is never `null`.** A dish price uses `null` for two
  different unknowns — "priced on application" (`—`) and "we failed to
  read it" (`?`, with a `needs` entry). Nothing on the add-on screen tells
  those apart, so an extra whose price we do not know stays in the prose
  and is not structured yet.
- **`id` is required on every option** and is its identity (ADR 0126): the
  order line keys on it, never on the display name, so a venue renaming
  "Large" to "Lg" strands no saved order, backup or share link. Seeded once
  from `slug(name)` (`tools/seed_option_ids.py`); on a rename, change the
  `name` and **leave the `id`**. Slug form, unique within its group.
- `tags` is **required** on every option, against the same closed
  vocabulary as a dish. It may be empty, which says "not stated" — a
  state composition treats differently from a stated clash.

**A group that SELECTS a variant (ADR 0130).** `"kind": "selects"` makes a
group a size or protein ladder — which plate, not what goes on it. Absent
`kind` means `"adds"`, so every earlier group is unchanged. A `selects` group:

- has no `select`, `max` or group `price` (each is an error, not ignored);
- has at least two options, **exactly one** marked `"default": true`;
- prices each option with **`dishPrice`** — the dish's whole price as that
  variant, never `price` (a surcharge every older reader would add to the
  dish). Never `null`: an unstated size price stays in the prose. Two
  options may share one;
- may leave an option **unlabelled** (the venue printed two prices and named
  neither); its `id` is then written by hand.
- has as its default **the option the menu names** (by wording such as
  "regular", or by a printed headline price) and otherwise **the cheapest**,
  with the dish priced there (ADR 0157, owner-ruled 2026-10-03). A default
  dearer than the cheapest option is an error unless
  `data/defaults/<venue>.json` holds a row for the group saying which cue it
  came from (`wording` or `headline`) and quoting the printed text. That store
  is repo-only: a shipped field nothing renders is what ADR 0047 refuses. A
  row for a default that is already cheapest is an error too.

Per dish, `validate.py` also requires: the dish's `price` equals its default's
`dishPrice`; at most one `selects` group on the dish (size × protein is **not
expressible yet**); no per-channel `prices` beside a ladder (**not expressible
yet**); and every variant carries **exactly** the dish's dietary claim tags and
nothing that contradicts one — so intersection (below, unamended) can never
strip a claim when a variant is picked, and a variant can never pretend to
restore one. Until roadmap 28m draws the control, `groupsFor` withholds a
`selects` group from the picker and the row shows the dish's own price.

Safety composes in `site/js/addons.js`: allergens **union** (present on
any part ⇒ present on the whole) and dietary claims **intersect** (the
whole is vegan only if every part is). Composition can therefore only add
a `contains-*` or remove a `gf`/`df`/`v`/`vg` — it can never invent a
safety claim. Its `CONTRADICTS` table is `CONTRADICTED_BY` in
`tools/tag_allergens.py` inverted, and `validate.py` errors if the two
ever stop agreeing.

**What the picker SAYS when a claim dies** (ADR 0092). A fact is said on its
own, per claim, first: *"Halloumi contains dairy, so this is no longer vegan"*,
*"Bacon is meat, so this is no longer vegetarian"*. Everything still unknown is
held back and said **once** for the whole configuration, last: *"Spinach and
Tomatoes aren't tagged vegetarian or gluten free, so those labels describe the
dish as listed."* The claim still dies either way — the collapse changes how
many sentences say so, never whether they do. `composeTags` carries `silent` on
a `not-stated` drop (every option that failed that claim, not just the first)
so the one sentence can name them all; a drop killed by a fact carries none.
`tools/tag_addon_options.py` is the sweep that keeps facts winning, and
`validate.py` warns when it is owed.

Add-on prices never feed the venue's price band (`site/js/price.js` reads
dish prices only), and a group no section or dish names is a **warning**:
precached payload nothing on any screen can reach (ADR 0047).

### The home screen's read files (roadmap 510/020, ADR 0145/0146)

`site/data/summary.json` and `site/data/search-index.json` are **generated**
by `tools/gen_summaries.mjs` from `site/data/restaurants/*.json`, through the
app's own `load()` (data.js), `priceBand()` (price.js) and `dishHay()`/
`placeEntry()` (search.js) — never a second, hand-written implementation of
temporal resolution or of what search reads. `--check` proves the committed
files match the tree (CI, and the verify list), the same shape as
`gen_sbom.py --check`.

🚩 **Revised 2026-09-30, same day, after a coordinator review measured the
first cut shipping MORE bytes than fetching every menu.** It shipped
`buildIndex()`'s full runtime shape verbatim — `href`/`venueName`/`venueId`
repeated on every one of 3,506 dishes — and a summary carrying a thinned
MENU that duplicated dish identity the search index already needed. Fixed by
shipping dish identity exactly once (below); see the item file
(`docs/roadmap/510-…/020-…md`) for the full before/after and what the first
cut got wrong.

- **`summary.json`** carries every venue-level field an ALLOWLIST names a
  home/search reader for — hours, area, cuisine, vibe, branches (thinned to
  `label`/`lat`/`lng`/`hours`/`closure`), closure state, currency, image, a
  precomputed `_priceSummary` — and a single dish **count**, never the dishes
  themselves. `addOnGroups`, `website`, `ordering`, `priceChannels`,
  `detailsVerified(By)`, `lifecycle`, `verified`/`verifiedBy` and `picks` are
  all dropped: nothing on the home screen renders any of them (ADR 0047) —
  the first cut shipped several of these by exclusion-list rather than by
  naming a reader, which is why `addOnGroups` (menu-page-only) rode along.
- **`search-index.json`** carries dish identity — `{ dishId, name,
  formerIds?, hay }` — grouped **once** by venue then section:
  `{ venues: [{ id, sections: [{ section, items: [...] }] }] }`. `hay` is
  `dishHay()`'s output (ingredients, attribution, order numbers — everything
  search reads, ADR 0146 R5), computed once here from the real item and
  shipped as a string, never alongside the fields it was built from.
  `href`/`venueName`/`isRecipe`/`kind` are NOT shipped per dish — they are
  cheap to rebuild from a dish's own `venueId` plus the summary already
  loaded, so the browser's `search.js` `rebuildIndex(compact, restaurants)`
  reconstructs `buildIndex()`'s exact `{ places, dishes }` runtime shape
  (`tests/rebuild-index.test.js` asserts the two are byte-identical for a
  fixture corpus). Places need no entry of their own in this file at all —
  `placeEntry()` reads only fields the summary already carries.
- A stored heart/rating resolves the same way (`dish-id.js`'s `findDish`/
  `eachDish`): `app.js`'s `wireFavourites` pairs each summary record with
  that venue's dish groups from the search index (already shaped like a
  `menu`), so dish-id.js needed no changes at all.
- The home screen (`app.js`) and its search fetch **only** these two files
  plus `fx.json`. A venue's full file under `data/restaurants/` is fetched
  once, by `loadRestaurant()`, when that venue's own page opens.
- **Minified, not pretty-printed**, unlike `gen_sbom.py`'s output: both files
  are machine-generated and machine-read only, and at 3,506 dish entries the
  indentation costs real bytes for zero review value — `--check`'s byte
  comparison and the source restaurant diff are what a review reads, not
  this file.
- **A stated trade-off:** the generator resolves dated fields at the time it
  runs, not at the reader's read time. Weekly hours are unaffected (resolved
  live, in the browser, from the plain schedule this ships); a genuinely
  DATED field with no accompanying data edit (a seasonal item's `until` date)
  can lag on the home card until the next regeneration. The venue's own page
  always resolves against the reader's actual today.
- A browser check that stages a fixture venue on the home screen (e.g.
  `focus_check.mjs`'s closed-venue case) must rebuild these two files for the
  fixture too — `tools/lib/fixtures.mjs`'s `buildHomeOverlay()` does this
  through the same `renderFrom()` the generator uses, so a check's fixture
  can never silently disagree with what a real deploy would produce.

### Rules

- `site/data/index.json` is the display order (an array of ids).
- Every id in `index.json` has a matching file; every `picks` entry
  names a menu item — by `dishId` (ADR 0051) or by exact `name`.
- Prices are numbers (NZD) or null — never strings.
- `status` gates UI: `stub` restaurants render as "menu coming soon"
  cards, never as empty menus.
- `ordering` is a (possibly empty) list of `{platform, url}` — external
  online-order links (Uber Eats, Delivereasy, the venue's own ordering page):
  where a customer can buy, distinct from `website` (the venue's own site).
  Keep these owner-confirmed — delivery links rot. An entry with
  `kind: "booking"` is the venue's own table-booking page instead (ADR 0165):
  it renders as "Book a table" on the contact card and never under "Order
  online". It must be `https`, must have been published by the venue on its own
  `website` host, and must have answered 200 — each has a provenance row in
  `data/bookings/<venue>.json` that `validate.py` checks both ways. Theme 31's
  other proposed kinds are not legal until a screen reads them.
- `hours` is `null` (not stated) or a **full week** keyed `mon`…`sun`
  (all seven keys required). Each day is a list of `[open, close]`
  intervals in `"HH:MM"` 24h local time: `[]` = closed that day; two or
  more intervals express a lunch/dinner split, e.g.
  `"mon": [["12:00","15:00"],["17:00","21:00"]]`. `close` may be `null`
  meaning open-ended ("late"). **A DAY may itself be `null`, and that is
  NOT `[]`** (ADR 0105): `[]` is the venue saying it is closed that day,
  `null` is the venue publishing nothing about it. Abrakebabra lists
  Sun–Tue, Thu, Fri and Sat and no Wednesday line at all, so before this the
  record had to claim a day it did not know or drop all seven and carry
  `hours: null` — it dropped all seven. All seven keys are still required:
  an explicit `null` records *we asked and were not told*, where a missing key
  is indistinguishable from a typo (the engine reads a missing key the same
  safe way regardless). A week where **every** day is `null` is refused —
  that is `hours: null`. `openStatus` answers `unknown-today` for a day it
  holds nothing for, and that state **carries words** ("Hours not published
  today"); the week table prints "Not published" for the row. Being open
  beats an unknown day: a Tuesday span running to 3am still reads *Open* at
  2am on an unpublished Wednesday. And an unknown day between now and the
  next opening hedges the detail to *"next published opening Thu 12pm"*,
  because "opens Thu" would re-assert the day the record stopped asserting.
  `served` is deliberately **not** extended this way — a section's window is
  our own transcription, where `[]` genuinely means "not served".
  **A `close` BEFORE its `open` means the
  NEXT DAY** (ADR 0094, owner-ruled 2026-09-07): `["16:30","03:00"]` is a
  Friday night ending Saturday morning, and `["16:30","00:00"]` closes at
  midnight. This reverses ADR 0006's rule that past-midnight be expressed
  with a `null` close. A `close` **equal** to its `open` is still refused
  as ambiguous, and `validate.py` warns on a wrapped span over 16 hours —
  the shape a transposed pair makes. `TIME_RE` is unchanged: the wrap is
  carried by the pair, not by a `"24:00"`-style notation (declined). The
  hours engine (`site/js/hours.js`) computes a live open/closed status
  from this in the **venue's own timezone** (not the viewer's clock) — its
  `timezone`, or the branch's, or `Pacific/Auckland` if neither says
  (ADR 0043) — and a
  grouped weekly display; see ADR 0006. **Hours are WALL-CLOCK times and the
  clock is read as wall-clock through `Intl`, so both agree through a
  daylight-saving transition** — tested 2026-09-07 across the real New Zealand
  switches in both directions (roadmap 190/030; `tests/hours-dst.test.js` and
  the DST half of `tools/midnight_check.mjs`), which closes the *"No DST
  coverage"* gap ADR 0094 recorded. **The VERDICT reads the wall clock; the
  COUNTDOWN counts real time** (ADR 0098, owner-ruled 2026-09-08). "We shut at
  3am" is a wall-clock promise, so open/closed is decided in minutes-of-week;
  "Closes in 30 min" is a promise about the reader's next half hour, so it is
  measured between two instants. A clock reading (`nowIn`, `makeClock().at()`)
  therefore carries `epochMs` and `tz` beside `{dow, minutes}`, and `openStatus`
  returns `minutes` — the real minutes until its own verdict changes. This
  replaced two wall-clock artefacts that were pinned as correct until
  2026-09-08: a **23-hour September Sunday** deleted 02:00–02:59, so a venue
  closing at 3am showed **no countdown at all** that night (it now counts
  01:00–01:59 NZST, which is the real hour before it shuts); and a **25-hour
  April Sunday** ran the countdown **twice**, understating by up to an hour on
  the first pass (it now runs once, during the second pass — roadmap 190/040).
  A close inside the deleted hour counts to the transition that makes it
  closed, not to a wall clock that never arrives. That status also drives
  the home list ordering (`site/js/ranking.js`). **There is one ranking and no sort
  control** (ADR 0068), in this order:

  > pinned → orderable-before-stub → reachable (`farKm`) → **availability** →
  > **distance band** → **favourite** → exact distance → curated

  **The home list CUTS at `farKm` before it ranks** (ADR 0091, owner-ruled
  2026-08-22): Settings says the dial hides places, so `splitByDistanceLimit`
  removes them rather than sinking them. Nothing is cut without an origin, and a
  venue with no coordinates is kept — only a *known* too-far distance excludes.
  The ranking is unchanged and still orders what survives the cut; the ruling
  added a cut, it did not replace the sort. The list states its count and names
  the limit beside it, the screen the cut can empty carries its own reason and a
  widen button, and a **direct link to a venue past the limit opens normally**
  with one line saying why it was missing from home. Search and the favourites
  view are **not** cut: asking for a place by name is the same act as following
  a link to it.

  Availability leads and distance follows, deliberately: a closed shop 200 m
  away is not a better answer than an open one at 900 m. The favourite is a
  **tiebreak at a tiebreak's size** — venues are bucketed into `FAV_TIE_KM`
  (0.4 km) bands and the heart only speaks *inside* a band, so it can never lift
  a venue above one meaningfully nearer. It is applied by bucketing, never by
  subtracting a credit: `FAV_BOOST_KM` (10 km) was a subtracted credit, it
  cascaded, and it is not this dial — it keeps its 10 km and its unrelated
  branch-proximity job, which is why `FAV_TIE_KM` is a second constant rather
  than a re-tuning (ADR 0068 finding 2). A known location still sinks anything
  past `farKm`; both `favBoostKm` and `farKm` stay viewer-tunable
  (`settings.js`, device-local). "Pick for us" shuffles only the available set.

  **With no origin every distance is `Infinity`**, so the two distance keys go
  inert and the order falls back to availability → favourite → curated — which
  is exactly what this app shipped from 2026-07-08 until the rebuild. That is
  the location-refused path, and it is a supported state, not a degraded one.
  🔑 Until 2026-08-17 it was the *only* state that ever ran: `origin` was
  written in one place, the sort control's own handler, so distance had never
  once participated in the default order in the project's history.

  The origin arrives from the location ask on the home screen (`app.js` +
  `geo-consent.js`), which is **primed, never sprung** (ADR 0069, surface
  superseded by ADR 0083): the app reads
  `navigator.permissions.query({name:"geolocation"})` — which prompts nobody —
  then uses an existing grant silently, and where the state is `prompt` it
  explains the ask before raising it. The `#geo-ask` pill that used to do this
  is **gone** (owner, 2026-08-17). What replaced it: the list renders first,
  then `#geo-dialog` explains what location buys and that it never leaves the
  device; declining without ticking "don't ask again" leaves `#geo-banner`;
  ticking it suppresses **both**, permanently, via `faves.geo.consent.v1` — a
  key deliberately outside the backup export, because the promise is about this
  device. That is enforced by `personal-data.js`'s `EXCLUDED` table, and was not
  until 2026-09-08: this sentence and `geo-consent.js`'s header both said it
  while the sweep exported the flag and a merge import wrote it onto the
  receiving phone. It is `spare`, so a `replace` leaves it alone too — restoring
  "don't ask" silences a phone that never declined, and wiping it re-arms a
  prompt someone switched off.
  A `denied` state raises neither surface, only the status line. **The
  dialog is only ever shown to a reader who has not started**: a scroll, pointer
  or key event before the beat elapses downgrades it to `#geo-banner`, because
  `showModal()` makes the rest of the page inert and would take it away from
  someone mid-tap (ADR 0083 decision 6).
  **Settings → Location is the only route back** once suppressed, which makes it
  load-bearing rather than a convenience. Only a press on one of those two Allow
  buttons or Settings' own "Use my location" raises the location prompt; the
  one other browser prompt in Faves is Notifications, asked when a long
  cook-mode timer starts (ADR 0071).
- `image` (venue card photo, or a menu item's dish photo) is an optional
  **self-hosted** path — no hotlinking (offline / no-external-request
  rule); store under `site/img/`. Photos are excluded from the transfer
  budget and lazy-loaded. When `image` is set, `alt` is **required**
  (accessibility). Prefer the owner's photo of the real dish; generic
  stock only as a captioned fallback, properly licensed.
- `code` (menu item) is an optional **non-empty string** — the venue's own
  order number for the dish, where it takes orders by number ("two number
  14s"). It is distinct from the `name`: never bake the number into the name
  (it breaks search, slugs, picks and sort). Only set it where the venue
  actually orders by number ("no code = not stated"); most venues have none.
  Rendered as a muted `#code` badge on the dish row, and matched by search.
  Picks and `goesWith` still reference the stripped `name`, never the code.
- `goesWith` (menu item) is an optional list of pairing references —
  "goes well with" suggestions shown on the dish. Each is either a dish
  `name` in the **same** record, or a cross-record `"restaurant-id#Dish
  Name"`. Every reference must resolve to a real dish (validated), the
  same discipline as `picks`. It's our curation — no backend, no crowd ratings.
- `rating` (venue top-level and/or menu item) is an optional **curated
  household rating** — our own static integer `1..5` (validated; a bool/float/
  out-of-range is rejected). Absent = not rated; the field ships **dormant**
  (no data yet — owner supplies real values). It renders where picks render (a
  "Our rating ★★★★☆" pill) and on the venue header, styled distinctly from the
  device-local **personal ratings** (`site/js/ratings.js`, per-profile
  `localStorage`) so ours-verified never reads as the viewer's-own-unverified.
  **Public / crowd ratings stay rejected** (backend + moderation + accounts
  break three non-goals — ADR 0013); the online Google-rating edge function is
  a separate, owner-gated item (ROADMAP Theme 5).
- `lat`/`lng` are optional decimal degrees (WGS84), set together or not
  at all. When present, the menu screen's address row hands off to the
  device's native maps app at those exact coordinates (`site/js/geo.js`);
  when absent it falls back to an address search. They also seed the
  distance term in the one home-list ranking (above). **The "Along a route"
  least-detour sort was removed whole on 2026-08-16** (owner ruling): it ranked
  by straight-line detour toward a *suburb centroid*, and a centroid is not a
  route — Khandallah Trading Company came up "on the way" from Churton Park to
  Courtenay Place. The real feature is a free-text destination address plus
  actual routing, and is not built. Geocode from the
  address with a dev-time tool (OpenStreetMap Nominatim) — never invent
  them; a wrong pin is worse than no pin (an absent pair just searches by
  text). `validate.py` warns when a venue has none.
- `locations` (**multi-location venues**, ADR 0011) is an optional array of
  branches that share this record's name/menu/cuisine, each `{ id, label?,
  address, lat, lng, phone, hours }` — same field rules as the top-level
  equivalents (`label` an optional non-empty string). `id` is the branch's
  **stored, immutable identity** (ADR 0103): required, unique within the record,
  slug form, seeded once from the label by `tools/seed_branch_ids.py`. It exists
  because the other two ways of naming a branch are both mutable — the `label`,
  and the array POSITION that `data.js` projects to the top level, so that
  inserting a branch at index 0 moves the venue's address, phone and hours to a
  different shop in a diff that reads as an addition. No screen renders the id
  yet; `210/040` (per-branch closure), ADR 0080 D4 (per-branch prices) and the
  owner's 2026-09-08 Cook at Home ruling (private branches a reader adds on
  their own device) are what it is for. When present it is the
  source of truth: the per-branch fields (`address`/`lat`/`lng`/`phone`/
  `hours`) must **not** also sit at the top level, and `area`/`city` stay
  shared at the top. A single-location venue omits `locations` entirely and
  keeps those fields at the top level — fully backward compatible. Resolution
  (`site/js/locations.js`): the loader (`data.js`) projects the first (primary)
  branch to the top level so every consumer keeps working; "Near me" distance,
  the drive-time hint, the card's open/closed status and the maps handoff then
  use the **nearest** branch when the viewer's location is known, and the
  **primary** branch when it isn't — in both cases among the branches that
  still trade, when any does (ADR 0132) — (never "any branch open" — that would
  contradict the distance shown). The menu screen shows **one branch expanded —
  the nearest that is open — up to four more as one-tap collapsed rows, and any
  remainder behind "Show all N"** (ADR 0054, `locations.leadBranch` /
  `branchCard`), each with its own directions link, phone and hours. Openness is
  three-state (`open`/`closed`/`unknown`), plus `shut` for a branch that has
  stopped trading (ADR 0132), which leads only when every branch has: a branch
  with no `hours` is never given a status chip, and never ranks below one known
  to be shut. The viewer's
  branch distance limit (`favBoostKm`) filters both lists, the lead always
  survives it, and whatever it hid is counted on the card. A one-branch array
  renders identically to a flat single-location venue.
  **A branch that is anywhere (ADR 0155).** A recipe collection's shipped
  branch declares `"address": {"anywhere": true}`: one key, boolean `true`, a
  VALUE rather than an absent field or `null`, which already mean "not
  captured". Owner-ruled 2026-09-08 (`470/050`): Cook at Home's public branch
  *"should match any address or GPS coordinate"*. `validate.py` accepts it only
  on a recipe collection, requires it on every such shipped branch (a house's
  real address is the hard rule), refuses `lat`/`lng`/`phone` beside it, and
  refuses near misses (another object, or a string such as `"anywhere"` or
  `"*"`). `data.js` normalises it to `address: null` + `anywhere: true`
  (`locations.normaliseBranch`) before the primary branch is projected, so no
  renderer can print it or map it. `isAnywhereBranch` is how a reader tells
  "everywhere" from "unknown", and the home summary keeps the flag. It has no
  coordinate, so its distance is `Infinity`: the sort and the distance cut
  read it exactly as they read the coordless record before it. Sorting it at
  the reader's own position is an open question for the owner.

### Client-side personal layer (order tally, favourites, ratings, profiles)

**Device-local** state kept in `localStorage`, never in the repo and never
sent anywhere. All of it sits on `site/js/store.js` — a `safeStorage()`
that transparently falls back to an in-memory shim when storage is blocked
(Safari private mode), so features degrade to session-only rather than
crashing. Each feature is split model (DOM-free, unit-tested) / UI.

**Profiles** (`profiles.js`, ADR 0012) let several people share one phone,
each with their own hearts. A device-level registry `faves.profiles.v1`
(`{v, activeId, profiles:[{id,name}]}`) names them; per-profile stores keep
their KEY constant but read through `profileScopedStorage()`, which rewrites
the key to `faves.p.<activeId>.<base>` (`scopeKey`). So a switch + `reload()`
re-points the whole layer with no consumer rewrite. **Per-profile:** favourites,
personal ratings, *all* of settings (dietary/allergen prefs — safety-critical;
ranking dials; reo language), and cook-mode ticks (`checklist.js`). That last
one was missing from this list until 2026-09-08, and the omission was not
cosmetic: `SCOPED_BASE_KEYS` — the list `migrate`, the backup export and sync
all walk — deliberately EXCLUDES the checklist (ADR 0067 keeps ticks out of the
export), and deleting a profile walked that same list and left its ticks behind.
Deletion now walks a wider list; the export's exclusion is unchanged.
**Shared/device:** the order tally (one order for the table) and
the ephemeral Near-me origin. (The shopping list was device-level too until
roadmap 250/120; it is per person and synced since, ADR 0178.)
`migrate()` folds pre-profiles data into a default
profile on upgrade (copies, doesn't move, so a briefly-cached old asset still
works; idempotent). The switcher lives in the ⚙ Settings dialog; the menu/recipe
screens `location.reload()` on a cross-tab profile change so a stale allergen
filter can't linger. No accounts; cross-device sync is opt-in through a
bearer sync code (Theme 9 v2, below). The feature stores:

- **Order tally** (`faves.order.v1`): `cart.js` — pure grouping/total maths
  (`groupByVenue`, `orderTotal`) + a thin injectable store; `cart-ui.js`
  injects a floating order button + dialog on every screen and a `+ / −`
  stepper on restaurant dish rows. A single shared `order` singleton keeps
  the menu steppers and the dialog in sync. Deliberately **not** ordering:
  no payment, no account, no backend — it hands off to phone/website
  (STRATEGY non-goal). Prices are an *estimate* (menu data flagged for an
  in-store refresh), captioned as such.
  **Unfinished lines** (ADR 0158): `order-finish.js` (pure) judges a line against
  the venue's *live* record (the line stores options, never group definitions);
  a line missing a `required` choice (ADR 0156) shows on the sheet with a
  words-first warning, a floor price and a total that says it is short, and
  `order-finish-ui.js` finishes it in place using the picker's own composer
  (`addon-warning.js` `configurationWarning`). `cart.js` `finishItems` re-keys
  the line and merges into an identical one. Menu pages hand their loaded record
  to the sheet (`noteVenueRecord`); other pages fetch it when the sheet opens.
- **Saved orders** (`faves.savedorders.v1`, Theme 26a, ADR 0154): `saved-orders.js`
  (store + sanitiser), `saved-recall.js` (pure: resolve a saved order against a
  venue's live record), `saved-orders-ui.js` (the save control in the order
  sheet; the list-and-recall block on the venue's menu page). A named order for
  one venue, **per person**, synced between that person's own devices. A line
  stores dish id and add-on option ids (plus a name/price snapshot), never a name
  or position as an identity; recall re-prices from today's menu and
  skips-and-names any line that
  no longer resolves (except a line missing a now-compulsory choice, which is
  landed and flagged, ADR 0158). A line that resolves at a different unit price is
  landed at today's and reported in `changed` (Theme 26c) — up or down, said in
  words — judged against the saved snapshot; no snapshot, no claim.
  **Synced since 26b (ADR 0177, superseding 0154 §3):** a named per-person
  `savedOrders` field in the snapshot, beside `SCOPED_BASE_KEYS` and not in it (so
  the store's sanitiser stays on the path), inside the profile-delete purge, merged
  by `mergeSavedOrders` — three-way by order id, an edit beats a delete, two orders
  sharing a name are both kept — and stamped `STORE_SCHEMA.savedOrders: 2` so an
  older build pauses rather than syncing around it. A copy with no list is "no
  opinion". The backup file carries it as the same named field.
- **Shopping list** (`faves.shopping.v1`, 17e, ADR 0124; per person and synced
  since 250/120, ADR 0178): `shopping.js` is `createOrder` over another key, a
  shopping line IS an order line (recipe as `venueId`, the raw ingredient key as
  `dishId`); `shopping-record.js` (pure) holds the key, the sanitiser and a line's
  identity. Read through `profileScopedStorage()` and in the profile-delete purge.
  A named per-person `shopping` field in the backup and the sync snapshot, merged
  by `mergeShopping` — three-way by line, a change beats a removal, new lines kept
  in the recipe's order by a rule symmetric in the two devices. The schema-2 step
  moved each device's list to whoever was active; `STORE_SCHEMA.profiles: 2` is
  what makes an older build pause (it knows no `shopping` store to pause on). A
  copy with no list is "no opinion".
- **Activity log** (`faves.activity.v1`, Theme 32a/32d, ADR 0164): `activity.js` —
  an append-only ring buffer of `{ at, kind, subject: { venue?, dish?, label? },
  from, to }`, the newest `ACTIVITY_CAP` (500) kept, the label snapshotted at write
  time. **Per person and on this device only**: outside `SCOPED_BASE_KEYS` and the
  sync snapshot (a test fails if `sync.js` names it), inside the profile-delete
  purge and a replace import; the backup file carries it as a named per-person
  `activity` field (`localOnly`, merged by union). Honest by the owner's ruling: no
  per-entry delete, entries frozen, `clear()` the only deletion. Recorded by the
  singletons only, after their own write, never throwing: favourites, ratings, the
  order tally, profile switch, settings. **`settings.change` names the dial, never
  the value** — enforced in `makeEntry` (a closed list of eight dials; from/to
  discarded), so no allergen or diet value can reach it. No screen yet (32b).
  **System events (32c)**, `system-events.js`: `app.updated` and `data.updated`
  (from/to the worker's own shell stamp and data generation, asked via
  `askController`) are logged once per transition, measured from a device-level
  baseline `faves.seen-versions.v1` (in `personal-data.js` `EXCLUDED`, so in
  neither the backup nor sync; wiped by Delete everything, after which the next
  load re-seeds it and logs nothing); `cache.refreshed` is logged by Settings'
  refresh through `forceRefresh`'s injected `onRefreshed` hook.
- **Favourites** (`faves.favourites.v1`): `favourites.js` — a set of
  hearted venues + dishes (denormalised so the view renders from storage
  alone; the deep-link href is derived from the shared `slug`).
  `favourites-ui.js` is the `♥` toggle; the home "Favourites" view reuses
  the search panel's grouped renderer (`results-view.js`).
- **Ratings** (`faves.ratings.v1`): `ratings.js` — the viewer's own 1–5 marks
  on venues + dishes, a flat `{ key: 1..5 }` map keyed like favourites,
  clamped/sanitised on read. `ratings-ui.js` is the keyboard-operable ★★★☆☆
  slider control (tap/drag/arrows; personal, `--personal` violet) plus the
  static curated "Our rating"
  badge (`--accent`); rendered on the menu header + dish rows. Per-profile (a
  rating is personal); no averaging, no sharing, no public ratings (ADR 0013).
- **Settings** (`faves.settings.v1`): `settings.js` — dietary/allergen prefs
  (`diet`), the Halal/Kosher/Meatarian food preferences (`foodPrefs`, a
  top-level list and deliberately NOT inside `diet` — an older build's
  `sanitiseDiet` would strip it; ADR 0140), the two ranking distances
  (`favBoostKm`, `farKm`), the reo
  language, the maps app, and `units` (metric | imperial), clamped/sanitised on
  read so a bad value can't break the sort. `units` is a **display** choice
  only: `units.js` converts km→miles and °C→°F at render, the stored dials stay
  kilometres and the recipe data stays °C, so nothing stored drifts (ADR 0029).
  What it resolves to is a usage table `{distance, oven, cooking}` by region
  (ADR 0087): `cooking` (ADR 0170) is recipe quantities, and only the US
  converts — `cooking-units.js` rewrites a scaled ingredient line into US cups,
  spoons, quarts, ounces and pounds, after the 17a scaler and never volume to
  weight, and a line it cannot spell within 8% is shown as written and marked;
  `step-units.js` (ADR 0172) does the same for the measures inside method steps —
  tins to whole inches, thicknesses to a ruler grid, volume and weight by the
  same `spell` — for the recipe page, cook mode and the collection preview;
  `vessels.js` (ADR 0175) puts a scaled recipe's tin suggestion beside the step's
  own words, then `convertStep`, so the two cannot disagree about a unit;
  `step-amounts.js` (ADR 0179) runs before both and writes the ingredient list's
  figure into the step that names it ("Cream the 125g butter"), only where the
  words leave no doubt, and scales an amount the step states for itself;
  `menu-units.js` (ADR 0173) does the dish's own measures on a RESTAURANT menu,
  BESIDE the venue's words (`12 inch (30 cm)`; a US reader's `330ml (11 fl oz)`),
  at render on the menu screen only — the order line, share text, search index and
  allergen tagger keep the raw text — with `measure` on the dish as the exception;
  `settings-ui.js` is the ⚙ dialog — an index of topic rows drilling into
  single-topic panels, each row subtitled with its current value, plus the
  profile switcher (ADR 0025). A new topic is one `TOPICS` entry + its panel.
- **Profiles** (`faves.profiles.v1`): `profiles.js` — the registry + the
  profile-scoped storage wrapper the two stores above read through. See the
  profiles paragraph and ADR 0012.

- **Export / import** (no key of its own): `personal-data.js` —
  `collectPersonalData` gathers the whole layer above into one versioned,
  serialisable object, reading the *device* storage directly so it sees
  **every** profile, not just the active one. Settings → "Your data" writes it
  out as a dated JSON file (`Blob` + `<a download>`). What it refuses to carry
  is the `EXCLUDED` table in that module and nothing else — the Near-me origin,
  cook-mode ticks and timers, the sync pairing and base, and the location-ask
  consent flag — and those keys also seed the skip-set of the catch-all sweep
  that gathers unknown `faves.*` stores, or the sweep would re-collect them.
  Named as a table rather than a list here on purpose: this paragraph said "the
  Near-me origin is excluded by name" while the table held five, and the consent
  flag was promised out of the export in two documents and in no code at all
  until 2026-09-08 (roadmap `490/020`). This is the same collect seam ADR 0017's
  sync blob and Theme 10's share grant reuse — though what is sealed there is
  `mergePersonal`'s output, which drops `other` entirely, so a store's exclusion
  from the file is what keeps it off the wire.
  The way back in is `parsePersonalData` → `planImport` → `applyPersonalData`
  (ADR 0030): merge by default, replace behind a confirm, and two things it
  refuses to guess — whether an incoming profile is an existing person (id
  alone is not proof: every device's first profile is `default`) and how a
  differing set of allergen/dietary prefs resolves. The plan returns those as
  `blocking` questions and apply errors rather than proceeding.
  `personal-io-ui.js` is the thin half — the file picker and the shared review.
  A second door, the `#xfer=` "transfer to another device" link of Theme 9 v1
  (ADR 0030), came in through the same seam until **2026-08-16**, when the owner
  removed it: it sat between the file backup, which restores a whole device, and
  continual sync, which keeps two devices in step, and did neither job. Gone with
  it: `envelopeFromTransfer`, `share-codec.js`'s `encodeTransfer`/`decodeTransfer`
  and the `#xfer=` fragment, and the receive dialog that was wired on all three
  screens. ADR 0030's import half stands unchanged.

- **Cross-device merge** (no key of its own): `sync-merge.js` — the client half
  of Theme 9 v2 (ADR 0017), specified by **ADR 0060**. Pure and storage-free:
  `mergePersonal(base, mine, theirs)` over three `collectPersonalData()`
  snapshots, where `base` is the state at the last successful sync. It is **not**
  `applyPersonalData`: that path is additive on purpose (a watched, one-shot
  import), and applied continually the additive rules make un-hearting
  impossible. Keeping `base` is what tells a *deletion* from an
  *addition* — no timestamps, no tombstones, no stored-shape change. Every
  tie-break is a function of the values alone, **including the array order**,
  because both devices run the same merge and anything asymmetric never settles.
  Diet conflicts block and carry a union provisional so a pending question never
  leaves a device un-warned; the order tally and which-profile-is-active are
  deliberately not synced. Imported by `sync.js` (the engine below).

- **Cross-device sync, the engine** (`faves.sync.v1`, `faves.sync.base.v1`):
  `sync.js` + `sync-start.js` + `sync-ui.js` — the modules that *run* the parts
  below. **One operation, not two**: `syncNow()` reads the blob, merges it
  against this device, writes it back under `If-Match`, and only then records
  the base. A push is that cycle triggered by a local change (debounced 20 s,
  flushed on `visibilitychange`); a pull is the same cycle on foreground. The
  **base snapshot** is load-bearing — without it `mergePersonal` cannot tell a
  deletion from an addition — and it is written *only* after a write the server
  accepted, never after a merge that was not pushed. `writeSnapshot()` replaces
  each store rather than merging, which is what lets a deletion travel;
  `applyPersonalData` is additive and is deliberately not used here. Every
  failure path degrades to local-only. `sync-start.js` is the ignition, imported
  by all three screens; it exists as its own named file because the failure it
  fixes was an *absence* — every other part was built, tested and green while
  nothing imported any of it.
  **Three guards from 510/320 (ADR 0152).** A heart, rating or note on a moved
  recipe's old id follows it to the moved id (`recipe-move.js`
  `followMoves*`, from the person's own cookbook) on every store read and
  write, every collect, and all three merge inputs. A person both sides hold,
  with no base covering them and extras on this device, is never merged
  silently: the cycle stops and asks (`baselessPeople`), the question is kept
  in `faves.sync.v1` as `ask`, and no cycle runs until it is answered. The
  syncs that did something are kept in `faves.sync.log.v1` (`sync-log.js`,
  last 20, device only, excluded from backups) and shown in Settings.
- **Sync's encryption and its code** (no key of their own): `sync-crypto.js` +
  `sync-code.js`, specified by **ADR 0061**. The sync code is a 65-bit
  Crockford-base32 bearer secret with a mod-29 check symbol, minted from
  `crypto.getRandomValues`. It is used directly as neither name nor key:
  HKDF-SHA-256 under two different labels derives a 128-bit `blobId` (which the
  server is told) and a non-extractable AES-GCM key (which never leaves the
  device), so the two are independent. Blob wire shape is
  `[version][12-byte IV][ciphertext‖tag]`, fresh IV per seal; `openBlob` returns
  `null` rather than throwing for a wrong key, altered bytes or a truncated
  read. Both imported by `sync.js`.
- **`worker/`** — the Cloudflare Worker + KV blob store (ADR 0017, authorised by
  the owner 2026-08-16). Outside `site/`, so it is not shipped, not precached and
  not covered by the zero-dependency rule, which governs the served artefact. It
  is a dumb ciphertext store: `GET`/`PUT /v1/blob/<blobId>` and, since
  510/050, the recipe buckets `/v1/blob/<blobId>:r<n>` (⏳ built, **not yet
  deployed** — `worker/README.md` says what is owed), strict id
  validation, a 256 KiB streamed body cap, a 180-day TTL refreshed on write,
  `If-Match` compare-and-swap, an origin allowlist, and no logging of anything.
  ⏳ **Since 510/340 (ADR 0151; built, not yet deployed)** each user's copies
  live in one Durable Object (`SyncStore`, SQLite storage) named by the
  `blobId`, so a read always sees the latest write and `If-Match` is a true
  compare-and-swap; KV is read once per user to import (no earlier than five
  minutes after the deploy) and otherwise only mirrored for rollback
  (`KV_MIRROR`). Expiry is per copy, 180 days from its last write or re-arm,
  with the same re-arm rules as the KV Worker, freed by an alarm.
  **Deployed 2026-08-16** at the endpoint `sync.js` names; the deploy
  credential and ids live in the estate root, never here — `worker/README.md`
  holds the steps and `wrangler.toml` keeps placeholders on purpose. A redeploy
  is one `wrangler deploy` from a config filled outside the tree.

**One user schema, upgraded before anything reads it** (roadmap 510/040, ADR
0145/0146). `USER_SCHEMA` (`user-schema.js`, replacing `FORMAT_VERSION`) is
the shape of the whole layer. This device's storage records it in
`faves.schema.v1`; a backup, the sync copy and the sync base carry it as `v`.
`upgrade-start.js` is the **first import of every page's entry module**, and
imports nothing that reads a store, so `upgradeStorage` runs before any store
module is evaluated: it works on an in-memory copy, saves every `faves.` key to
`faves.upgrade.snapshot.v1` first, writes the difference, and puts everything
back if a write fails. The snapshot goes on the load after a page of the new
version has finished its first render (`markUpgradeRan`). Backups and sync run
the same chain's `snapshot` half. Per-store numbers (`STORE_SCHEMA`) stay: a
step that reshapes a store bumps that store's number, which is what sync
pauses on. The first real step is schema 1 → 2 (roadmap 250/120, ADR 0178): it
moves the device-level shopping list into the active person's profile, deciding
"active" with profiles.js's own sanitiser from `profile-registry.js`, the
registry's pure half, which the chain may import. The only modules allowed to
write storage are listed in
`tests/storage-writers.test.js`; past versions' data sets live in
`tests/fixtures/` forever.

**Personal recipes, and sync in buckets** (roadmap 510/050, ADR 0146 §2).
`faves.recipes.v1` (`recipes.js`; the record is `recipe-record.js`, pure) is
the device's cookbook: one record per recipe in the published recipe shape,
keyed by a `u:` id a published slug can never be. Device-level, like the
order; hearts, ratings and notes on a recipe stay per person. All personal
recipes belong to the virtual collection `u:mine`, so a heart is
`d:u:mine u:<slug>` and the page is `recipe.html?id=u:mine&dish=u:<slug>` —
every existing link builder already writes that. The recipe page reads it
from the store (no fetch); `recheckReferences` never asks the network about
one. Backups carry a named `recipes` field (merge adds, yours win). Sync
keeps the **core copy** as one all-or-nothing write and puts recipes in
**8 buckets**, `<blobId>:r0…r7`, by a hash of the id (`sync-buckets.js`),
each padded to a 4 KiB multiple and all eight written once any recipe
exists. The core copy's `recipeBuckets` records each bucket's version; a
GET of the core copy with `?buckets=8` returns the Worker's own report in
`X-Faves-Buckets`, and a bucket is read only when its reported version is
not the one last agreed — which also catches one written without its core
update. The base keeps a hash per recipe (`recipeHashes`), not a second
copy. A Worker that reports nothing leaves recipes on the device. Any write
re-arms the expiry of every copy under the user key more than 30 days past
its last write. `recipe-move.js` is the move map for the owner's one-off
import (hearts, ratings, notes, ticks and shopping lines follow a recipe to
its `u:` id); nothing runs it yet.

**Your own recipes on screen** (roadmap 510/290, 300, 310). Three surfaces read
the cookbook at render or query time and persist nothing of it: the Cook at
Home page folds it into the menu (`cookbook-menu.js`: a recipe whose `section`
names a published one sits in it, after the published ones; any other gets a
section of its own); Favourites lists a hearted one inside the Cook at Home
group (`groupFavourites`); and the home search merges it into the dish list
per query (`search.js` `withCookbook`), never into `search-index.json`. A row's
venue is decided by its own id (`isPersonalId`), so the heart, rating and link
are `u:mine`'s wherever it is listed. Every surface labels it with
`ownerLabel(kind)` (`favourites-ui.js`; `OWNER_TEXT` holds the words — "My
recipe" today, and "Our recipe" for a shared one is a second line there and an
`owner` kind on a search entry). An untagged recipe is "not stated": nothing
adds a tag, and a diet word finds only what carries it.

A `storage` event keeps other tabs in step (favourites/settings keys are now
namespaced by the active profile; a registry change re-points them). Recipes
(Cook at Home) can be
*favourited* but carry no order stepper — that collection is for cooking,
not an order to read down the phone. This layer is the reusable seam for
later local-only features and the bridge to the health app (roadmap Themes 5–6).

## Service worker strategy

- **The shell** is precached on install into one versioned cache (ADR 0015):
  `faves-shell-<SHELL_VERSION>` → the three HTML shells, CSS, JS,
  `site.webmanifest`, icons. Install skips an already-complete cache and
  uses a `__cache_ready__` sentinel so an interrupted install rebuilds
  rather than serving a half-filled cache. Every install, first or update,
  fetches the shell with `cache: "no-cache"`: the server's 304 or the new
  bytes, never a stored copy on the browser's say-so (ADR 0149 for the first
  install, ADR 0150 for updates; `precache_check` reproduces the 2026-08-16
  incident to prove it, and `tools/etag_survey.py` showed across real deploys
  that Pages' ETag changes exactly when the bytes do). Data keeps
  `cache: "reload"` (ADR 0056). **Cache-first.** Any byte change
  to `sw.js` triggers the browser's SW update cycle; `SHELL_VERSION` decides
  whether the shell rebuilds. **Lockstep:** any `site/` change outside
  `site/data/` → bump `SHELL_VERSION`.
- **The data** (everything under `site/data/`) lives in ONE PERMANENT STORE,
  `faves-data`, keyed by **content fingerprint** — roadmap 510/030, ADR 0145
  as revised by ADR 0146. There is **no `DATA_VERSION`** (retired; a
  `check_versions.py` refusal stops it coming back).
  - **Fingerprint** = first 12 hex digits of the SHA-256 of a file's exact
    bytes, written by `tools/gen_summaries.mjs` (its one writer).
    `site/data/catalogue.json` carries the four fixed files' (index, fx,
    summary, search index) with a `schema` number; each record in
    `summary.json` carries its venue file's as `h`. `--check` in CI proves
    them current — the gate that replaced the version lockstep.
  - **A sync** fetches the catalogue (`cache: "reload"`, ADR 0056), stops if
    its own fingerprint is the one already held, else fetches ONLY the files
    whose fingerprint moved as `<path>?h=<fp>`, **hashes each on arrival**
    and refuses any other bytes (Pages' HTML stand-in, ADR 0100; a
    mid-deploy mix). New files are written beside the old; then **one
    pointer record** (`__data_pointer__/v<schema>`) naming the whole set is
    written last — the switch. Reads go through the pointer, so a
    half-written sync is unreachable; what no pointer names is swept at the
    next sync's start and after every swap. The rates are the one soft
    file: a failed `fx.json` keeps the old copy and leaves the pointer
    marked incomplete so the next check retries it.
  - **`?h=` is not immutable on the server** — `site/_headers` matches paths,
    not query strings, so it is `max-age=0` like any data file. What saves
    the download is the phone already holding those bytes.
  - **Reads are store-first**: a data request is answered from the held set;
    a path the set does not name (a venue newer than the last sync) goes to
    the network and is never stored — only a sync writes the store.
    `_fresh` rechecks (ADR 0020) go straight to the network, never stored.
  - **When a sync runs:** at install (a worker may activate only with a
    complete set for its schema); on a data read, but **not within ~3 minutes
    of the last check that succeeded** (`DATA_CHECK_WINDOW_MS`, roadmap
    510/180, ADR 0148 — the time is a `__data_checked__` record in the store,
    so it survives the browser stopping an idle worker) and coalesced in
    memory to one per 10 s; on resume (`sw-register.js`'s 5-minute gate posts
    `SYNC_DATA`, which ignores the window). One sync at a time across workers
    (Web Locks, with a per-worker chain where the API is missing).
  - **How fast an edit reaches an online phone:** the first data-reading
    screen opened after the deploy is live **and outside the ~3 minute
    window** starts the sync (a resume starts it at once); that screen
    renders the set it held, and the **next** screen opened after the switch
    shows the edit (`tools/fetch_check.mjs` asserts both; the switch came
    359 ms after the navigation on a local server). A PWA resumed from the
    app switcher checks at most every 5 minutes. Before 510/030, reads were
    network-first, so an online phone saw an edit on its very next read —
    one screen sooner — at the cost of a request per data read.
  - **What an update costs** (per-file gzip, 2026-09-30): one menu edit and
    one hours edit → 4 requests, ~15.6 KB (catalogue, summary, two venue
    files), was 61 requests, ~327 KB; an FX refresh → 2 requests, ~0.8 KB;
    nothing changed → 1 request, 140 B. An edit that changes dish TEXT also
    refetches `search-index.json` (~116 KB) — the one file not yet split.
- **The version constant is dated on NEW ZEALAND LOCAL TIME** (there were
  two until 510/030 retired `DATA_VERSION`)
  (`YYYY-MM-DD.N`, `N` counting that day's bumps from `.1`). Written down
  2026-09-07 because it was practised and never stated: the convention was
  carried entirely by each session copying the previous value's shape, and
  `tools/check_versions.py` enforces only that the constant *changed* — it
  never parses the date, so a mis-dated stamp passes every gate.
  🚩 **This deliberately disagrees with record filenames, which are UTC**
  (CLAUDE.md's concurrency clause: `YYYY-MM-DD-HHMM-slug.md`, `HHMM` from
  `date -u`). New Zealand is UTC+12, so from midday UTC the two name
  different days — verified 2026-09-07, when commits stamped `2026-09-07.x`
  at 00:51 and 02:51 NZST were still 2026-09-06 in UTC.
  🔑 **Local is the right clock for these and the disagreement is not a
  defect to repair.** `git log`'s author dates here are local (`+12:00`) and
  agree with the constants, so it is the filename rule that is the outlier —
  and that rule is atelier's, not ours to change. Moving the constants to
  UTC would make the next stamp appear to go *backwards* for twelve hours,
  which is worse than the disagreement.
  📌 Recorded here and in CLAUDE.md rather than in ADR 0015: that ADR is
  **accepted**, and this repo's rule is *never edit an accepted ADR's
  substance — supersede it*. Adding a convention it never stated is
  substance, and the fact is not worth an ADR of its own.
- Photos: cache-on-demand with a size-capped runtime cache
  (`faves-img-v1`, version-free so it survives every bump).
- **Update flow** (ADR 0027): `sw-register.js` calls `registration.update()`
  when the page becomes visible or regains focus, throttled to once every
  five minutes — a resumed standalone PWA performs no navigation, so nothing
  else would ever check. A new worker **holds in `waiting`**; a notice
  offers it, and the tap posts `{type:"SKIP_WAITING"}` and reloads on
  `controllerchange`. No unconditional `skipWaiting()`: that served new
  assets to a page still running old modules. Ignore the notice and the
  worker activates on the next cold start. Settings → **Refresh & reset** →
  **Refresh menus and app** is the escape hatch (it is its own topic, not part
  of "Your data" — Theme 15 split it out; ADR 0033): clears the shell + data
  caches,
  unregisters the worker, reloads — refuses when offline, never touches
  `localStorage`.

## Constraints

- No external requests at runtime from our own code: no CDNs, no web
  fonts (system font stack), no analytics of our own. Everything
  self-contained → fast, private, offline-safe. The one exception is not in
  `site/`: Cloudflare injects its cookie-free Web Analytics beacon at the
  edge (zone-wide auto-install on `myspot.nz`), allowed and disclosed on
  the owner's ruling — ADR 0134.
- JavaScript is enhancement-heavy but the shells must still render a
  usable restaurant list if a module fails: fail soft, show data.
