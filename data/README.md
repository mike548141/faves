# `data/` — the research store

**Nothing in this directory is served, and nothing in it is downloaded by the
app.** It sits outside `site/`, so the static file server never sees it and the
service worker cannot precache it. That is the whole point.

The owner ruled on 2026-08-16, in two parts:

1. **Data the app will never render — now or in a future feature — must not be
   in the app's dataset.** It is still kept, here, for research, analytics and
   history.
2. **Ownership and contact information may be recorded**, bounded by
   provenance: only what is in the public domain, or what was purposely given
   to us for use in Faves.

## Why a second store rather than one

`site/data/restaurants/<id>.json` is a **payload**. The service worker
precaches every one of those files on first visit, so a field added there is
downloaded by every phone whether any screen reads it or not. The cost is small
per field and invisible per change, which is exactly how a payload rots.

This store is a **record**. It is allowed to grow, to carry provenance and
working notes, and to hold shapes the app has no use for — a company that owns
four venues is one record here, not four copies of the same company smuggled
into four venue files.

The cut between them is **rendered / not rendered**, not *current / historical*.
A date that the app shows (the age caveat on a price, ADR 0036) stays in the
payload. A price that was superseded three refreshes ago does not.

## Layout

This is what is on disk, and what writes and checks each part. It was wrong for
a year — it described `entities/`, `people/` and `history/venues/` as if they
held something, and did not mention three stores that do (found by the Theme 38
cold review, 2026-09-07).

| Path | Holds | Written by | Checked by |
|---|---|---|---|
| `ownership.json` | the edges — who holds what, in what role, since when | by hand | `tools/registry.py` |
| `entities/<id>.json` | an organisation: company, trust, partnership, sole trader | by hand | `tools/registry.py` |
| `people/<id>.json` | a natural person, under the provenance rule below | by hand | `tools/registry.py` |
| `history/prices/<venue>.json` | superseded price entries, appended forever | `tools/split_data.py` | `split_data.py --check` |
| `history/dishes/<venue>.json` | dishes confirmed off the menu, kept whole | `tools/split_data.py` | `split_data.py --check` |
| `estimates/recipes.json` | estimated times and serving sizes, with their workings | by hand | `tools/recipe_estimates.py --check` |
| `cooking-times/scaling-rules.json` | sourced research: what happens to a cooking time when a recipe is scaled, per case, with food-safety floors (roadmap 250/100; nothing renders it, nothing built on it) | by hand | a JSON parse only; no tool yet |
| `images/<venue>.json` | provenance and rights for every photograph the app ships | by hand | `tools/check_records.py` |
| `withdrawn/<venue>.json` | rows pulled from the payload **by policy**, not by the shop | by hand | `tools/check_records.py` |
| `products/<id>.json` | packaged products off the owner's own pantry photographs (ADR 0090) | `tools/products.py` | `tools/products.py` |
| `intake/not-products.json` | capture bursts that were read and are deliberately **not** a product — the recipe pages and the menu leaflet | by hand | `tools/products.py` (shape) + `--coverage` (against the photographs) |
| `intake/name-index.json` | what the prior food exports in `intake/ingredients/` **name** — names and source file only, no nutrition | `tools/intake_index.py` | `tools/intake_index.py --check` |
| `intake/menu-sources.json` | the **provenance** of the material each venue's menu was read from: file name, capture date and time, device, GPS presence (ADR 0107) | `tools/check_provenance.py --rebuild` | `tools/check_provenance.py` |
| `intake/recipe-sources.json` | the **provenance** of a recipe read off a **web page**: URL, fetch time, SHA-256 of the page as fetched, the page's own dates, and what was adapted. `menu-sources.json` cannot hold these, because its rebuild regenerates it from the photos and PDFs in `intake/` | by hand | **nothing yet**: a JSON parse in `validate.py`'s sweep at most. No tool checks that each web-sourced recipe has a row |
| `bookings/<venue>.json` | the **provenance** of a venue's booking link (`ordering[]` with `kind: "booking"`, ADR 0165): the venue's own page it was read from, a hash of that page as fetched, the link's HTTP status, what a headless render showed | by hand | `tools/validate.py` (both ways: a link without a row, a row without a link, a status not 200, a source page that is not the venue's own website) |
| `intake/menu-web-sources.json` | the **provenance** of venue-menu rows re-read from a venue's **own web page**, on the owner's direction: URL, fetch time, TLS result, SHA-256 of the bytes as fetched, what the page said, and whether it agreed. Same shape as `recipe-sources.json`, and for the same reason (`menu-sources.json`'s rebuild would delete a web row). The raw pages live in the primary checkout's gitignored `intake/menus/<venue>/web/` | by hand | **nothing yet**; `backup_intake.py` must read this file's `sha256` rows to select them |
| `substitutes/generic.json` | curated generic ingredient substitutes (ratio, role, what changes, allergen and diet effect, safety, cited sources) for roadmap 250/070. Not rendered by anything yet; see `substitutes/README.md` | by hand | **nothing yet**; parsed by hand at compile time |

**`intake/` here is a record ABOUT the intake, not a copy of it.** The intake
itself (`intake/` at the repo root) is gitignored and stays that way; these
files hold what a reader needs once the raw material is no longer at hand.

`menu-sources.json` is what lets a guard run where the raw material is not.
`verified` is the date `refreshCaveat` ages, so a date fresher than the
evidence delays the refresh warning by exactly its own error — and one shipped
that way (Simmer, 13 days). The record carries **no coordinate and no pixel**:
64 of the 68 files it describes carry GPS, this repo is public, and ADR 0090
measured 137 product photographs carrying GPS on a private address. 🚩 The
owner asked for the **original evidence** to be kept as well. It is not here
yet, deliberately: four photographs are 32 MB and git history is permanent, so
the per-evidence-type size rule and the strip-or-refuse rule are decided before
the first image lands, not after (roadmap `340/250`).

`not-products.json` exists so that "read, and it is not a packaged product" can
be said out loud. Without it the 26 recipe and menu-leaflet photographs are a
permanent gap in the coverage report, and a check that can never reach zero is
one nobody runs. A row carries what the images hold, who read them and when: it
is evidence that somebody looked, not a way to make a burst stop counting.

`name-index.json` is the index ADR 0090 promised and did not write. 🛑 **No
nutrition figure from those exports is recorded, ever.** ADR 0090 measured them
wrong where it mattered — a sweetcorn percentage recorded as 62% where the label
reads 48%, with two ingredients dropped — so copying their numbers in would
launder bad data into this repo behind its own provenance rules. The index says
*what was collected*; the packet is still the source. `conversation_export_partial.json`
is excluded entirely (eating events, ADR 0090 rule 2), and the four rows that
carried a household attribution or a personal dietary note are recorded with
that part removed and a `redacted` note saying so.

**`entities/` and `people/` do not exist yet**, and that is the honest state
rather than a gap: `ownership.json` holds `{"edges": []}`, no ownership fact has
been recorded, and `registry.py` defines and enforces the shape the first one
will take (`tools/test_registry.py` builds them synthetically to prove it). They
are listed here because the shape is decided, not because there is anything in
them. **`history/venues/` was never real** — nothing has ever written it and
nothing reads it; it is gone from this table rather than waiting to be filled.

Every record keys on the venue `id` already used in
`site/data/restaurants/<id>.json`, and a venue id can be corrected — so the
history reader follows a record's `formerIds` before concluding a venue has no
history, and `split_data.py --check` fails on a history file **no venue read**.
Within a venue, a history row joins to its dish on `sectionId` and `dishId`
(ADR 0099), never on the heading and the name, so a rename ADR 0051 and ADR 0058
both permit cannot orphan a price series.

The link is one-way and read from this side only: **no file under `site/` refers
to anything in here**, so the payload needs no new field and no migration to
gain an owner.

## The provenance rule — mandatory, and checked

Every `people/` record and every contact detail carries a `source` saying how we
came by it. Two values are legal, and nothing else validates:

| `source.kind` | Means | Example |
|---|---|---|
| `public-record` | Published by an authoritative public register | NZ Companies Office, NZBN |
| `given` | The person or organisation gave it to us for Faves | an owner emailing their contact details |

A `source` needs `kind`, a `recorded` date, and enough of a `ref` that a later
session can re-check it without guessing. A record that cannot say where it came
from is not a record we are allowed to hold — `tools/registry.py` errors, it
does not warn.

**What is deliberately not collected**, because the ruling did not authorise it:
home addresses of natural persons, dates of birth, and anything about a person's
health or finances beyond the shareholding a public register already states. The
ruling named name, email and phone, for contacting a person or organisation.
Widening that is the owner's call to make, not a session's to assume.

## This is a public repo

Everything here is published to the world on push, and git history is published
with it — a record removed later stays in the history. Read the ownership ADR
before adding a `people/` record, and if a detail's provenance is unclear, leave
it out and ask. Deleting it afterwards does not undo the publication.
