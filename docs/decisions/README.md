# Decision records

Short ADRs preserving the *deliberation* behind significant decisions —
the alternatives weighed, why they lost, and the evidence — which
`ARCHITECTURE.md` (current truth, compact) deliberately compresses away.

Write one when a decision (a) rejected a plausible alternative a future
session might re-propose, or (b) rests on evidence that took real work
to gather. Don't write one for reversible implementation choices — a
code comment covers those (the "comments say why" rule).

Format: one file, numbered `NNNN-slug.md`, about half a page. Sections:
**Status** (accepted / superseded-by-NNNN), **Date**, **Context**,
**Decision**, **Rejected** (each alternative + why it lost),
**Consequences**. Never edit an accepted ADR's substance — supersede it
with a new one.

**Allocate `NNNN` at merge, never in a worktree.** The number is a shared
counter, and "highest in the directory, plus one" reads a value that a parallel
session may already have taken. Draft with a placeholder and fix the number when
you merge to `main`. This is not hypothetical twice over: three parallel agents
all took `0031` on 2026-07-23, and **0025 is currently used by two unrelated
accepted records** — `0025-settings-index-and-panels.md` (2026-08-08) and
`0025-infer-allergens-by-default.md` (2026-08-09), found 2026-08-15. **Owner
ruled 2026-08-15: both stay.** Renumbering would rewrite an accepted record's
identity and break 24 inbound references plus any external link, on a public
repo — dearer than the oddity. So `0025` is permanently ambiguous: **cite an ADR
by its file path, never by bare number.** Numbering carries on from the highest
in the directory as usual; 0025 is simply used twice.

🕳️ **0082 is a permanent HOLE — leave it empty, do not "fix" it.** On
2026-08-16 two sessions each pushed a record stamped `0082`, `main` went red for
everyone, and **both then politely renumbered to the next free number and both
landed on `0083`** — red again, five minutes later. The survivors are `0083`
(the location ask) and `0084` (the vibe vocabulary); nobody reclaimed `0082`. A
number that was briefly two different accepted records in git history is better
left vacant than reused, and `check_decisions.py` counts records rather than
contiguity, so the gap costs nothing. The index simply runs 0081 → 0083.

🎯 **The rule that came out of it, because "check before you write" did not
survive contact:** allocate, **push**, and then run `python3
tools/check_decisions.py` **immediately AFTER the push** — never only before.
Checking before is checking a shared mutable counter whose value expires within
minutes; the post-push check is the only step that closes the window. If it does
collide, **move whichever record has FEWER inbound references**, not whichever
landed second: this file's own objection to renumbering is the cost of breaking
references, so cheapest-repair beats precedence — especially while `main` is red.

🕳️ **`0079` is also a hole, found by the 2026-08-17 cold review.** Unlike
`0082` above, no session's commit history, PR or record explains it — the
index simply has nothing between `0078` and `0080`. Grep across the whole
repo (`docs/`, `tools/`, `site/`) finds `0079` nowhere except the review
that found the gap. Documented rather than chased further, on the same
reasoning as `0082`: `check_decisions.py` counts records, not contiguity,
so the gap costs nothing, and a session that later "fills" it would be
guessing at a number that was never claimed rather than recovering one
that was. Left vacant.

**Add the index entry in the same commit as the record.** The collision above
survived because `0025-infer-allergens-by-default.md` was never indexed here,
and this index is the one place a duplicate number is visible. An unindexed ADR
is invisible to the next person allocating a number.

Records 0001–0004 were backfilled 2026-07-08 from decisions already made
and recorded in `ARCHITECTURE.md`/`STRATEGY.md`; they capture the
deliberation those compact docs omit.

## Index

- [0001](0001-zero-build-vanilla.md) — zero build step, vanilla
  HTML/CSS/ES-modules, no framework
- [0002](0002-json-per-restaurant-git-as-cms.md) — one JSON file per
  restaurant, git as the CMS (no database, no admin UI)
- [0003](0003-recipes-as-kind-not-separate-type.md) — Cook at Home as a
  `kind:"recipes"` record reusing the venue shape
- [0004](0004-cloudflare-pages-subdomain.md) — Cloudflare Pages at a
  subdomain, not S3 and not a path prefix
- [0005](0005-native-maps-handoff.md) — native maps handoff (Apple
  Maps / Android `geo:` / desktop Google) at exact coordinates, not one
  vendor's web map
- [0006](0006-hours-model-and-timezone.md) — structured per-day hours
  (intervals, splits, "late"), live status computed in NZ time not the
  device clock
- [0007](0007-pairings-not-meal-reorg.md) — recommended pairings
  (`goesWith` deep-links) instead of reorganising Cook-at-Home around
  meals
- [0008](0008-sbom-committed-and-deterministic.md) — SBOM committed at
  `/.well-known/sbom.json`, deterministic and CI-checked
- [0009](0009-group-orders-share-urls-not-connections.md) — group
  ordering shares finished picks as URL fragments (share sheet / QR),
  not live connections (Bluetooth / WebRTC / backend-room rejected);
  records the owner's softened stance on a future lightweight backend
- [0010](0010-drive-time-directions-handoff.md) — the address maps
  handoff requests driving directions from the viewer's location (real
  live drive time), plus a rough straight-line "~N min" card hint
  (**part (a) superseded by 0016**; the "~N min" hint (b) stands)
- [0011](0011-multi-location-venues.md) — venues with several branches as
  one record + an optional `locations` array (shared menu), resolved by
  the nearest branch for distance / status / maps; not separate records
- [0012](0012-device-local-profiles.md) — device-local profiles (per-person
  hearts on a shared phone): a registry + profile-scoped storage wrapper,
  scoping favourites + settings by whole store; migration copies old data into
  the default profile; cross-device sync stays out of scope (Theme 6)
- [0013](0013-ratings-curated-and-local.md) — ratings: a curated household 1–3
  rating (optional data field, schema+render only, ships dormant) + device-local
  per-profile personal ratings; public/crowd ratings stay rejected (three
  non-goals), the online Google-rating edge function is a separate owner-gated
  item; direction ⚑ awaits owner ratification
- [0014](0014-pick-along-a-route.md) — pick along a route: an offline
  least-detour sort (added-distance haversine cost, best-branch resolution,
  detour leads / availability secondary) with suburb-or-place destinations (no
  geocoder, no stored address), plus a routed maps handoff (Google waypoint;
  Apple has none → venue-as-destination); live routed corridor stays rejected
- [0015](0015-split-precache-versioning.md) — split precache versioning: a shell
  cache vs a data cache with independent version constants, so a menu-data edit
  no longer re-downloads the whole app shell (and vice versa)
- [0016](0016-address-tap-pin-at-street-address.md) — the address tap opens a
  map *pin* at the venue's **street address** (Maps geocodes it exactly — stored
  coords sit ~100 m off, proven on R & S Satay), not driving directions;
  supersedes ADR 0010 part (a), keeps its "~N min" hint (b); address-targeting
  adopted for the route handoff's venue leg too
- [0017](0017-cross-device-sync-encrypted-blob-bearer-code.md) — cross-device
  sync of hearts/settings: v1 shareable-link seed (no infra), v2 continual sync
  via a Cloudflare Worker + KV holding **one E2E-encrypted blob per user**,
  debounced writes; softens the no-backend non-goal (backend permitted, accounts
  not), supersedes ADR 0012's "sync out of scope / needs a signed-in app" stance.
  **Addendum:** claim is pluggable over the one E2E store — **passkey + WebAuthn
  PRF** preferred (rides iCloud Keychain / Google passkey sync, no OAuth app, no
  dev-program fee, no PII, PRF supplies the E2E key), **bearer sync-code** (QR or
  word-code) the universal fallback; OIDC "Sign in with" rejected (leaves the
  E2E key unsolved). **Addendum 2:** once passkeys ship, drop the "no accounts"
  claim — a passkey is a credential, not an account; state what's not collected
  (no email/password/identity/tracking; E2E). Cross-person sharing → ROADMAP
  Theme 10, its own ADR
- [0018](0018-maps-app-preference.md) — maps app is a user preference (Apple /
  Google / Waze / "match my device"), not just platform detection; the web
  can't read the OS default. `geo.resolveMapsTarget` + a Waze provider.
- [0019](0019-ratings-five-star-slider.md) — ratings move to a **1–5** star
  tap/drag slider placed under the name (supersedes ADR 0013's 1–3 three-button
  scale + control shape). *(Owner later reopened the control design — ROADMAP.)*
- [0020](0020-favourite-reference-integrity.md) — favourite/rating **reference
  integrity**: never silently drop an unresolved ref, never claim "removed"
  without an online recheck (stale-cache vs deleted are indistinguishable
  locally). Proposed; build deferred + coordinated with ADR 0017 / Theme 10.
- [0021](0021-mode-aware-travel-hint.md) — **mode-aware travel hint** on the menu
  screen: walk under a 2 km crossover, drive at/above (5 km/h straight-line walk,
  no road-winding pad; reuses the drive estimate). Shown under the pickup address
  for the resolved nearest branch, only with a captured Near-me origin — no
  routing API (offline/zero-dep, consistent with ADR 0010/0001). Collect-dialog
  placement deferred.
- [0022](0022-publish-safety-review.md) — **publish-safety review**: the
  evidence that this repo is safe to make public, on `rpi` ADR 0009's six-gate
  template plus two gates this repo needed (the floor tightening on a public
  repo; the platform-settings audit). leakscan 101 → 0 by reasoned allowance —
  the findings are restaurant business data, which is the product. Full history
  and the records publish as-is (owner-ruled; fresh-root costed and declined).
  The flip stays owner-only — steps in [GO-PUBLIC.md](../GO-PUBLIC.md).
- [0025](0025-settings-index-and-panels.md) — **Settings is an index of rows
  that drill into panels**, not one long scroll. 1578 px and 31 controls at
  390 px had put the allergen chips, both distance dials and the reset below
  the fold; each row now carries its current value as its subtitle, so the
  state is legible before you open anything, and the index fits one screen
  (552 px). Accordions, tabs and scattering-to-where-they-bite all rejected.
  So was Escape-steps-back: measured, Chrome's close-watcher force-closed it
  two times in six.
- [0025](0025-infer-allergens-by-default.md) ⚠ *(second record with this
  number — see the note above)* — **infer allergens by default where
  confidence is high**, superseding [0024](0024-derived-allergen-tags.md)'s
  narrow three-rule exception on the owner's 2026-08-09 ruling. Inference is
  now the preferred behaviour and the burden moves onto *not* tagging: 542 tags
  applied across the corpus (251 stated, 291 derived), against 45 gluten and 1
  sesame before. **The one-way rule is the hard limit** — inference may only
  ever add a `contains-*` tag, never `gf`/`df`/`v`/`vg`, because inferring
  presence is fail-safe and inferring absence would assert safety from a guess.
- [0026](0026-pat-prerequisite-discharged.md) — **the PAT prerequisite is
  discharged and credential-root hardening is decoupled**, amending
  [0022](0022-publish-safety-review.md)'s consequences. No classic tokens exist
  on the account, so the archived *classic + broad* line is already historical —
  nothing to rotate. The AWS/Google/TrueNAS half moves to the estate roadmap:
  what it discloses is content-free. Also corrects 0022's reason for rejecting
  redaction — "reachable in every clone" is false here; the real cost is the 44
  stranded doc SHAs. **No pre-flip blocker remains.**
- [0027](0027-pwa-update-flow.md) — **a waiting worker and a notice, not silent
  `skipWaiting()`**. The worker used to take control the instant it installed,
  so an old page was served new assets from caches its own worker had just
  deleted; nothing reloaded, so an update was invisible anyway. It now holds in
  `waiting` until the page posts `SKIP_WAITING` on the user's tap. Auto-reload
  rejected (it costs the search query, scroll position and dietary chips —
  yanking a page mid-order); ignore the notice and the next cold start still
  lands it, as kill-and-relaunch always did.
- [0028](0028-report-compose-and-share.md) — **"tell us what's wrong or missing"**:
  a report is raised from the dish row, the venue contact card or the ⋯ menu, so it
  arrives carrying the venue id, the dish, the value on screen, the `verified` date
  and the device's own version stamps. Transport is **owner-ruled compose-and-share**
  — `navigator.share` and clipboard-copy as two first-class buttons, the composed
  text left on screen if both miss, no recipient baked in, no infra, works offline.
  A pre-filled GitHub issue and a Pages Function are **not rejected, just not
  first**. Non-negotiable: a report is a suggestion to the owner, **never a live
  edit** — tested across every report type.
- [0029](0029-unit-display-preference.md) — **metric or imperial is a
  render-time display choice**, never a stored one: the dials keep storing
  kilometres and the recipes keep saying °C, and only the words change.
  Imperial short distances read in yards (mirroring the metric 50 m ladder),
  the dials run on a round mile grid, and oven temperatures are swapped in the
  step text — one number, nearest 5°F, computed every time. Nearest-25°F dial
  stops rejected: it can serve a 170°C bake at 350°F. Storing converted values,
  guessing from the browser locale, and a whole-of-app "locale" switch (prices
  stay NZD) all rejected too. **The one-word preference is superseded by
  [0087](0087-units-resolve-as-region-x-usage-not-one-word.md);** the rest
  stands.
- [0030](0030-personal-data-import-and-transfer.md) — **importing your data, and
  transferring it to another device** (Theme 12b + Theme 9 v1). One applier
  behind both doors: merge by default, replace behind a named confirm, your own
  rating wins a conflict. Two things it refuses to guess — a profile match needs
  id *and* name to agree (every device's first profile is `default`, so a
  friend's export collides by construction), and differing allergen prefs are
  shown in full and chosen, never resolved. Transfer carries the **active
  profile only**, measured: the QR ceiling is reached at ~4 favourites, so the
  link is the path and the QR a bonus. Called transfer, never sync.
  **Proposed — owner to ratify.**
- [0031](0031-verified-carries-its-derivation.md) — **`verified` carries its
  derivation**: a sibling `verifiedBy` naming one of six **source classes**
  (`in-store` · `paper-menu` · `official-site` · `phone` · `delivery-app` ·
  `third-party`), at **record** level, with a per-reading `method` override
  already available on a price-series entry. Per-price rejected (acquisition
  is a session act, and the finer case already has a home); `verified` as an
  object rejected (four live consumers read it as a string, on installed
  phones); a confidence score rejected (undefendable numbers). No backfill —
  the two dated records carry methods `SESSIONS.md` evidences, and
  `validate.py` warns rather than errors on the rest.
- [0032](0032-ask-the-controller-for-its-version.md) — **ask the controlling
  worker for its version, don't infer it from cache names** (Theme 16f).
  Since [0027](0027-pwa-update-flow.md) dropped `skipWaiting()`, the newest
  cache can belong to a worker that is *waiting*, not serving — so About's
  stamp reported a version the page was not running. The page now asks the
  controller over a `MessageChannel` and it answers with its own constants;
  a waiting worker is asked the same way and reported as a **separate**
  fact, never merged into the headline. Falls back to the old cache-name
  read when there is no controller or it predates the protocol, so it is
  never worse than before. Narrowing the cache-name heuristic was rejected:
  it is still a guess, only a narrower one.
- [0033](0033-your-data-splits-from-refresh-and-reset.md) — **"Your data"
  splits into two rows**: the panel ADR 0030 flagged as tallest in Settings
  (1009 px, five actions in one summary) splits by data model, not the
  roadmap's file/cache-shaped cut — "Your data" keeps export/import/transfer
  (the personal data blob), "Refresh & reset" takes the app-cache refresh and
  the preferences reset (neither touches that blob). 607 px and 449 px after.
- [0034](0034-cook-mode-overlay-and-wake-lock.md) — **cook mode is a modal
  `<dialog>` over the recipe, and the wake lock is a lifecycle, not a call**.
  The native dialog supplies the focus trap, the inert background, Escape and
  focus restoration; a dedicated page (loses your scroll position) and an
  in-place mode (hand-rolls all of that) both rejected. `navigator.wakeLock`
  keeps a `wanted` flag and re-acquires on every `visibilitychange`, because the
  OS releases the lock when the page hides and never restores it. Unsupported
  (iOS < 16.4) and refused both degrade to silence. Two leaks found by driving a
  real headless Chrome — a sentinel dropped rather than released on hide, and a
  request landing after close — are fixed and tested. Steps saturate at both
  ends; wrapping rejected. Resuming a part-cooked recipe deliberately not stored.
- [0035](0035-one-noun-place-and-branch.md) — **one noun for one thing: a
  *place*, and a *branch* of one** (Theme 15b). Five nouns (place, venue,
  restaurant, spot, branch) collapse to two: **place** = a venue as the reader
  sees it (owner's steer, already the commonest word, and the only one that
  isn't false for Cook at Home); **branch** = one location of a place. The
  Settings → Distance pair is fixed by naming each dial's subject — "Hide
  places further than" vs "Show **a place's** branches within" — not by
  renaming both to "places", which would have made two different jobs read as
  one. *Location* rejected for a branch (collides with the reader's own
  location); the idiom "in one place" and the SEO meta descriptions
  deliberately left alone. `reo.js` moved in lockstep (`nav.allRestaurants`
  re-uses `fav.allPlaces`'s reviewed Māori); a pre-existing `service.all`
  collision flagged for the Phase 7 reo review, not guessed at.
- [0036](0036-refresh-caveat-reads-the-method.md) — **the "needs a refresh"
  caveat reads the method, then ages it** (Theme 13g; builds on 0031). Owner's
  ruling: a reading counts as a check when it came from the shop itself —
  `in-store`/`paper-menu`/`official-site`/`phone` trusted, `delivery-app` and
  `third-party` *always* caveat ("not third parties like delivereasy, uber
  etc"). Plus a **12-month** age limit, flagged in the code as a house default
  rather than an owner number and retunable on one line. Four distinct reasons
  (`never` · `unknown-method` · `untrusted` · `stale`) so one null stops
  standing for two different things; an unknown method caveats, because trust
  is a positive claim. TJ Katsu and Sushi Bi gain the honest dates the session
  log evidences, no longer withheld to keep a caveat on. A confidence scale, a
  per-method limit, and ageing the untrusted methods all rejected.
- [0037](0037-confidence-reads-both-ways.md) — **the confidence note reads
  both ways, and details carry their own date.** The ⓘ used to appear only on
  bad news, so its absence was ambiguous — "we checked last week" and "no
  comment" rendered identically. Now always present, tone only: ⚠ amber
  caution, ⓘ blue "checked in store". `verified` dates the **menu** and nothing
  else ([0031](0031-verified-carries-its-derivation.md)), so details got their
  own dated reading (`detailsVerified` + `detailsVerifiedBy`) rather than
  letting the note claim something nobody checked. The two tones sit 1.06:1
  apart in luminance, so **the glyph and the accessible name carry the
  difference**, never colour alone.
- [0038](0038-intake-provenance-from-the-file.md) — **intake provenance comes
  off the file, never off the import.**
  [0031](0031-verified-carries-its-derivation.md)
  said every reading carries *how* it was obtained but not where that answer
  comes from, so in practice the transcriber asserted it. A file's mtime is not
  the reading date (copying or syncing a photo rewrites it, silently claiming a
  fresher check than the evidence supports) and folder names are a guess. The
  method is now evidenced from the file itself.
- [0039](0039-cook-mode-gets-its-own-browser-guard.md) — **cook mode gets its
  own real-browser guard, gaps declared** (ROADMAP 17d; guards 0034).
  `tools/cook_check.mjs`, a sibling to `device_check.mjs` rather than a
  widening of it: the allergen safety verdict stays on its own line and its own
  exit code, and the shared CDP harness moves to `tools/lib/browser.mjs` so
  there is only ever one of it. The wake lock is observed by **instrumenting
  the real API** — headless Chrome 151 grants genuine sentinels — never by
  faking one, and the three things a headless browser genuinely cannot show are
  written into the tool's header instead of being papered over with assertions
  that would pass either way. Proven to bite by three deliberate breaks. Found
  a real defect on the way: Back at step 1 disables itself while focused and
  drops focus out of the dialog, killing the arrow keys.
- [0040](0040-nga-and-ngo-map-onto-the-closed-tag-set.md) — **"no gluten added"
  and "no gluten optional" map onto the closed tag set** as `gf` and
  `gf-option`, with the venue's own hedge kept verbatim in the dish
  description. Three pub menus (1841, The Borough, Southern Cross) print a
  gluten vocabulary the tag set doesn't have, and it is a group-wide legend
  rather than a one-venue quirk. Adding an `nga` tag lost on cost; leaving the
  dishes untagged lost because it discards a fact the menu *did* state and
  breaks the filter on exactly the menus that marked themselves up. Leaves a
  raised-not-patched gap: the site still cannot say a kitchen is shared.
- [0041](0041-a-dish-carries-its-own-open-questions.md) — **a dish carries its
  own open questions.** Per-dish `needs` replaces hand-typed "go and check this"
  prose in ROADMAP.md, which went stale the moment a fact came back — the same
  trap the stub count fell into three times. It also splits a meaning
  `price: null` was carrying twice: `?` now means "we couldn't read it", `—`
  keeps meaning "the shop prices it on application". Renders as its own `?` pill
  and never in the allergen tag row, which must not be diluted; `tools/needs.py`
  derives the worklist. Closed set written in three files, with a drift guard.
- [0047](0047-the-app-ships-only-what-it-renders.md) — **the app ships only
  what it renders.** `site/data/` is precached in full, so a field added there
  is downloaded by every phone whether a screen reads it or not. Superseded
  prices and departed dishes move to `data/`, the repo-only research store,
  and are kept forever there. Measured before acting: `priceSeries`/`priceNext`
  had zero consumers outside the module computing them, and the history cost
  648 B gzipped of a 56 KB payload — the case is the missing *rule*, not this
  year's kilobytes. `split_data.py --check` proves the two stores still
  reconstruct the original corpus, so relocation can't decay into deletion.
- [0046](0046-ownership-is-recorded-bounded-by-provenance.md) — **ownership is
  recorded, bounded by provenance.** The owner ruled (2026-08-16) that
  ownership and contact details — name, email, phone — may be held in `data/`
  and linked to venues, limited to what is in the public domain or was
  purposely given to us for Faves. Every record carries a `source` saying
  which, enforced by `tools/registry.py` as an error, because a bound that is
  only written down is not a bound. Widens the *no personal data* constraint
  for the first time on a public repo; home addresses of people and health
  detail stay absolutely excluded.
- [0050](0050-a-facet-link-filters-the-list-rather-than-searching.md) — **a
  facet link filters the list rather than searching for the word.** The owner
  asked for a venue's "Malaysian" link to open the search screen, which the
  reader knows and which has a ✕ to get back. Measured first: across all 51
  cuisines and areas the filter and a text search agree on 45, and on the other
  6 search never misses — it *adds*. "Pub" returns 6 places of which 5 are not
  pubs, because the haystack includes names and addresses. So the links keep
  filtering, and the escape the owner was actually missing was built instead (a
  dismissible chip beside the count). Owner ruled keep-as-is on 2026-08-16 and
  asked that the option stay open; the record carries the four-step switch and
  what switching costs, so the trade is never re-litigated from memory.
- [0048](0048-an-add-on-is-part-of-the-dish-you-are-ordering.md) — **an add-on
  is part of the dish you are ordering.** Measured before designing: 28 dish
  descriptions carried a priced add-on in prose, 63 an unpriced choice, 17
  dishes *were* add-ons wearing a dish's clothes, and 11 whole sections across
  9 venues were add-on groups rather than things you would order alone. The
  safety case was already proven by the corpus — `tag_allergens.py` correctly
  excludes add-on prose from inference, so every allergen named in an add-on
  was being dropped on the floor. Allergens union across a configuration and
  dietary claims intersect; an order line is keyed by its selection, so a dish
  configured two ways is two lines.
- [0049](0049-a-row-offered-as-an-add-on-is-not-printed-twice.md) — **a row
  offered as an add-on is not printed twice.** Converting a menu to structured
  add-ons left the source rows in place, so two venues printed their extras
  twice. The owner was given the cost first — those rows are named by stored
  hearts, ratings, `picks` and shared links — and ruled hide, because the menu
  a person is holding in the shop does not print "Extra halloumi" twice. A
  section may carry `addOnsOnly: true`; the rows stay in the data, and
  `validate.py` refuses the flag unless every row it hides is still reachable
  as an option.
- [0051](0051-a-dish-has-an-id-and-its-name-is-not-it.md) — **a dish has an id,
  and its name is not it.** The `name` was doing five jobs at once — URL anchor,
  `picks` reference, stored heart, stored rating, order line — and four failed
  silently under a rename. Not hypothetical: `slug(name)` was never unique
  within a venue (10 slugs, 22 rows, 3 records, every collision at a different
  price), so three elements shared `id="dish-cheeseburger"`, one heart covered
  all three rows, and the order tally charged **$56 for a $49 pair**. `dishId`
  is **required and seeded** rather than defaulted from the name, because the
  owner ruled identity must be immutable and an id recomputed from a mutable
  display name is not. Costs +12.6 KB gzipped, taken knowingly.
- [0052](0052-the-home-filters-collapse-into-one-sheet.md) — **the home
  screen's filters collapse into one sheet.** Measured before designing: 50.7%
  of a 390 px screen was chrome before the first result (58.4% arriving via a
  facet link), only 3 cards fit, and the bottom bar ate 14.5% at every scroll
  depth forever. The bar becomes one row — `Filters (n)` and `Pick for us` —
  and everything else moves into a sheet that separates *Narrow to* from
  *Sort by* (ADR 0014's distinction, never surfaced before). Chrome drops to
  31.9%, cards 3 → 4. Two live defects went with it: 40 px segmented buttons
  against a 44 px hard constraint, and a floating "Pick for us" covering 63% of
  a venue's heart.
- [0023](0023-time-dimension-in-the-data.md) — **the data carries its time
  dimension; the UI does not.** Prices, menus and venues change, and git dates
  our *edits*, never the world. Optional dated primitives in the data plus one
  pure resolver (`temporal.js`) run in `data.js`, so every screen stays
  time-blind and the dinner-choosing UX is untouched. This is the rule that
  makes a menu refresh **append, never overwrite** — done the old way a refresh
  destroys a free, honest reading, which is what happened to Takeaway @
  Churton's 2019 prices, recoverable only because git held them.
- [0042](0042-the-collection-is-not-scoped-to-a-city.md) — **the collection is
  not scoped to a city.** Title, install name and About stopped naming
  Wellington, and the data model stopped assuming one place. Its consequences
  produced `site/js/renames.js`: five records carried a suburb in a national
  chain's name, the suburb belongs in `locations[].label`, and a venue id that
  is simply *replaced* breaks every shared link and detaches every stored heart.
- [0043](0043-a-venue-carries-its-own-clock-and-currency.md) — **a venue
  carries its own clock and currency.** "Open now" resolves on the venue's own
  timezone, not the reader's, so a place still reads correctly when looked up
  from another country; and there is no site-wide currency, because a price
  belongs to a venue. Adding NZD to GBP produces a figure that is not money, so
  an order spanning two countries shows one total per currency rather than a
  plausible-looking sum nobody can pay.
- [0044](0044-a-menu-can-be-written-in-another-language.md) — **a menu can be
  written in another language.** A record names the language its own strings are
  in, and `translations` is an additive sidecar. The canonical `name` stayed a
  plain string because it was the dish's identity — a claim [0051] has since
  narrowed to display only.
- [0045](0045-prices-convert-and-localisation-can-follow-you.md) — **prices
  convert, and localisation can follow you.** Shipped exchange rates, refreshed
  weekly by a scheduled workflow that opens an auto-merging PR, so conversion
  works offline and the app still has no runtime dependency on a network call.
- [0053](0053-a-photo-of-a-named-product-must-be-that-product.md) — **a photo
  of a named product must be that product.** `image`/`alt` had been in the
  schema since early on and no dish had ever set them; McDonald's is the first.
  The owner ruled openly-licensed photos where they look great, the venue's own
  otherwise — and applied per dish, that came out at zero open images, losing on
  **accuracy, not licence**: the public-domain fries carton is Canadian, the
  public-domain apple pie is the US baked one, and the opaque studio shots read
  as a bug beside 40 transparent cutouts. A generic burger captioned "Big Mac"
  is not merely worse-looking, it is a false depiction of a named product, which
  on a menu app is worse than no photo. Provenance and a removal recipe live in
  `data/images/`, never served (ADR 0047).
- [0054](0054-the-branch-offered-first-is-the-nearest-open-one.md) — **the
  branch offered first is the nearest *open* one.** One branch leads expanded,
  up to four sit collapsed one tap away, and the second step appears only past
  those — which retires it for four of our five chains. The rule that mattered
  was not the layout: 10 of 22 branches carry no hours, so openness is a
  **three-state** `open`/`closed`/`unknown`, and "unknown" outranks
  "known-closed" rather than being folded into it. A two-state rule would have
  been incapable of firing on McDonald's, the venue that prompted the change.
  Amends 0011.
- [0055](0055-a-venue-website-may-be-a-platform-page.md) — **a venue's
  `website` may be a page on someone else's platform.** `caffiend.co.nz` has no
  DNS record at all and the directory-listed `business.site` URL died with
  Google's 2024 shutdown, so a cafe trading since 2003 had a phone number and
  nothing else. Owner ruled a Facebook page may fill the field where the venue
  has no site of its own — bounded by confirmation (titled page, an independent
  directory citing that exact URL at the street address, the matching Instagram
  handle), and `null` wherever that standard cannot be met, because a wrong link
  is worse than none. A `social` field beside `website` lost on ADR 0047: no
  screen would render it differently.
- [0056](0056-a-precache-must-not-read-the-browsers-cache.md) — **a precache
  must not be filled from the browser's cache.** The owner reported a button
  doing nothing; the code was fine and the worker was fine. `sw.js` precached
  with a plain `fetch()`, which reads the browser's HTTP cache, and Pages served
  `js/*` with `max-age=14400` — so bumping `SHELL_VERSION` renamed the cache and
  the install **refilled it from the previous deploy**. The `READY` sentinel then
  made that permanent. Installs now fetch with `cache: "reload"` and `_headers`
  revalidates everything precached. Reproduced end to end before it was touched.
  The sharp part: **every check in the tree was green**, because they all launch
  a fresh profile — nothing tested an *upgrade*.
- [0057](0057-a-section-heading-is-a-name-not-a-sentence.md) — **a section
  heading is a name, not a sentence.** The owner hit `Brunch (served till 2pm)`
  in the jump-nav strip on his phone; Sprig & Fern's `Gold Card (Mon–Fri
  11:30–17:30, weekends 10:00–17:30)` is a **53-character chip**, wider than a
  390 px screen. The heading was doing two jobs that want opposite lengths, so
  the qualifier moves to a sibling `note` and the chip and anchor are built from
  the name alone. `available.note` lost: `check_available` refuses a note-only
  window, and `available` is a *filter* object — a presentational string in it
  would make a section's visibility look conditional. Prose on purpose, because
  a weekday+interval rule is inexpressible until ROADMAP 28c. The finding it
  fired: **a section's anchor is derived from its display name**, so any rename
  invalidates links to it — ADR 0051's fault, one level up.
- [0058](0058-a-section-has-an-id-and-its-heading-is-not-it.md) — **a section
  has an id, and its heading is not it.** 0057's rename broke every deep link
  to six sections in the commit that made them; the anchor was
  `slug(section.section)`, a function of a mutable display name. The owner was
  given the finding-only path, the alias-table path and the schema change, and
  **ruled for the schema change against the recommendation** — recorded so it is
  not re-proposed. `sectionId` is stored, immutable and unique per venue, seeded
  once by `tools/seed_section_ids.py` so no existing anchor moves. The gate with
  teeth is **uniqueness**: two sections sharing an id is valid HTML that
  silently makes the second unreachable. Presence becomes required in the commit
  that seeds the last of six files a parallel session held open.
- [0059](0059-the-info-disclosure-is-click-only.md) — **the ⓘ disclosure is
  click-only, on every input.** The mouse-only hover reveal on `.caveat-note`
  failed **WCAG 2.2 SC 1.4.13** on two counts — the note vanished as the pointer
  moved toward it across a margin (not Hoverable) and Escape was wired only on
  the click path (not Dismissible) — and had separately produced an infinite
  flicker in Settings, where revealing an in-flow note grew the centred sheet
  and moved the ⓘ 54px out from under a stationary pointer. Three options went
  to the owner because going click-only trades a mouse affordance for
  compliance rather than being the neutral fix; he **accepted the
  recommendation** and the reveal is deleted. `device_check.mjs` now hovers the
  ⓘ and asserts nothing appears and nothing moves, because a deletion nothing
  guards is a deletion waiting to be undone.
- [0060](0060-sync-merges-three-ways-because-the-layer-has-no-clock.md) — **sync
  merges three ways, because the personal layer has no clock.** Building Theme 9
  v2's client half found **both halves of ADR 0017's merge bullet wrong against
  the code**: "union hearts" makes un-hearting impossible (`favourites.merge()`
  never removes, by design), and "last-write-wins per scalar" is unimplementable
  because nothing in the layer carries a timestamp. The fix costs no schema
  change — keep the snapshot the two devices last agreed on and diff both sides
  against it, so a one-sided absence is a *deletion* when base held it and an
  *addition* when it did not. **Symmetry ranks above any individual tie-break**:
  both devices run the same merge, so "prefer theirs" swaps forever and even the
  array *order* has to be a function of the inputs or the pair burns KV writes
  indefinitely. Diet stays blocking with a union provisional, so a pending
  question never leaves a device un-warned. Two shipped bugs fell out on the way
  — a transfer link that destroyed the "follow me" localisation preference, and
  a merge import that silently dropped `units` and `currency`. Tombstones,
  per-entry timestamps and reusing `applyPersonalData` all lost.
- [0061](0061-the-sync-code-is-split-into-a-name-and-a-key.md) — **the sync code
  is split into a name and a key.** Implements ADR 0017's bearer code. The code
  does two jobs — claim (which the server must be told) and encryption (which it
  must never see) — so it is used directly as neither: HKDF-SHA-256 under two
  different `info` labels yields an independent 128-bit `blobId` and a
  non-extractable AES-GCM key. 65 bits from `crypto.getRandomValues`, Crockford
  base32, mod-29 check symbol. **The word-list ADR 0017 suggested lost** to the
  precache budget; **mod-37 lost** because its remainders reach punctuation;
  **PBKDF2/Argon2 lost** because a machine-generated code has nothing to slow a
  guesser down for — contingent on 0017's rejection of a user passphrase.
  🔎 The test for the split **passed with both labels identical** — i.e. with the
  server holding the key — because it asserted the wrong thing; the labels are
  now exported so the property can be observed at all.
- [0062](0062-a-toolbar-is-not-a-sheet-lying-down.md) — **a toolbar is not a
  sheet lying down.** Theme 15x's DOM move was right; what it moved onto the
  page was the sheet's vertical stacking, and that measured **284 px in five
  bands** beside a 44 px chip — **63.9% of a 960 × 800 viewport was chrome
  before the first card, against 25.1% on the phone the sheet was written for.**
  The owner called it "truly horrible" and set a numeric brief: two visible
  groups, one row, one control tall. Inline, every label and heading goes
  visually hidden (they still name their controls for assistive tech) and only
  "Sort by" survives, beside a rule. **Service becomes a `<select>`** — the same
  one-of-three as Area and Cuisine, costing 256 px of a 928 px row to say so in
  a different shape — and **the two location toggles become one "Sort by"
  select**, which is what `app.js`'s own comment always called them ("mutually
  exclusive sort modes"); `aria-pressed` had been promising two independent
  switches. 67 px, one band, nothing removed. Three defects found only by
  measuring: wrap breaks on flex-*basis* so it had to be scoped to the routing
  state; a 107 px select renders "All cuisi…"; and the destination bar rendered
  **on top of** three controls that stayed visible and non-zero-sized, which
  only `elementFromPoint` sees. Dropping the near-useless Service filter
  entirely was **left to the owner** — that is a product call, not a layout one.
- [0063](0063-details-provenance-belongs-to-a-branch.md) — **details provenance
  belongs to a branch, not to a chain.** `detailsVerified`/`detailsVerifiedBy`
  are now valid per branch, the branch winning and the venue level standing as
  the default — the `timezone` precedent (ADR 0043) copied exactly, and
  deliberately **not** the address/phone/hours rule that forbids the top level
  once `locations` is set. The pair is taken **whole** from one level or the
  other: a branch's date welded to the chain's method would describe a reading
  nobody performed. Unblocked by the owner's 2026-08-16 ruling that this comes
  *before* capturing McDonald's and Subway hours. Pandan is migrated (Melling
  `official-site`, Press Hall `third-party`) and its ⓘ now names the branch.
- [0064](0064-an-estimate-carries-its-working-and-never-a-timer.md) — **an
  estimate carries its working, and never a timer.** The owner's 2026-08-16
  ruling reversed ROADMAP 36a/36c: estimate the times and serving sizes, and
  label them. Each lands in `data/estimates/` — the record, not the payload
  (ADR 0047) — with a `*Source` saying `stated` or `estimated` and a `*Working`
  naming the numbers used. An **estimated** duration may never drive a timer
  (`timerSafe`, hard-failed by `tools/recipe_estimates.py --check`), because an
  invented "simmer 20 min" on chicken is a food-safety failure; every step is
  also classed `prep`/`cook`/`wait` so the risky class is visible. `null` with
  a reason stays a legitimate answer.
  **The timer clause is superseded in part by
  [0066](0066-an-estimated-duration-drives-a-timer-marked-as-an-estimate.md)** —
  the owner ruled on 2026-08-16 that estimates drive timers too, clearly marked,
  and `timerSafe` is retired. The rest of this record stands.
  Per-kind ageing — a separate decay limit for hours against phone and address —
  is **explicitly not built**: the shape is ruled, the numbers still cannot come
  from a corpus whose every date sits in one 48-hour window.
- [0065](0065-a-kind-declares-what-it-can-do.md) — **a `kind` declares what it
  can do.** ~40 scattered `kind === "recipes"` conditionals across eight
  modules become one capability table in `site/js/kinds.js`, so a screen asks
  "does this have hours?" instead of "is this a recipe?". **Implements
  [0003](0003-recipes-as-kind-not-separate-type.md), does not supersede it** —
  the conditionals simply *were* its "venue-only fields relax" written the long
  way. `hasPrices` stays separate from `canOrder` on the owner's ruling that a
  recipe may one day carry its cost; deriving a capability from the data
  (`hours != null`) lost, because an unrecorded fact and an absent capability
  are different things and
  [0054](0054-the-branch-offered-first-is-the-nearest-open-one.md)
  already paid for that confusion. One identity survivor,
  `isRecipeKind()`, because the answer is **persisted** in hearts, ratings and
  share URLs and cannot be re-derived. Rendered DOM byte-identical before and
  after, measured from headless Chrome across five screens.
- [0066](0066-an-estimated-duration-drives-a-timer-marked-as-an-estimate.md) —
  **an estimated duration drives a timer, marked as an estimate.** Supersedes
  [0064](0064-an-estimate-carries-its-working-and-never-a-timer.md) **in part**:
  its timer clause only. Owner's ruling, verbatim: *"Estimates drive timers too,
  clearly marked — every step gets a countdown; estimated ones are labelled as
  estimates on the timer face."* The food-safety argument — an estimated
  20-minute simmer on chicken thighs — and a middle option splitting on `phase`
  rather than source were both put to him first; he took the widest one.
  `timerSafe` is **retired, not inverted**: under the ruling it reads `true` on
  all 115 steps with a number, and a field with one value tells a renderer
  nothing. What replaces it as the hard failure is `minutes` with **no
  `source`** — the countdown would then run with no way to mark it an estimate —
  proved by deleting one and watching `--check` exit 1. The render spec now
  requires the marker **on the timer face**, not only in the step text: a clock
  that looks the same whether its number was read or guessed is not "clearly
  marked". No UI built here.
- [0073](0073-a-note-is-part-of-the-order-line.md) — **a note is part of the
  order line, and a dropped note is not a safe failure.** Theme 14c's "no
  tomato": the note joins `lineKey` as a fourth component, which is
  [0048](0048-an-add-on-is-part-of-the-dish-you-are-ordering.md) §4 applied
  consistently — two notes are two things to make, exactly as two add-on
  selections are. 🚩 The codec's written justification for appending a slot
  rather than bumping `CODEC_VERSION` is a **safety** argument — *"dropping an
  add-on can never put something extra on a plate"* — and it does **not**
  transfer: a note is characteristically a REMOVAL, so dropping one leaves the
  unwanted thing on the plate. Carried anyway, because not carrying it fails
  for everyone every time while carrying it fails only against a decoder older
  than the slot. Two things the design got wrong and the code corrected:
  `setNote` needs the note **twice** (the old one locates the line, since the
  note is the identity), and the ± stepper was operating the wrong line when
  two lines differed only by a note — `tools/note_check.mjs` exists for that.
- [0075](0075-currency-is-stated-once-where-it-is-asked.md) — **currency is
  stated once, on the screen where the question occurs.** Supersedes **§3 only**
  of [0037](0037-confidence-reads-both-ways.md), which chose two homes — the
  per-venue ⓘ and the About dialog — and was right at the time, because the ⓘ
  said it in one of its two tones only. ROADMAP 23a proposed deleting About's
  copy as a duplicate. 🔑 **Checking that claim is the record: it was false.**
  Applying `refreshCaveat`'s own rules across the corpus, **39 of 55 venues
  render in the amber tone**, which never mentioned currency — so for 71% of
  venues About was the *sole* statement of it, and deleting as proposed would
  have destroyed the fact with every gate still green. **A duplication claim is
  a measurement, not a reading.** Resolved by closing the amber gap FIRST and
  deleting second, so the fact is stated on 55 venues rather than 16 while
  appearing on one screen rather than two. `boot_check` guards it
  tone-agnostically, and guards About's group list by name so the sediment
  cannot re-form.
- [0076](0076-a-quantity-is-scaled-only-if-it-can-be-written-back-unchanged.md)
  — **a quantity is scaled only if the parser can write it back unchanged.**
  17a asked for ½ / 1× / 2× over free-text ingredient lines, and the roadmap
  recommended structured data because render-time parsing "will be wrong often
  enough to be worse than useless". 🔑 **Both options share one defect: neither
  is a check** — structured data is trusted because a human typed it, a parse
  because a regex matched, and neither can tell you it got a line wrong. So the
  parse must *rebuild the author's characters byte for byte at 1×* or the line
  is left alone at every scale. Found by RUNNING a parser over the corpus, not
  reading it: 7 lines carry a second number and every one corrupted — `6–8
  garlic cloves` doubled to `12–8`, and `(or 1 medium red onion)` kept offering
  one onion beside four shallots. Three statuses, and `blocked` (there IS a
  quantity and we refused it) is the one that must be visible: a half-scaled
  recipe looks finished. Measured 204/204 byte-identical at 1×; 20 of 24
  recipes double clean, 14 halve. Times never scale — under-scaling a meat
  time is a food-safety failure, not a bad dinner.
- [0086](0086-the-board-is-one-file-per-item.md) — **the board is one file
  per item; `ROADMAP.md` is generated.** The claiming rule this repo inherited
  was *unsatisfiable as written* — "if `ROADMAP.md` is dirty, take the next open
  item, touch nothing", where the next item lives in the file just forbidden;
  three sessions were blocked simultaneously on 2026-08-16. Offered the cheap
  reword and the owner **ruled the other way: adopt atelier's split board**, so
  the inherited sentence becomes true rather than reworded. 6,274 lines → 48
  sections, 54 item files, a 271-line index. The harvest step goes with it (a
  deletion on a shared file that ate an open WCAG item), and the `board` check
  stops being a **latent** guard — passing since birth on a subject that did not
  exist.
- [0085](0085-a-delivery-price-fills-a-hole-it-is-not-a-feature.md) — **a
  delivery-app price fills a hole in the data; it is not a feature.** Supersedes
  the **channel half only** of [0080](0080-a-venue-has-menus-plural.md). 0080
  found `channel` already exercised — `pizza-pomodoro` sells one pizza at $29.00
  in-store and $17.00 online — and admitted it. 🔑 **The owner answered none of
  the four options and restated the goal instead:** show only in-store pricing;
  an app price is a stopgap *"until an in-store menu can be collected"*; never
  show both, because that is *"a way to fill a hole in the data not a feature"*.
  ⇒ One price per dish, delivery as a captioned fallback, and **`channel` is NOT
  admitted to `site/data/`**. The evidence 0080 cited was sound and the inference
  from it was wrong: **a duplicated row is a data-collection gap wearing the
  clothes of a modelling gap**, and an industry consensus is evidence about what
  a POS must model, not about what this app should show.
- [0084](0084-vibe-is-a-closed-vocabulary-with-facets.md) — **`vibe` is a
  closed vocabulary with facets, and every value is rendered.** Four owner
  rulings on 37k, taken after he was shown the strongest case AGAINST building
  it (`priceBand`, the only comparable curated-judgement field, sits at 8 of
  55). 🔑 That objection is answered by removing its premise: the field waits on
  **him**, the same footing menu content already has. Two rulings were broader
  than the questions asked — **validate ALL of `vibe`, not a style subset**
  (it had grown five strings for one idea while `priceBand` had a check and it
  had none), and **render the chips**, closing an inherited ADR 0047 breach
  where `vibe` had been precached to every phone with **zero** references in
  `site/`. A **built-vs-never-runs** case, not an abandoned field — which is
  why deleting it would have been the wrong cheap answer. Three facets, and
  `amenity` exists so the style vocabulary cannot swallow `dog friendly` or
  `byo` (21 of 38 taggings). Vocabulary stated once in `site/js/vibes.js`;
  `validate.py` **reads that file** and dies loudly on a zero-key parse.
- [0077](0077-style-of-dining-is-not-the-cuisine-axis-work.md) — **"style of
  dining" is not Theme 30's cuisine-axis work.** Clears 37k's blocking 🚩 and
  nothing else. They sit at different levels: Theme 30's `service` is metadata
  about a *vocabulary term* ("`Cafe` is a format word"), style is data about a
  *venue* — and it cannot reach **33 of 55 venues**, which carry no
  service-axis cuisine value at all. On the owner's own poles, "silver service"
  is formality and "quick eats" is speed; the axis captures **format**, which
  equals neither — `Gastropub`, the corpus's most-used value at 10 venues,
  implies nothing about either. 🛑 Also: the word `service` is already taken by
  a live filter key (`all|takeaway|dine-in`) and Theme 30's `channel` is a
  third meaning — three sessions hit that collision in one day. **Authorises no
  field, no vocabulary, no data**: two owner questions remain open, including
  that `priceBand`, the app's only curated judgement field, is filled on **8 of
  55** — the measurement that predicts this feature never gets populated.
- [0078](0078-a-harness-owns-its-own-lifecycle-and-a-transport-failure-is-not-a-test-failure.md)
  — **a harness owns its own lifecycle, and a transport failure is not a test
  failure.** The ten browser checks share `tools/lib/browser.mjs`; three faults
  surfaced in one day and only look separate. It leaked its Chrome on every
  abnormal exit (orphans push load past 100, at which point a check *stalls*
  rather than fails — a wall of PASS with no verdict, which is what made a
  five-arm bisect uniformly confident and meaningless). It leaked 189 profile
  directories, and **178 of those on the HAPPY path** — three tools never
  removed theirs at all. It could not say which tree it had measured, so a
  session whose cwd drifted verified a tree without its change, green and
  meaningless. And a 30-second CDP timeout rendered as `FAIL <assertion name>`
  with exit 1, byte-indistinguishable from a regression (measured: `boot_check`
  2 of 4, `recipe_check` 4 of 8 on a loaded machine). **Rejects** per-tool
  fixes, a bare error subclass (the tools catch broadly and discard the type), a
  bounded transport retry (**CDP calls are not idempotent** — re-issuing
  `Page.navigate` reloads, so the retry changes what the assertion measures),
  and a sweep that only ever spares (proven to *discriminate* instead: same
  directory kept while held, removed once unheld). 🛑 `SIGKILL` still orphans
  both and always will. One more face of [0072](0072-a-guard-is-decorative-when-its-verdict-does-not-depend-on-the-thing-it-guards.md),
  whose cure generalises: **make the all-clear carry a denominator.**
- [0081](0081-a-serving-window-annotates-it-never-filters.md) — **a section's
  serving window annotates; it never filters.** `served` on a section, in exactly
  the shape of a venue's `hours`, so `hours.js`'s week reasoning applies
  unchanged and there is one engine rather than two (`segments()` exported, not
  copied). One extension: a null `open` means "from opening", because *"served
  till 2pm"* states no start and writing one would invent evidence. 🔑 **The
  decision that matters is that it does NOT filter**, unlike `available` — three
  reasons, and the third settles it: `#section-<id>` is a real anchor
  ([0058](0058-a-section-has-an-id-and-its-heading-is-not-it.md)), so a filtered
  section makes a link someone was *sent* work at 1pm and fail at 1am, which is
  the direct negation of ROADMAP Theme 34. Also corrects 28c: it claimed six
  sections bury a window in the section *name*; **zero do** — ADR 0057 moved them
  all, eleven lines above where the same file marks that work done.
- [0080](0080-a-venue-has-menus-plural.md) — **a venue has *menus*, plural: the
  shape is recorded and the build is deliberately held.** Discharges the owner's
  ruling on ROADMAP 30a — no venue in the corpus has two menus, so building
  `menus[]` would ship a schema nothing exercises. Adopts the industry survey's
  three convergences as binding constraints (flat entity pools joined by id ·
  price as a resolution over context · availability as a priority-ordered rule
  set with overlap **allowed**, against Deliveroo and with Simphony). 🔑 **Its
  operative half is Decision 4, an admission test:** a shape recorded before its
  first instance is a hypothesis, and the session that builds it must re-derive
  against a real venue rather than transcribe this record. **The test fired on
  its first use and split the four candidates** — `pizza-pomodoro` prices one
  pizza at $29.00 in-store and $17.00 online, so `channel` is exercised and
  `menus[]`, `charges[]` and per-branch overrides are not. Also corrects Theme
  28's size count (81 rows/5 venues → **122/10**) and names a seventh axis
  neither theme carried: 19 rows in 7 venues price a *dietary substitution*
  whose `gf-option` tag already exists and whose price has nowhere to live.
- [0072](0072-a-guard-is-decorative-when-its-verdict-does-not-depend-on-the-thing-it-guards.md)
  — **a guard is decorative when its output is the same whether or not the thing
  it guards is broken.** Twelve faces, most of them surfaced in one day of parallel
  work by sessions that only discovered they overlapped because a fourth noticed
  they had answered the same broadcast. Among them: a guard that always fires (a
  drift baseline 31 commits stale); one that
  can never fire (a revisit trigger the app ships no telemetry to observe); one
  that answers a different question than it is read as (`check_versions.py` bare
  says "not in scope" on a clean tree, which reads as a pass — two sessions
  collided on a version it called clean); one that declines and reports the
  decline as success (`tag_allergens.py` cannot write 7 of 55 files and exits 0,
  so a green run looks like a clean sweep — and measurement, unlike the first
  diagnosis, showed the decline **concentrates on the records the tool exists to
  protect**); one that runs correctly
  pointed at the wrong tree (a `cd` drifted a session's verification out of its
  own worktree — caught only by a discrepancy between two *passing* runs); and a
  record's "first X in Faves' history" superlative, which is a claim about every
  other change including ones being written in parallel. Two rules follow: a
  guard must distinguish *"I checked and it is fine"* from *"I did not check"*,
  a verdict is worthless without the identity of what it checked; and **a guard
  that is not automated is not a guard** — `ci.yml` runs none of the eight
  headless-browser checks, so every guard written *because* unit tests missed
  something real runs only when a human types it.
- [0070](0070-an-ingredient-list-may-be-grouped-and-the-group-is-part-of-the-line.md)
  — **an ingredient list may be grouped, and the component is part of the line's
  identity.** ROADMAP 37l. Four recipes had already invented grouping by
  prefixing `"Sauce: "` into the string — Upside-Down Plum Cake on **14 of 14**
  lines — and `cook.js` was already stripping that prefix as *"a group label, not
  a thing"*, so the schema was insisting it was text while both ends treated it
  as structure. Entries become a string **or** a `{component, items[]}` group, so
  a flat recipe is untouched and no component name has to be invented for the
  unlabelled half of Ginger Crunch. The hard half was the tick ([ADR
  0067](0067-a-tick-is-keyed-on-the-line-not-its-place.md)):
  the key is `"<component>: <text>"`, because **Sticky Date Pudding lists "60g
  butter" in the pudding and again in the sauce** — key on the text alone and
  ticking one ticks the other. That the key then reproduces the old string
  byte-for-byte, detaching **zero** ticks across all 24 recipes, is a consequence
  and not the motive: ask what the identity *is* and the compatibility question
  often stops existing.
- [0069](0069-the-location-ask-is-primed-not-sprung.md) — **the location ask is
  primed, not sprung.** Supersedes **item 4 only** of
  [0068](0068-the-home-list-ranks-on-one-blend.md). That item said the prompt
  fires on load, unexplained, and that priming was the fix *"if the deny rate
  looks bad in use"*. Checking that trigger is the record: Faves ships no
  analytics and no backend — two `fetch` calls in the whole app, both loading
  our own menu JSON — so there is **no deny rate to look at**, and the deferred
  revisit resolves to *never* while reading like a plan. 🔑 **A deferred
  decision whose trigger nothing can observe is not deferred, it is taken.** A
  second gap found alongside it: `navigator.permissions` appears nowhere, so the
  app could not tell *"never asked"* from *"blocked forever"* — the two present
  identically. So: query the permission on load (which never prompts), use it
  silently when already `granted`, offer a one-tap control when `prompt`, and
  say so in place when `denied`. Owner-ruled 2026-08-17 with both costs stated;
  the cost he took is that on a first visit distance does nothing until one tap,
  once per browser.
- [0071](0071-an-alarm-has-three-channels-and-only-one-of-them-asks.md) — **an
  alarm has three channels, and only one of them asks.** ROADMAP 36d, owner-ruled
  in full 2026-08-16. Cook mode's countdown ended in silence, which is a
  countdown you have to watch. Now: a tone (an `OscillatorNode`, generated — no
  asset, no precache entry, no network) and a vibration on **every** timer, both
  permission-free; a notification on a timer of **more than** fifteen minutes and
  no other, because a prompt is a thing you can only spend once per browser and a
  refusal is sticky. The AudioContext is armed by the tap that STARTS the timer —
  autoplay policy suspends one built anywhere else, and a suspended context is
  silent thirty-five minutes later with nothing on screen to say so. Owes
  [0069](0069-the-location-ask-is-primed-not-sprung.md) an argument and makes it:
  the ask stays on the start tap rather than behind a priming control, because a
  denied notification costs the third of three channels where a denied location
  cost that feature all of its value — but `denied` is rendered in place, per that
  record's own rule. Two firsts for this codebase (audio, vibration) and a
  permission prompt built the same week as [0069]'s, in another worktree; which
  lands first is merge order, so neither record claims to be first. 🔑 One
  assertion was found decorative before it shipped: "a bell rings exactly once"
  passed with the guard **deleted**, because the tick that rings the last timer
  also stops the clock — it needed a second timer running to bite.
- [0068](0068-the-home-list-ranks-on-one-blend.md) — **the home list has one
  ranking, and distance is in it.** Supersedes
  [0014](0014-pick-along-a-route.md). The owner asked to delete the "Nearest
  first" sort because *"the restaurants are already sorted by closest first with
  weighting for being open, close, a favourite"*. Checking that premise is the
  record: the blend he remembered **is** built — and has never once run, because
  `origin` is written in exactly one place, the sort control's own handler, so
  the default order's distance term has been `Infinity` for every venue since
  the project began. Two traps found on the way: the favourite credit is
  **10 km**, not the *"few hundred metres"* he remembers asking for (the
  introducing commit says outright that a favourite at 8 km should beat a plain
  place at 2 km); and `favBoostKm` cannot be re-tuned to carry it, because it
  was quietly repurposed as the branch-proximity cutoff and now has two jobs and
  one name. So: one ranking (availability → distance → a favourite breaking a
  **near-tie**, bucketed at 0.4 km rather than subtracted, because a credit
  cascades), no SORT BY control, and location asked for on load with a silent
  fallback when refused. 🚩 **Design ratified, code deliberately not written** —
  item 4 is the first unprompted permission prompt in the app's history, and a
  new trust surface begun at the tail of a session is how a half-built one
  ships. Also records that there was **no ADR for ranking at all** until this
  one, which is how a 10 km dial nobody meant survived unchallenged.
- [0067](0067-a-tick-is-keyed-on-the-line-not-its-place.md) — **a tick is keyed
  on the line's own text, not on where the line sits, and it expires.** ROADMAP
  17e's checklist. A recipe keys on venue + dish id (ADR 0051); a LINE inside it
  has nothing to key on, and the obvious answer — the index — fails silently:
  insert an ingredient and every tick below slides onto the wrong one, which in
  a kitchen means "I already added the salt" pointing at the sugar. A hash of
  the line's own **raw** text (never the `convertTemperatures` render, or an
  imperial reader would lose the lot) means a moved line keeps its tick and an
  edited one loses only its own. Persistence argues with **ADR 0034**, which
  refused to store the step index — resolved by separating *where I am* from
  *what I have already put in the bowl*, and by a twelve-hour expiry evaluated
  on read from disk, so a recipe cooked twice never starts half-ticked. The
  strike-through is CSS rather than a JS class **because the lines sit inside an
  `aria-live` region** and a DOM mutation there re-reads the whole step aloud.
  Read-aloud ships beside it, cancelled on every exit for the same reason ADR
  0034's wake lock is released — and honest that "no dependency" is true of the
  code, not necessarily of a runtime that fetches its voices. `cook_check.mjs`
  42 → 57 assertions, and all fifteen new ones were seen to fail under a
  targeted break.
- [0074](0074-a-backup-carries-only-what-it-can-put-back.md) — **a backup
  carries only what the import path can put back usefully.** ROADMAP 36g, the
  owner's *"if it isn't restored, it shouldn't be exported."* Supersedes **the
  final clause of [0067]'s decision 4 only** — that record justified keeping
  cook-mode ticks out of `SCOPED_BASE_KEYS` partly on the grounds that
  `collectPersonalData`'s catch-all *"still carries the raw key through a
  backup, so nothing is silently lost"*. Measured false: the sweep exported
  them and the import wrote them back under the **exporting** device's profile
  id, twelve-hour expiry and all — restored uselessly, or onto the wrong
  person. `sync.js` was shipping them between devices for `sync-merge.js` to
  discard. 🛑 The fix the roadmap specified — add the base key to `EXCLUDED` —
  would have excluded **nothing at all while looking exactly right**, because
  `profileScopedStorage()` makes the real key `faves.p.<id>.checklist.v1`;
  matching moved to a suffix test that also catches profiles orphaned from the
  registry. `spare` now separates *excluded from a backup* from *exempt from a
  replace wipe*, which the origin is and a tick is not. Proved by four tests
  seen failing first, three of them again under a deliberate revert.

[0067]: 0067-a-tick-is-keyed-on-the-line-not-its-place.md

- [0083](0083-the-location-ask-explains-itself.md) — **the location ask explains
  itself, and can be turned off for good.** Supersedes the *surface* half of
  [0069] hours after it shipped: the owner asked for an explained dialog, a
  "don't ask me again" tickbox binding both it and a follow-up banner, and the
  removal of the "Use my location" pill. 🔑 **Not a reversal of 0069's
  protection** — 0069 was about never springing the *browser's* prompt, and this
  dialog is ours, so it cannot deny anything; it is the priming affordance
  [0068]'s own Consequences asked for. The ask waits until the list has
  rendered ("load the full page … then ask"), and never opens as a modal over a
  reader who has already scrolled or tapped — a rule found by MEASUREMENT, when
  opening it unconditionally made every filter control report "blocked by
  DIALOG". With the pill gone, **Settings → Location is load-bearing**: without
  it the tickbox would be a trapdoor. Guarded by `tools/geo_check.mjs`, the
  eighth browser check, because a promise fails in the wiring while the pure
  decision table stays green.

[0083]: 0083-the-location-ask-explains-itself.md

- [0087](0087-units-resolve-as-region-x-usage-not-one-word.md) — **units
  resolve as region × usage, not one word.** Supersedes the one-word half of
  [0029](0029-unit-display-preference.md). A device resolving to GB got
  `imperial`, and `imperial` rewrites every recipe temperature to °F — so a
  London phone read `355°F` for a 180°C bake. 🔑 **The word is the fault:**
  CLDR models units as region × usage and marks its own metric/US/UK flag
  deprecated, because Britain is not a point on a dial — miles and yards on the
  road, °C in the oven. `localUnits()` now returns `{distance, oven}` and the
  formatters read the field they need; every call site is unchanged, because
  they already took a `units` argument. **Zero new settings** (owner-ruled: no
  control per kind of measure), `imperial` relabelled *"US customary (miles,
  °F)"*, and **"UK" is something Local DOES, never an option on the picker** —
  offered as one, a reader in Britain picks it and gets the bug back by hand.
  Retires the interim GB → metric of `f253812`, which bought the °C oven by
  taking away the miles. ⚠️ Names its own cost: a reader whose region is
  inferred wrongly — travelling, a VPN, a timezone spanning countries — has no
  way to say so, and this ruling removes the setting that would have let them.
  `Intl`'s `usage` option (TC39 Stage 2), a `uk` picker entry, geolocation as
  the signal, and special-casing GB inside `convertTemperatures` all rejected.

- [0088](0088-the-menu-filters-focus-the-list.md) — **the menu filters focus
  the list; search offers them, never becomes them.** Owner-ruled 2026-09-06:
  a dietary chip now REMOVES a non-matching dish rather than dimming it, and a
  ♥ Favourites chip joins the row. The "groups share one screen" objection that
  produced the old dim is answered instead of dismissed — a persistent
  `Showing 12 of 47 · Show all` line, `role="status"`, keeps the narrowing loud
  and one tap from undone (ADR 0052). **Allergens never filter**: three-quarters
  of `contains-*` are our inference (ADR 0025), and a shorter list would read as
  "what remains is safe". Distinct from ROADMAP 22d, which governs the CHIP on a
  dish where this governs the ROW — conflating the two nearly stopped the
  feature. Typing "veg" SUGGESTS the chip rather than becoming a keyword
  command, because seven dishes in this corpus have "Vegetarian" in their
  printed name and a command reading makes all seven unfindable. Found two
  pre-existing bugs on the way: ADR 0048 §3 was documented and never wired, and
  `closePicks` was parking focus on an element that could be hidden.

- [0089](0089-a-dish-has-a-price-per-door.md) — **a dish has a price per door;
  `price` is the counter.** KK Malaysian's satay read $24 in Faves and $19 on
  the shop's own card; R & S sat at a flat 1.65× its printed prices across 21 of
  24 dishes. Neither record was stale — both were faithful readings of a
  DIFFERENT PRICE LIST, which breaks the refresh rule's own *"did the shop
  change it, or did we?"* test. Owner-ruled 2026-09-06 to model it: `price` is
  the counter price, other doors hang off `prices`, and the venue declares each
  door once in `priceChannels` with a platform, a date and a `method`. Also
  established that a platform menu is a SUBSET, not a markup — KK gained
  eighteen dishes and its order numbers. 7 new mutations (124 → 131).

- [0090](0090-the-packaged-product-record-store.md) — **a packaged-product
  record store, quoted from labels and never served.** 87 products off 183
  pantry photographs into `data/products/`, repo-only under ADR 0047. Three
  rules enforced by `tools/products.py` rather than trusted: no location (137 of
  those photographs carry GPS on a private address), no eating events, and an
  allergen list QUOTED rather than inferred. `needs` makes a gap speak, so "we
  looked and could not read it" and "nobody looked" stop being identical.
  Ranked `--reshoot` because the limiting factor is framing, not legibility: a
  third of the corpus is front-of-pack only and no care recovers what was never
  in the frame.

- [0091](0091-the-distance-limit-cuts-the-list.md) — **the distance limit cuts
  the list, and every screen it empties says so.** Settings promised to hide
  places and the ranking only sank them; the owner was offered the cheap reword,
  declined it, and chose the feature (2026-08-22). The cut lands before the
  ranker, so the count is honest for free — and the sort survives inside the
  limit, because sinking distant places was never wrong on its own. The two
  questions the ruling left open are settled here: the count is stated **and
  named** (a chip was rejected — those clear a view filter, this is a stored
  setting), and the screen the limit can now empty carries its own reason and a
  widen button that names a figure the dial can actually reach. A direct link
  opens **whole**, with one line, because the sender never knew what limit the
  recipient set.
- [0092](0092-an-add-on-option-states-what-it-is.md) — **an add-on option states
  what it IS, and what stays unknown is said once.** ROADMAP 14h, owner-ruled
  2026-08-22: tag, then collapse. `has-meat`/`has-fish` on an option — POSITIVE
  claims off its own name, deliberately outside the `contains-` namespace
  because meat is not an allergen and a ninth `contains-` tag would have joined
  four allergen tables nobody could filter it in. Legal on an option, an error
  on a dish. 18 tags, coverage 39% → 50%; the other 80 options stay untagged
  because saying anything about them would assert an ABSENCE (ADR 0025), so the
  collapse is the load-bearing half, not the polish. Re-derived the item's
  baseline first: 155/62/93/40% reproduce exactly at the commit they were taken
  from, and **807 does not** — it counted every untagged option against every
  claim-bearing dish at a venue, ignoring which groups attach to which dishes.
  The attachment-respecting figure was 72. 6 new mutations (131 → 137).
- [0093](0093-one-place-decides-what-a-thrown-error-means.md) — **one place
  decides what a thrown error means.** Found while building ROADMAP `340/160`:
  **eight of the fifteen browser checks ended with their own
  `catch { process.exit(2) }`**, which sits upstream of the `uncaughtException`
  handler that classifies errors — so `need()`'s exit-1 promise ([ADR 0072])
  had been **void in over half the corpus since the day it shipped**, with every
  one of those eight green throughout. The classification now lives in one
  exported `exitFromError()` called by the handler *and* by every tool's own
  catch; a tool may still catch, it may not classify. Deleting the eight catches
  was rejected — it fixes today and re-opens the moment a future author wraps
  `run()` again. Verified by breaking: the same missing element gives exit 2 at
  the base commit and a named `FAIL` at exit 1 after.
- [0094](0094-a-close-before-its-open-means-the-next-day.md) — **a close before
  its open means the next day.** `segments()` turned `["16:30","03:00"]` into a
  segment ending 810 minutes before it started, so a venue trading till 3am read
  **closed all evening**, and `validate.py` refused to let the shape be written
  anyway. ADR 0006 had rejected this wrap in 2026-07 partly because "the only
  late-night venues use `null` anyway" — Dragonfly falsified that. Owner-ruled
  2026-09-07 from three costed options; `"24:00"`–`"29:59"` notation and living
  with the understatement were **declined**. Corpus swept before it landed —
  **507 spans, 0 that would newly wrap**, positive-controlled against five
  synthetic shapes before the zero was believed. The week boundary is a second,
  independent failure (a Saturday span ends past minute 10080) and is the very
  edge 0006 named. Guarded by a new frozen-clock `tools/midnight_check.mjs`,
  34 assertions on two render paths with a never-wraps control venue; both
  halves verified by reintroducing the bug (8 unit + 9 browser assertions fail
  without the wrap; exactly 2 + 3, all naming Sunday, without the boundary
  re-ask).
- [0095](0095-an-add-on-carries-both-axes.md) — **an add-on carries both axes:
  fish is a diet marker AND an allergen.** A Salmon add-on carried `has-fish`
  alone; `addons.js` unions allergens off the `contains-` prefix, so a reader
  who had ticked *avoid Fish* and added salmon to a fish-free dish was told
  **nothing** — measured in Chrome as `warnHidden: true`, `dishFlagged: false`,
  on a dish that makes no dietary claim (the configuration where the dietary
  axis cannot mask it). `addon_check.mjs` was green throughout because it drives
  a **peanut**. The tagger now writes both tags from **two independent rules on
  the same evidence**, never one from the other, break-probed each way. Deriving
  the allergen from `has-fish` was rejected (item `010` forbids it); running the
  whole dish rule set over option names was rejected on measurement — 8
  candidates, **3 of them the venue's own gluten hedge**. **No `site/js` change
  was needed**: `composeTags` already composed, so the fix is three tags of
  data. The finfish list is now shared with `tag_allergens.py`, which had
  already drifted 13 species against thirty-odd.
- [0096](0096-a-tag-with-no-reader-facing-branch-is-not-a-chip.md) — **a tag
  with no reader-facing branch is not a chip.** Owner ruled (`200/060`) that the
  dish chip row must re-render from the **composed** tags, so a `Veg` chip stops
  sitting beside a warning saying the configuration is no longer vegetarian —
  and that ruling is what first makes `tagChip`'s bare `textContent: t` fallback
  reachable with an option's vocabulary in it. `has-meat`/`has-fish` would have
  painted as raw internal identifiers. They are **filtered out of the row**, not
  labelled: `validate.py` already errors on them on a dish for this exact
  reason, `has-fish` always ships beside `contains-fish` (ADR 0095) so a chip
  for it is the duplicate pair the owner ruled against, and the fact is already
  said twice on the row — the killed claim chip vanishes and the warning names
  it. Labelling them, and letting them paint raw, were both rejected;
  break-probed (removing the filter fails exactly the 2 assertions that guard
  it, 35 passed / 2 failed, nothing else moves). Accepts one bounded silence: a
  future vocabulary word is dropped rather than painted raw.
- [0097](0097-a-hedge-is-not-a-warning.md) — **a hedge is not a warning: the
  free-from case, then every add-on allergen.** A **hedge** is a venue writing
  an allergen word to say the allergen is **absent**. `tag_allergens.py` matched
  the word and never read the two in front of it, proposing `contains-gluten` on
  a dish named `Gluten free toast` and on two cabinet items whose whole
  description is `No added gluten.` — **the one place ADR 0025's one-way rule
  stops being fail-safe**, because a false gluten warning lands on exactly the
  item a coeliac is hunting for and the reader's fix is to distrust the chips.
  Narrowed with **two guards, never an item-level veto**: `hedge_before` cancels
  the ONE match a negation precedes, walking every occurrence so a hedged first
  match cannot take the rule down with it; `declared_free` reads a clause that
  is **nothing but** the venue's own free-from claim, per-allergen, so the feta
  salad keeps its dairy. Forms swept from the corpus, not guessed (6 spellings,
  141 occurrences; nothing else of that shape exists). With the hedge fixed, the
  add-on sweep ADR 0095 measured and declined is taken: `tag_addon_options.py`
  runs the dish rules over option names and lands the two live misses — `Hummus`
  → sesame, `Chocolate or Nutella` → nuts, both previously unwarned **anywhere
  in the app**. Dish sweep 3 → 0 proposals; option coverage 103/200 → 105/200.
  Seven new breakers, and one **existing** breaker that this change had made
  decorative is repaired in the same commit.
- [0098](0098-the-verdict-reads-the-wall-clock-the-countdown-counts-real-time.md)
  — **the verdict reads the wall clock, the countdown counts real time.** Owner
  overruled (`190/040`) the recommendation to leave April's repeated hour
  documented. `openStatus` measured everything in minutes-of-week, so on a
  fall-back night the badge said `Closes in 30 min` with **90 real minutes**
  left and ran 60→1 twice; on a spring-forward night it showed **no countdown at
  all**, and a close inside the deleted hour said `31 min` one real minute
  before reading `Closed` — the LATE direction. The instant now travels **inside
  `now`** (`{dow, minutes, epochMs, tz}` from `nowIn`/`makeClock().at()`) rather
  than as a third argument, which makes a mismatched pair of time sources
  unrepresentable and changes no caller. Verdict and containment stay wall-clock:
  *"we shut at 3am"* means the clock face. The invariant bought is that **the
  number comes true** — N minutes later the venue is shut, swept across both
  transitions. **Five assertions flipped**, each carrying its old expectation in
  a comment; break-probed (the one-line revert fails exactly 7 tests, all naming
  a transition, nothing else in the other 1,188).
- [0099](0099-history-joins-on-ids-and-the-name-tier-is-a-fallback.md) —
  **history joins on ids, and the name tier is a fallback.** The record store
  keyed every row on the section heading and the dish name — 226 of 227 rows
  carried no `dishId`, none a `sectionId` — while ARCHITECTURE.md and ADR 0051's
  own consequences both said the id carried the history across a rename. So a
  rename ADR 0051 permits, or a heading rename ADR 0058 permits, orphaned every
  row it touched; `--check` failed on the orphan, which is the right failure
  arriving after the loss. `--rekey` resolved 227 of 227 against the payload,
  guessing at none. Dropping the name tier entirely was rejected — it is what
  makes the re-key refuse rather than guess — and replaced by a COUNT `--check`
  prints every run. Two adjacent faults fixed with it: a venue rename never
  reached `data/` (`--check` passed reporting "0 with a history file", and a
  break-probe proved the check could not see it), and the writer REPLACED the
  file the documented refresh procedure told it to append to.
- [0100](0100-what-the-install-can-see-on-cloudflare-pages.md) — **what the
  service worker's install can actually see on Cloudflare Pages.** Three
  findings on one surface, all re-curl'd 2026-09-08. Pages answers a path it
  does not have with `index.html` and a **200**, so the install's `!res.ok →
  throw` passed on exactly the input it existed to catch — ADR 0072's shape in
  the most load-bearing place in the app. The honest signal is the **content
  type**: a `.js`/`.css`/`.json`/image URL returning `text/html` cannot be the
  file we asked for. **Checking `res.redirected`/`res.url` was rejected on
  measurement** — the stand-in is a direct 200, not a redirect. The guard is
  deliberately one-way, because over-refusing bricks every future update while
  under-refusing is caught before the push by the new
  `tools/check_precache.py`. Third finding: Pages 308s `/foo.html` → `/foo`, so
  the URL a reader BOOKMARKS missed the precache and the deep link was the one
  route that failed offline; `cacheFirst` now retries the `.html` sibling.
  Break-probed both halves in a real browser.
- [0101](0101-a-click-waits-for-a-still-box-and-a-starved-wait-buys-one-whole-retry.md)
  — **a click waits for a still box, and a starved wait buys one whole retry.**
  Two owner rulings of 2026-09-07 landing together, because either alone makes
  the other worse. `driver.click` now waits — *inside the page*, one animation
  frame, no extra CDP round-trip — until the target's box is unchanged across
  two frames and at least 1×1; a box that never settles is a **site** claim
  (`FAIL UNSTABLE ELEMENT`, exit 1), which settles the question
  [0093](0093-one-place-decides-what-a-thrown-error-means.md) left open. And a
  `untilPresent` timeout re-runs the **whole check** once in a new process on a
  new profile, reporting only if it fails twice — never a per-call retry, which
  [0078](0078-a-harness-owns-its-own-lifecycle-and-a-transport-failure-is-not-a-test-failure.md)
  forbids because CDP calls are not idempotent. 🔑 **The measurement was the
  owner's condition and it changed the answer twice.** Sweep wall-clock could
  not resolve the cost — the five checks that make **no clicks at all** moved
  −14.9 s to +12.4 s — so the real number is the settle time the harness now
  prints: **4.7 s across all sixteen checks**, and interleaved runs put
  `cook` (130 clicks) at +0.9 s on 45 s. The second number is the one that
  matters: a wait too generous **hides jank**, so the worst settle is named
  every run (`"Sync now"` at 176–237 ms). ❌ **It does NOT cure `340/190` (a)**,
  which `210/070` hoped one fix would cover: the evidence says that failure is
  not an animation at all — `anims: 0`, the menu `display:none`, the button at
  `top: -35`.
- [0102](0102-a-harvest-reports-its-own-coverage-and-a-gap-is-not-a-failure.md)
  — **a harvest reports its own coverage, and a gap is not a failure.**
  [0090](0090-the-packaged-product-record-store.md) built two tools and no join:
  one printed the 183 photographs in 59 bursts, the other validated the 87
  records, and **15 bursts sat uncited for two days with every gate green** —
  [0072](0072-a-guard-is-decorative-when-its-verdict-does-not-depend-on-the-thing-it-guards.md)'s
  shape exactly. `products.py --coverage`
  joins them. Three parts: the join lives with the **store** (whose completeness
  is the claim) rather than with the population; `source.burst` is **parsed**,
  never compared, because a composite like `"b026+b045"` makes an exact-string
  answer read **17** where the truth is **15** (`--probe` prints both, for
  ever); and a **gap reports while a contradiction fails**, because a check that
  can never reach zero is one nobody runs. 🔑 The 26 recipe and menu-leaflet
  photographs say so out loud in `data/intake/not-products.json` — with what
  they hold, who read them and when, because *"we looked and it is not a
  product"* and *"nobody looked"* are otherwise identical.
- [0103](0103-a-branch-has-an-id-and-its-position-is-not-it.md) — **a branch has
  an id, and its position is not it.**
  [0051](0051-a-dish-has-an-id-and-its-name-is-not-it.md)'s identity rule
  applied to a third entity: all 47 branches seeded from their labels by
  `tools/seed_branch_ids.py`, required and unique per record in `validate.py`.
  A branch had two names and neither was one — its `label` (optional, free
  text) and its **position**, since `data.js` projects `locations[0]` to the
  top level, so a branch inserted at index 0 moves the venue's address, phone
  and hours to a different shop in a diff that reads as an addition. The field
  is `id`, not `branchId`: a branch is a *place*, and a place's record already
  spells its identity `id`. 🔑 It became a **precondition** the day the owner
  ruled Cook at Home into a venue with branches (`470/050`) — a key a reader
  stores on their phone against a branch in a *shipped* record must survive the
  next payload refresh. ⚠️ Nothing enforces the immutability but the seeder's
  refusal to overwrite and the reader's eye — and that is equally true of
  `dishId` and `sectionId`, said out loud here rather than implied. Measured:
  **+330 bytes gzipped**, against the item's estimate of ~1 KB.
- [0104](0104-the-picker-names-a-substance-once-and-the-tags-stay-independent.md)
  — **the picker names a substance once, and the two fish tags stay
  independent.** [0095](0095-an-add-on-carries-both-axes.md) §1 writes
  `has-fish` and `contains-fish` from two independent rules on purpose, so
  `200/050`'s tag-keyed merge could not see *"Salmon contains fish — you asked
  to avoid it. Salmon is fish, so this is no longer vegetarian."* — one fish,
  twice. The merge keys on the **substance** now, through a map consulted in one
  expression whose only job is deciding which two SENTENCES are one. 🛑 It
  relates no two tags: the composer still reports them separately, neither
  implies the other, and all four halves of that are **asserted** rather than
  promised. Swept over 57 venues and 2,866 (dish, option) combinations in both
  avoid states: **22 → 0**, on 11 pairs across 2 venues, with the unflagged
  branch fixed for the same reason `050` fixed it. Break-probe: **4 of 6** new
  browser assertions fail and nothing pre-existing does — the other two pass in
  both states, and that is said rather than assumed.
- [0105](0105-a-day-may-say-nothing-and-that-is-not-closed.md)
  — **a day may say nothing, and that is not "closed".** `hours` had three
  states and needed four: `[]` said *the venue is closed that day* and nothing
  said *the venue did not say*. Abrakebabra publishes Sun–Tue, Thu, Fri and Sat
  and **no Wednesday line at all**, so its record had to claim a day it did not
  know or drop the six it did — and it dropped the six. A day may now be
  **`null`**, chosen over a sentinel because `hours: null` already means
  "nothing known about the venue’s week" and this is the same word one level
  down.
  🔑 Omitting the key was checked first and is **not** free: `segments()` and
  `groupWeek` read a missing key identically to `[]`, and `validate.py` demands
  all seven. `openStatus` gains a sixth state, `unknown-today`, which
  **carries words** — folding it into `unknown` draws no badge, and a blank is
  the same shape as the bug. Being open beats an unknown day (a Tuesday span
  running to 3am still reads *Open* on an unpublished Wednesday), and an unknown
  day between now and the next opening hedges the detail to *"next published
  opening Thu 12pm"*. 🚩 **Abrakebabra's hours were NOT restored** — no source
  in this repo records its times, only its days.
- [0106](0106-search-ranks-a-facet-match-above-a-text-match.md)
  — **search ranks a facet match above a text match** (Theme 27a). The haystack
  is wide on purpose and ADR 0050 measured that it never *misses* — it **adds**
  venues whose name merely contains the word. Measured before: two venues that
  are not cafés outranked four that are, and at `placeLimit` 6 two real cafés
  never reached the screen. A hit on **`area` or `cuisine`** now sorts above a
  hit on any other field, as a comparator key **above** the 1–4 text score, not
  a bonus folded into it — `+2` was measured and left the defect applied
  unevenly, which is worse than applying it consistently. Narrowing the haystack
  stays rejected (*"Charley Noble is a fair answer to 'Noble'"*), and both
  planes carry an assertion that a name coincidence is still findable, so a
  session that narrows instead FAILS rather than differs.
  🔑 The facet test is computed **independently of 27b's `matchField`**, which
  reports only the first field it finds and would call Groundup Cafe — named
  Cafe *and* tagged Cafe — a name match and demote it. Break-probe: 2 unit tests
  and 1 `focus_check` assertion fail naming the behaviour, and nothing else
  does; the fixture-refusal and both-match assertions deliberately still pass in
  the broken state, because a precondition is not a feature test.
  🚩 **Where the facet group exceeds `placeLimit`, the name coincidences fall
  off the VISIBLE page** — `total` is unchanged and they return at a higher
  limit, but that is not what "they still appear" predicts, so it is recorded.
  🤔 **`vibe` is deliberately NOT a facet and the case for it is real** — a
  closed vocabulary like the other two, but its keys are hyphenated compounds
  matched by substring, so "Bar" hits `garden-bar` and would promote an Asian
  restaurant over Charley Noble Eatery & Bar. Owner's call; one line to add.
- [0107](0107-the-evidences-provenance-is-committed-and-the-evidence-is-not.md)
  — **the evidence's provenance is committed; the evidence is not.** Simmer's
  four photographs are EXIF-dated 2026-08-25 and the record was written
  `verified: 2026-09-07`, because today is what a transcribing session knows —
  and `refreshCaveat` ages `verified`, so those 13 days delay the refresh
  warning by 13 days. ADR 0038's reader existed the whole time; nothing made a
  session use it and nothing could tell afterwards.
  🔑 The guard reads a **committed** provenance record
  (`data/intake/menu-sources.json`) rather than `intake/`, because `intake/**`
  is gitignored and a guard that only runs beside the raw material never runs
  in CI or in a worktree. 🛑 Presence is tested as **material, not a path** —
  `.gitignore` keeps three files inside `intake/`, so an `exists()` test read
  every clean worktree as live and reported all 14 venues as drift.
  🔑 A photograph dates a reading **exactly**; a PDF's `/CreationDate` bounds it
  **from below only** — `spices-indian` reads 2026-07-06 against 2023
  photographs and is correct. Only `in-store` and `paper-menu` are enforced;
  the other four methods leave no file to check and are listed, never silently
  skipped. 🚩 **The images are still NOT in the repo**, which the owner asked
  for: 64 of 68 files carry GPS and 4 photographs are 32 MB, so the size rule
  and the strip-or-refuse rule come first.
- [0108](0108-a-click-hit-tests-the-point-it-is-about-to-dispatch-at.md) — **a
  click hit-tests the point it is about to dispatch at.**
  [0101](0101-a-click-waits-for-a-still-box-and-a-starved-wait-buys-one-whole-retry.md)
  made a click wait for a **still** box; a box eleven pixels above the top of
  the viewport is perfectly still and 48 × 48, so both its conditions held and
  it dispatched at **y = −11**, hitting nothing. That is roadmap `340/190` (a),
  open since 2026-09-07 through two confident wrong diagnoses. Measured in the
  failing click: the harness's own `scrollIntoView` **works** (`scrollY 0`,
  centre `y = 40`) and the page moves 51 px on the **next frame** with no
  script touching it — `scrollTo`, `scrollIntoView` and `focus` were all
  monkey-patched and only the harness appears. ⚠️ Scroll anchoring is **ruled
  out** by probe and the Chrome mechanism is **not identified**; the fix asks
  about the outcome, not the cause. So after the box settles, `elementFromPoint`
  answers *will this click land?* — a descendant counts, an ancestor does not.
  🛑 **Off-screen re-scrolls (3 goes, inside the one existing budget); covered
  FAILS ON THE SPOT and is never scrolled away from**, because a control with
  something painted over it is exactly the defect `to_top_check` exists for, and
  a harness that scrolled until the overlay cleared would green that in
  seventeen tools at once. Both are `UnreachableElementError` → **exit 1**, the
  answer to the classification question `340/190` held open; the fallback stays
  at exit 2 and now sees no geometry failure at all. Paired interleaved: base
  **5/10** failures, branch **1/10** (load 29–85, not quiet), 41 consecutive
  passes when quieter, `0 re-scrolled` across the other tools' 261 clicks.
- [0109](0109-a-fixture-is-a-real-record-with-one-transform.md) — **a fixture
  is a real record with one transform, gated by the real validator.** The
  corpus is uniformly healthy, so a class of behaviour ships unexercised
  (roadmap `340/150`). Re-measured 2026-09-09 across all **57** venue files:
  **0** carry a `lifecycle.events` entry, **0** hold a `null` day, **0** an
  empty section, **0** an unpriced dish — while `menu.js` prints `—` for a dish
  with no price and `closure-ui.js` drops an overdue closure's stated return
  date, and **nothing had ever made either line run**. So a fixture is a REAL
  record with one named transform applied — derive, never author, because a
  hand-written venue is frozen on the day it was typed and does not grow
  `sectionId`, `dishId` or a branch `id` when [0058](0058-a-section-has-an-id-and-its-heading-is-not-it.md),
  [0051](0051-a-dish-has-an-id-and-its-name-is-not-it.md) and [0103](0103-a-branch-has-an-id-and-its-position-is-not-it.md)
  land. 🛑 **And every generated fixture goes through the REAL
  `tools/validate.py`**, not a second copy of the schema in JavaScript: it
  caught three faults before this was committed, including a module-level
  closure constant **aliased** into every fixture, so one `--selftest` case's
  mutation leaked into the next five and satisfied all of them. Not one of the
  three was visible in a browser. Rejected again: inventing a closed venue in
  `site/data/` (precached to every phone, [0047](0047-the-app-ships-only-what-it-renders.md))
  and a synthetic sibling corpus. 🚩 The standing consequence stands: these are
  the states someone thought of, and an unnamed one still looks exactly like a
  passing check.
- [0110](0110-a-rule-word-may-end-a-compound-never-start-one.md) — **a rule
  word may END a compound, never START one.** `\bburgers?\b` cannot see
  "Cheeseburger", and nothing reported that it could not. Three tokens —
  `burger`, `muffin`, `nugget` — may now carry a prefix and must still end at
  the token; the CLOSING boundary is never opened, because a sweep of all 57
  records says that would tag `eggplant` (12 rows) with egg, `Bundaberg` (4)
  with gluten and `edamame` (7) with dairy. Opening the leading boundary
  WHOLESALE is worse still: `kale` ×11 and `pale` ×7 from `ale`, `buckwheat`
  ×5 from `wheat`, `cornflour` ×1 from `flour` — the last two a false gluten
  warning on the rows a coeliac is hunting for, which is
  [0097](0097-a-hedge-is-not-a-warning.md)'s harm, not an over-warning.
  🔑 **`--compounds` is half the decision**: a bare list of compound words is
  safer and SILENT about the one that lands after it was written.
  🛑 **A fourth tail was withdrawn by the dry run** — `katsu` passed every
  false-positive check and still reached `tonkatsu`, all five of which are
  tonkatsu SAUCE, proposing
  three tags whose printed basis was untrue of the dish. 17 tags landed; twin
  warnings 21 → 18.
- [0111](0111-search-sinks-a-closed-venue-and-says-so-on-the-row.md) — **search
  sinks a venue that has CLOSED DOWN, and the row says which kind of closure it
  is.** Search never consulted the lifecycle at all: measured on the corpus of
  2026-09-09, a permanently-closed Sushi Bi led *both* "Japanese" and "Sushi",
  above three trading venues — top of the list precisely because nothing in
  `search.js` could see the one fact that disqualifies it. A closed key ABOVE
  [0106](0106-search-ranks-a-facet-match-above-a-text-match.md)'s facet key and
  the text score (last, not last-within-its-class: a shut café is a worse answer
  to "Cafe" than an open place merely named one), read through the SAME
  `isTrading` the home ranker uses — item `030`'s root cause was a second,
  cheaper copy of that rule. The row reuses `closureBadge` unchanged, INSIDE the
  link, so the closure joins the link's accessible name; `app.css` was not
  touched. 🚩 Sibling item `030` reads as if it covered this and did not — both
  surfaces it fixed are the home list. 🛑 Still latent: 57 records, every one
  trading, so the browser half runs on
  [0109](0109-a-fixture-is-a-real-record-with-one-transform.md) fixtures.
  Excluding a closed venue is rejected for the reader who is checking whether
  their old local has gone; a DISH at a shut venue is deliberately untouched.

- [0112](0112-a-layer-is-dated-by-the-document-it-was-read-from.md) — **a price
  layer is dated by the DOCUMENT it was read from, not by the folder it sits
  beside.** Roadmap `500/020` asked whether two 2025-11-25 photographs of the
  Takeaway @ Churton leaflet hid a price layer the repo had thrown away.
  ✅ **They did not** — all 179 prices match the held layer to the cent, zero
  differ, nothing to recover. 🔎 **But opening the other evidence showed the
  held layer's DATE was wrong.** Its 179 entries read `recorded: "2019"`; they
  were transcribed on **2026-07-06** from `menu 2.pdf`, a two-page scan of that
  same leaflet. The folder's 2019 photographs are **in-store counter shots
  carrying a price for seven dishes**, so they cannot be the source of 179 —
  the ADR 0023 retrofit dated the layer from the only other file in the folder
  and read one folder as one document. Corrected under ARCHITECTURE rule 5
  (*we* got it wrong, not the shop): overwrite, add no entry, entry count
  unchanged at 179 — which is why `check_append_only`, that counts entries,
  passes an honest redate by design. The **seven** the photographs do evidence
  keep that fact in their note. 🔑 The window on Churton's price rise goes from
  **seven years to five weeks**. Nothing under `site/data/` changed and no
  `DATA_VERSION` bump was owed. Also removes the premise of 0023's own
  rejection of full-precision dates — *"the Churton scan is dated only 2019"*
  was the corpus's one cited instance, and it was not real.

- [0113](0113-a-python-gate-names-the-tree-it-read.md) — **a Python gate names
  the tree it read, and it is never the working directory.** CLAUDE.md said
  EVERY check prints a second line naming its tree; only the browser checks
  did, so for more than half the verify list the mechanism against the
  drifted-cwd incident was a discipline again. `tools/lib/tree.py` now prints
  it from 26 entry points, in `browser.mjs`'s shape.
  🔑 **The root is the gate's own `__file__`, never `os.getcwd()`** — a
  cwd-derived helper is right in every ordinary run and wrong in exactly the
  case it exists to catch ([0072](0072-a-guard-is-decorative-when-its-verdict-does-not-depend-on-the-thing-it-guards.md),
  face 5). Detached HEAD, a stopped rebase and a linked worktree are each named
  out loud, because `git branch --show-current` is EMPTY mid-rebase and a blank
  where a branch goes reads as an ordinary run. `--self-test` stages the
  incident itself — a probe in tree A run with `cwd = B` must still name A —
  and reverting the root to `Path.cwd()` fails that case and only that case.

- [0114](0114-an-image-caption-is-evidence-one-tier-below-the-menu.md) — **an
  image caption is evidence, one tier below the menu.** McDonald's is 41 items
  with no description on any of them, and the only prose in the record is the
  image `alt` — which names cheese, mayonnaise, egg and a *sesame seed bun* on
  rows whose tag rows said nothing. Owner-ruled 2026-09-09 to read it. The
  ruling's substance is the TIER: `alt` describes a PHOTOGRAPH, so a finding
  from it is `PHOTO` **whichever rule fired**, never merged into
  `ingredient_text`, and read LAST so the menu's own words keep the credit.
  🔑 **What the weaker tier means on screen is a GATE, not a chip.** A PHOTO
  tag is refused on a dish carrying no `needs: allergens` caveat — the line
  that already renders as *"Allergen details unconfirmed"* — so no tag read off
  a photograph can land where the page claims a confirmed allergen picture.
  Today that gate refuses nothing (all 41 rows carry the caveat), which is
  [0072](0072-a-guard-is-decorative-when-its-verdict-does-not-depend-on-the-thing-it-guards.md)'s
  shape and is said out loud; the printed refusal and a two-row case with one
  caption are what keep it real. 34 tags on 19 dishes, five of them
  `contains-sesame`. Also re-runs [0097](0097-a-hedge-is-not-a-warning.md)'s
  free-from sweep, which had missed *"gluten friendly"* and shipped a false
  gluten warning on the row a coeliac reads the menu to find.

- [0115](0115-where-a-product-was-seen-is-a-business-not-a-coordinate.md) —
  **where a product was seen is a business, not a coordinate.** Supersedes
  [0090](0090-the-packaged-product-record-store.md) **rule 1 only** — *"No
  location, ever."* Read literally that rule forbids **reading** GPS at intake,
  which `tools/intake_exif.py` does for two live jobs (sorting loose photographs
  to a venue, and positive evidence of `verifiedBy: in-store`), so a future
  session could have over-applied it and silently broken a harvest that works.
  It also forecloses a product photographed **in a shop**, which is a fact about
  a business. Rule 1 becomes *no coordinate in a product record, and no position
  derived from a photograph taken at a private address*, with the intake read
  explicitly preserved and *where it was seen* admissible as a **venue reference
  or shop name, never a number**. Owner ruled 2026-09-09, **overruling the
  item's own recommendation** of reword-now / open-the-case-later. 🎯 He left
  one thing open: whether the validator rule ships **now** or when the first
  in-shop photograph exists — roadmap `500/060` stays open on that fork alone.
  🔑 The **negative** half already ships (`products.py` refuses every spelling
  of a coordinate and `SOURCE_KEYS` has no place field), and **ADR 0047 is not
  the objection** to the positive half — it cuts on `site/data/` vs `data/`, and
  a field in the record store costs no phone a byte. The precedent that bites is
  [0080](0080-a-venue-has-menus-plural.md) Decision 4: a shape recorded before
  its first instance is a hypothesis.
- [0116](0116-a-substitution-names-the-food-you-are-not-getting.md) — **a
  substitution names the food you are NOT getting.** Amends
  [0097](0097-a-hedge-is-not-a-warning.md) with a second per-match
  cancellation. BurgerFuel's `Gluten friendly bun` reads *"Switch the wholemeal
  bun for a gluten friendly bun"*, and the hedge cannot reach it — the negation
  qualifies the **other** bun — so `validate.py` carried a standing instruction,
  on the one gate nobody skips, to re-land a false gluten warning the owner had
  ruled off. 🛑 **The MIRROR CONDITION is the whole safety argument, not a
  refinement:** *"Swap the bun for lettuce"* is the same sentence shape on a
  dish that really does arrive in a bun, so grammar is not allowed to decide
  alone — a match is cancelled only when the **same food** is named after the
  pivot, which makes the destination the authoritative half and leaves
  *"…for a milk bun"* fully tagged. Roadmap `080/220 §3`'s name-level veto and
  `noTags` field are both the item-level veto ADR 0097 refused. Two verbs
  (`switch`, `swap`) because two verbs is what 5,844 corpus strings write;
  `substitute` refused because English uses it in **both** directions.
  Measured with every tag cleared: **3,213 findings → 3,212**, the one
  difference being that row. `--swaps` keeps the reach falsifiable.
- [0117](0117-a-door-is-declared-never-derived.md) — **a door is DECLARED,
  never derived.** Owner-asked 2026-09-09: *"the All dining drop down … needs
  Delivery added"*. Same axis he framed himself in 30g, so no fourth word — but
  the `<option>` alone would have shipped a control returning an EMPTY list on
  all 57 records, because `SERVICES` did not permit the value. 🛑 **The rejected
  alternative is the tempting one:** deriving delivery from a dish's
  `prices.delivery` ([0089](0089-a-dish-has-a-price-per-door.md)) needs no data
  edit and was already in the tree — and a venue that delivers at COUNTER prices
  has nothing to derive from, which on today's corpus is **nine of the ten**, so
  the derived filter offers ONE place and looks complete. Ten venues marked from
  their own `ordering` links naming a courier; **nine deliberately left unmarked**
  because *"Order on our site"* does not say whether it is delivered or
  collected, and the guess fails in the expensive direction. Reading that field
  ONCE by hand is what declaring means; reading it at query time is the ban.
  Also joins `ORDER_MODES` to `index.html`'s `<option>` list by test — each half
  is right alone while broken, and an option with no vocabulary entry reads
  "Delivery" over the UNFILTERED list. Break-probed 3 ways, failing 3 · 2 · 1.
- [0118](0118-an-allergen-key-a-build-cannot-name-is-carried-not-dropped.md) —
  **an allergen key a build cannot name is CARRIED, not dropped.** The cold
  review's suspicion (roadmap `150/030`) is real and was reproduced in two real
  browsers: two of a person's devices need not run the same build, so an older
  one strips a key it has never heard of, commits the stripped list on the next
  `set()`, pushes it — and the newer device's merge reads that as *"only they
  moved"* and **deletes the flag**, before the `DIET_FIELD` branch that would
  have asked. 🛑 **Every step is individually correct**, which is why 1,311 unit
  tests stayed green over it; the loss lives in the seam. Fixed at
  `sanitiseDiet`, the one gate every diet value passes, bounded by the
  `contains-` namespace + a length + a cap. **Rejected:** making the merge
  refuse any narrowing (cannot tell a stripped key from a deliberate un-tick, so
  it would ask forever), and declaring each client's vocabulary in the blob (the
  only thing that saves builds ALREADY cached — recorded as the next step, and
  the residual hole is stated rather than papered over). `dietary` is
  deliberately NOT given the same treatment: no namespace to tell a later
  version's key from a typo, and the cost is a filter rather than a warning.
  Also gives the ERROR view a way to turn sync off — it had Retry and nothing
  else, so the one verb that ends a broken pairing was reachable from every
  state except the one that needed it. `sync_check` 16 → 22; break-probe fails
  exactly 1, with its precondition and its control still passing.
- [0119](0119-the-stash-residue-check-warns-and-is-deliberately-not-automated.md)
  — **the stash-residue check warns, and is deliberately NOT automated.**
  `tools/check_stashes.py`, owner-ruled on roadmap `340/220` against *"leave it
  to the floor"*. The stack is per-**repository** — measured on git 2.50.1, a
  linked worktree lists the primary checkout's entries under the same
  `stash@{N}` selectors — so a bare `pop` anywhere takes `stash@{0}`, whoever
  made it. 🛑 **Three rejections are the record's substance.** It never mutates
  (no `--clean`: the residue this item found was dropped by somebody and
  `git reflog show stash` now says *"unknown revision"*, so who is
  unrecoverable); *"predates today"* is a **LOCAL** calendar day, not UTC (which
  would call a stash made at 1am NZST part of the previous UTC day) and not a
  hard-coded
  `Pacific/Auckland` (right on one machine, wrong on every other, and local
  already equals it there); and it is **kept out of the pre-commit floor and
  CI** although ADR [0072](0072-a-guard-is-decorative-when-its-verdict-does-not-depend-on-the-thing-it-guards.md)
  face 7 says an un-automated guard is no guard — because exit 1 describes
  *somebody else's* uncommitted work, so in the floor one peer's live stash
  blocks every commit in the repository, and in CI a fresh clone's empty stack
  makes it face 2 instead. `--selftest` builds throwaway repos (never this
  one's stack): 14 cases, including one instant under two `TZ` values demanding
  opposite verdicts, a genuine leftover `autostash` from a rebase that **exited
  0**, and a before/after SHA comparison proving the read-only promise.
  Break-probed 4 ways, failing 6 · 4 · 4 · 9.

- [0120](0120-the-inlined-floor-is-a-verbatim-stamp-and-our-enrichments-live-beneath-it.md)
  — **the inlined floor is a VERBATIM stamp, and our enrichments live beneath
  it.** atelier ruled `115/030` on 2026-09-19 that a child's copy of the `floor`
  region is the canonical text word for word — no compression, and `narrow=` on
  a `region=floor` stamp *reds* rather than excusing anything. That collided
  with the owner's own 2026-08-17 ruling keeping two deliberate forks; put to
  him with the collision stated, he ruled on 2026-09-21 **re-stamp verbatim,
  relocate every enrichment into the onramp beneath, lose nothing**. The block
  is now built by script from `floor:begin`/`floor:end` with the four
  placeholders filled by script, so "verbatim" is a property of the
  construction. 🚩 **The heading's pin carries no date** — the canonical heading
  has none, and an addition reds like a reword. **Rejected:** declaring
  `narrow=` (removed for this region, and it excuses omission not rewording),
  adding no markers at all (the marker is not the claim — the text is), merging
  the enrichments back into the canonical bullets (the exact compressed-copy
  failure our own block committed on 2026-09-06), and reinstating the
  `Source & drift` fork (upstream already adopted our fix). 🛑 **Nothing checks
  the block:** `stampscan` exits 2 here on the cross-repo `source=` (atelier's
  ST3) and reds by construction on the filled placeholders even when it
  resolves — both measured. The hand check, with its command, is now in the
  onramp and runs every pin bump.
- [0121](0121-heat-is-one-vocabulary-and-the-picker-is-a-screen-that-renders-it.md)
  — **heat is ONE vocabulary, and the picker is a screen that renders it.**
  Roadmap `200/080`, owner-ruled 2026-09-21: *name the screen, don't delete the
  data* — a chilli sauce that renders as neutral is a silence about heat. 🛑 The
  item's summary ("renders nothing") is **broader than the defect**: since
  `200/060` the composed chip row already showed heat AFTER a tick; what was
  silent was the picker, where Mild chilli and Hot chilli were drawn
  identically — so you had to tick one to find out, and ticking is how you order
  it. The words lived TWICE (menu.js, recipe.js) and a third copy was the
  cheapest fix; they live in `site/js/heat.js` once now, and the label test
  **refuses** a surface that does not reach it. **Rejected:** forbidding
  `spicy-*` in `validate.py` (the owner's ruling), a third local copy, chips for
  ALL of an option's tags (ADR 0096 — but heat is the exception, because it has
  no warning-line voice at all), and an emoji-only chip (WCAG 2.2 AA). The
  computed **accessible name** is asserted through the AX tree, because the
  space between the name and the chip exists only while `.tag` is
  `inline-flex`. `addon_check` 52 → 64; break-probe fails exactly 7, with the
  absence and geometry assertions still passing. 🚩 Carries one thing for the
  owner: this centralises **heat only**, next to his 2026-09-07 *"one shared
  source of truth … is declined for today"* on `340/230`.
- [0122](0122-declining-to-infer-is-not-asserting-an-absence.md)
  — **declining to infer is not asserting an absence.** Roadmap `470/030`, four
  owner rulings of 2026-09-21. In all three tagging calls the safer-*looking*
  move was to tag — cheese on a Turkish pizza, egg on a crumbed cutlet, rusk in
  an Italian sausage — and he declined all three, narrowing the class instead,
  on his 2026-09-07 reasoning that **an over-warning is not free**. ADR 0025's
  one-way rule permits adding a `contains-*` tag; it never said adding one is
  therefore right, and three sessions have read it as if it did. The fourth
  ruling is the counterweight: Dragonfly's Taiwanese Popcorn Chicken **keeps**
  its gluten tag, because the venue's own `gf-option` says the default is not
  gluten-free and removing it would be inferring an absence from a cookbook.
  🛑 A narrowing is a **lookbehind**, never an `exclude` — in that tool an
  exclude vetoes the row's membership of the whole class, so "pork sausages,
  italian sausage" would lose the pork. **Rejected:** tagging the six Turkish
  pizzas, the **price** argument for not tagging them (worthless, and recorded
  as worthless because a bad argument that reaches the right answer gets
  reused), a report that always fires, splitting `crumbed` by venue type, and
  silencing `abrakebabra/pizza-slice` by hard-coding a venue or by reading the
  section heading — which is `470/060`'s open question and not a child
  decision's to pre-empt. Report **3 splits/44 rows → 1/1**; `--strict` still
  not reachable. **No dish's tags changed.** The class table gets its first
  test (14 cases, 6 break-probes, in CI), two of them probing the **mechanism**
  because the veto and the lookbehind print an identical report today.
- [0123](0123-a-section-heading-is-evidence-a-report-may-read-and-the-writer-may-not.md)
  — **a section heading is evidence a report may read and the writer may not.**
  Roadmap `470/060`, owner-ruled 2026-09-24 (both halves, data first). The
  tagger read a dish's name, description, ingredients, photo caption and its
  section's **note**, and never the section's own **heading** — so 68 of 230
  items under `Pizza`/`Gourmet Burgers`/`Sandwiches` carried no gluten tag while
  162 neighbours did, and `hell-pizza`'s *Morning After* warned where *Mordor*,
  same dough, did not. 🛑 The probe, written **before** the feature, found a
  danger bigger than the *"Gluten Free Pizza"* one it was written for: a dry run
  over 57 records proposes **70 findings, ~48 of them false**, because a heading
  is often a **disjunction** naming the union beneath it (`Beer & Cider` →
  gluten on an apple cider; `Chicken & Fish` → fish on a McNugget) and often not
  about food at all (`Anti Pizza`, `Bun swaps`). **No hedge can see either** —
  there is no negation to read. So the heading becomes a fourth tier, `SECTION`,
  that is **reported and never written**; the count is the tripwire,
  `--tier SECTION` is the list. **Rejected:** the item's own option 1 (merge it
  into `ingredient_text`, which writes gluten onto a gluten-friendly bun, and is
  break-probed under that name); a no-disjunction filter (**measured: 19 of 70
  survive, 16 right — and the 3 wrong are the lamb shank and *both* protected
  BurgerFuel rows**); a `noPropagate` data field; putting it in
  `allergen_disagreements.py`; and the sibling-agreement test. Reuses ADR 0097's
  `first_unhedged`/`declared_free` rather than writing a second rule. 🛑 The
  breaker caught a **decorative guard in this record's own first draft**.
- [0124](0124-the-shopping-list-is-the-order-tallys-twin-not-a-second-list.md)
  — **the shopping list is the order tally's twin, not a second list.**
  (**§2 "where it lives" superseded by 0178**: per person and synced since
  2026-12-20.) Roadmap `250/040` (17e), whose bullet named the
  implementation: *"the same machinery
  as the order tally (`cart.js`) … build it as the tally's cook-at-home twin
  rather than a second list."* `createOrder` takes its storage key as a
  parameter — one line — and a shopping line **is** an order line with the
  vocabulary moved: `venueId` is the recipe, `dishId` is the ingredient's raw
  key (ADR 0070), `collected` is the trolley instead of the till, `price` is an
  ignored column. Nothing gathers, groups, totals or persists twice; the sheet
  reuses `.order-sheet`'s frame and its **collect-mode row**. Four judgements
  the bullet did not answer: **scaling** keys identity on the raw line and moves
  only the text (ADR 0076's seam), so rescaling the page does **not** rewrite a
  list you already took to a shop — it says the two disagree, in words, and
  offers to update, detecting it by comparing **amounts** rather than by storing
  a scale key (**rejected:** a new field, which is weaker *and* a walk of every
  table); **where it lives** is device-level like the tally (ADR 0012, *"one
  order for the table"* — **rejected:** per-profile, the consistent-looking
  wrong answer); **combining** never sums across recipes, because `125g butter`
  + `½ cup butter` is unit arithmetic over prose with **no round trip to prove
  it**; **clearing** has three sizes of exit and the big one asks twice. A tick
  survives an update where the amount did not move and dies where it did — a
  wrong tick walks the shopper past the shelf. Every table a new store touches
  is **asserted**, not reasoned about (the sweep has leaked twice). 🛑 One
  break-probe made `recipe_check` **abort instead of report**, because Clear
  correctly hides on an empty list; the guard that fixes it is in the check.
- [0125](0125-the-recipe-page-leads-with-a-photo-and-a-stats-panel.md) — **the
  recipe page leads with a photo and a stats panel, and the ingredients stand
  beside the method.** After the owner's reference page (Whittaker's). The DOM
  keeps the phone's reading order and a 60rem grid lays photo beside title and
  ingredients beside method in fractions, not a fixed sidebar. Four payload
  fields (`prepMinutes`, `cookMinutes`, `difficulty`, `estimated`), each
  rendered. Our estimates print **`est.` in words**, and the list says "Serves
  about 4". `recipe_estimates --check` fails when payload and record disagree
  on a value or on whether it is ours. `recipe_check` moves 37d to 900 px and
  adds nine side-column and labelling assertions, two of them break-probed.
- [0126](0126-an-add-on-option-has-an-id-and-its-name-is-not-it.md) — **an
  add-on option has an id, and its name is not it.**
  [0051](0051-a-dish-has-an-id-and-its-name-is-not-it.md)'s identity rule one
  entity down: the order line keyed each chosen option on its display name, so a
  venue renaming "Large" stranded every saved order, backup and share link that
  chose it. All 200 options seeded from `slug(name)` by
  `tools/seed_option_ids.py`, required, slug-form and unique **per group** in
  `validate.py`; stored rather than derived because a derived id cannot pass
  "a rename leaves the key unchanged" (**+0.74 KB gzipped**). A line stored
  before ids resolves by `slug(name)` and still merges; `CODEC_VERSION` is
  untouched — the id rides as an optional fourth tuple element, emitted only
  after a rename. 🔎 The item's "no delimiter" finding was false: the key
  always carried raw U+001F/U+001E, invisible in an editor; what was open was a
  separator *inside* a crafted part, now closed by construction.
- [0127](0127-a-settings-field-a-build-cannot-name-is-carried-not-dropped.md) —
  **a settings field this build cannot name is carried, not dropped**, the
  ADR 0118 pattern applied one level up (roadmap `150/040`). `sanitise()`
  used to drop any top-level field it didn't name, so a newer build's added
  preference was wiped by an older device's very next unrelated `set()`, and
  the next sync read the absence as a deletion. `futureSettings()` carries an
  unknown field through opaquely — never read or rendered, bounded by count,
  key length and value size, refusing the three prototype-touching key names
  — the same bounded-carry shape as `cleanAvoid`'s allergen keys. Break-probed:
  reverting it fails exactly the round-trip test and nothing else. The sibling
  finding — `mergePersonal` never carries `collectPersonalData`'s `other` bag
  of unnamed stores — is documented, not fixed: nothing is destroyed today, and
  merging a store this build cannot validate is the exact case `sync.js`'s own
  rule already refuses one level down.
- [0128](0128-an-image-is-stripped-to-an-allowlist-and-proven-or-refused.md) —
  **an image is stripped to an allowlist and proven clean from the written
  bytes, or refused** (roadmap `340/250` parts 1–3; the import, part 4, stays
  with the owner). One strict reader, `tools/lib/imagemeta.py`, fails a file
  on ANY structure outside its list — GPS, XMP, IPTC, MakerNote, thumbnails,
  Apple's MPF image appended after EOI — and on any format it does not parse
  (HEIC, PDF…). `strip_exif.py` keeps the coded pixels byte-identical,
  Orientation, and a sanitised colour profile, then refuses unless the
  verifier, a second reader and a pixel-bytes comparison all agree.
  `check_images.py` gates every tracked file in CI. A decode comparison was
  measured and rejected: macOS picks a different JPEG decoder on Apple's
  `AMPF` hint. Stripping saves under 5% of 1.94 GB; size is still the owner's.
- [0129](0129-the-fx-refresh-restamps-itself-instead-of-going-stale.md) —
  **the FX refresh restamps itself instead of going stale** (roadmap
  `280/020`). The weekly PR used to cut a per-date branch
  (`fx/refresh-<AS_OF>`) and stamp `DATA_VERSION` once, at cut time; a PR
  blocked for weeks by an unrelated floor finding then risked merging a
  `DATA_VERSION` *behind* whatever `main` had moved to since —
  `check_versions.py`'s `went_backwards()` exists exactly for this. Now: one
  stable branch (`fx/refresh`), rebuilt from *current* `main` on every run,
  restamped on every push to `main` as well as the weekly schedule — so an
  open PR is never more than one `main` commit stale when its checks are
  judged. Fixes the backward-version hazard (reason 2); does **not** fix the
  floor failing on unrelated findings elsewhere in the tree (reason 1) — that
  is `340/180`'s narrower-required-check-set question, the owner's ruleset
  call. Verified against the repo's own `check_versions.py` in a throwaway
  local git repo staging the exact incident: the old dated branch is refused,
  the restamped branch is not.
- [0130](0130-a-group-that-selects-a-variant-is-not-an-add-on.md) — **a group
  that SELECTS a variant is not an add-on** (roadmap 28k + 28s). An add-on group
  gains `kind: "adds" | "selects"`, absent = adds, so no existing group moves. A
  `selects` group chooses which plate: exactly one `default`, each variant priced
  with its own word `dishPrice` (the whole dish price, never a surcharge every
  older reader would add), `select`/`max`/group `price` refused, labels optional
  and prices shareable (28b's counter-examples). ADR 0048 §3 is **not** amended:
  a variant must restate its dish's dietary claims exactly, so intersection can
  neither strip one nor be asked to restore one — 28i's option 3, enforced. Two
  ladders on one dish and channel prices beside one are **refused, open**. The
  picker withholds `selects` until 28m. 28s: twin-allergen second join, stale
  pick/pairing warning, `rename_check.mjs`, vacuity guards in `to_top_check`,
  written refusals where a check cannot see dishes. 🔎 A heart under a
  `formerIds` id does **not** light the menu row (measured) — a fourth follow-on
  28j did not list, left for 28l.
- [0131](0131-personal-notes-on-a-recipe-merge-like-a-rating.md) —
  **personal notes on a recipe merge like a rating, not like a heart** (roadmap
  `250/040`, 17e's personal-notes bullet). Keyed on `recipeId(venueId, item)` —
  the same rename-safe join `checklist.js`/`shopping.js` already use, so a
  renamed recipe keeps its note for free. Stored as the same flat
  `{key: text}` shape a rating's `{key: score}` map is, so it goes through the
  identical three-way `mergeMap` sync already had, rather than a second
  implementation of "merge a map" — `mergeMap` now takes an explicit conflict
  `kind` so a rating conflict and a note conflict are labelled apart
  (`CONFLICT_RATING` vs `CONFLICT_NOTE`) without being two functions. A
  genuine two-sided edit resolves the same deterministic-but-not-chronological
  way a rating's does; a wall-clock `editedAt` was considered and rejected —
  this layer trusts no device's clock over another's, on purpose
  (sync-merge.js's own header). Walked through `profiles.js`
  `SCOPED_BASE_KEYS`, `personal-data.js`'s collect/sanitise/summarise/apply,
  `sync.js`'s `writeSnapshot`/`sameSnapshot`, `sync-merge.js`'s `mergeOne` and
  `sync-start.js`'s wiring — each asserted, not reasoned about. Substitutions
  (17e's other bullet) remain untouched: owner-authored content, never
  generated.
- [0132](0132-closure-is-per-branch-and-the-venue-is-the-floor.md) — **closure
  is per branch, and the venue's closure is the floor** (roadmap `210/040`,
  items 1–4, owner-ruled 2026-08-22). A branch may carry `lifecycle` — the
  venue's block one level down, `added` optional — folded by the same
  `venueState` and validated by the same code. `branchClosure` settles it
  against the venue's: the more severe wins, ties go to the venue, so a
  venue-level closure still shuts every branch. `leadBranch` gains `"shut"`
  and a tier, so a shut branch never leads while a trading one exists — even
  one its hours call shut right now — and `nearestBranch` skips shut
  branches so the home card agrees. `isGone` is given its job (it replaces a
  hand-typed copy in `app.js`), not deleted. Zero data changes. 🔎
  `NEVER_OPEN` (`{}`) had read as `unknown-today` since ADR 0105, not closed;
  now every day `[]`.
- [0133](0133-a-chosen-variant-prices-the-row-and-the-default-is-the-dish.md) —
  **a chosen variant prices the row, and the default IS the dish** (roadmap
  28m). Amends 0130 §5: the picker draws a `selects` group — radios, default
  checked, no "None", no cap, whole prices, offered first. The row's price is
  the chosen variant's `dishPrice`, never the dish's price plus it
  (`configuredPrice`). A non-default variant goes on the order line as an
  ordinary `{ group, id, name, price: 0 }` option, so Small and Large are two
  lines and every table that carries a line (cart, share codec, backup) carries
  it with no new field; the **default is left off**, because it is the dish as
  listed — so a line saved before the dish had a ladder still merges. 🚩 A fork:
  recording the default would name it on the order sheet and split every saved
  line on the day 28n migrates. An unlabelled variant is named by its price and
  group ("$24 size"). Search unchanged (open owner question).
- [0134](0134-anonymous-visit-analytics-are-allowed-and-disclosed.md) —
  **anonymous visit analytics are allowed, and the site says so** (owner-ruled
  2026-09-28). Cloudflare Web Analytics had been injected zone-wide on
  `myspot.nz` since 2025-10-20, making "no analytics, no beacon" false on the
  live page; the owner ruled keep it and disclose it. Recording *use* is
  allowed; accounts, cookies, personal information and location stay out.
  Supersedes the no-analytics goal 0001 cites; the zero-build decision stands.
- [0135](0135-an-estimated-recipe-stat-is-shown-unmarked.md) —
  **an estimated recipe stat is shown unmarked** (owner-ruled 2026-09-28).
  Amends 0125: the stats panel drops both the key line and the `est.` beside
  a value we estimated. The data still records which values are ours, the
  list row keeps "Serves about N", and 0066's timer marking is untouched.
  Records the advice (a reader can no longer tell our guess from the recipe's
  on the panel) without reopening the ruling.
- [0136](0136-may-contain-is-a-trace-tier-never-a-tag.md) —
  **"may contain" is a trace tier, never a tag** (owner-ruled 110/020,
  2026-08-16 and 2026-09-09; 350/020, 2026-09-28). A dish's `trace` +
  `traceSource` sit beside `tags`; every tip carries "May contain traces of
  … — source", and a reader who FLAGGED a traced allergen gets a dashed "May
  contain …" chip, never folded. No chip for anyone else; the row accent stays
  present-only. The lava cakes' and brownie's Whittaker's peanut/nut tags
  became trace.
- [0137](0137-a-field-a-future-screen-will-render-may-ship-before-it.md) —
  **a field a future screen will render may ship before it** (owner-ruled
  2026-08-16; owed since then). Amends 0047 with the "or may with future
  features" half its Consequences and CLAUDE.md dropped. Owner-named features
  only, recorded where the field is defined; the trace tier was the one case,
  and it is now rendered.
- [0138](0138-a-recipe-ingredient-is-a-fixed-add-on.md) —
  **a recipe ingredient is a fixed, pre-selected add-on** (owner-ruled
  2026-09-28, 22e step 4). An ingredient line may be `{ text, tags?, trace?,
  note?, noteSource? }`; a line with tags is a PART composed through
  `composeTags` at `data.js`'s load seam (allergens union, claims intersect).
  Notes say who wrote them; an inferred one says "Our suggestion". The brownie
  gained `contains-soy` (Whittaker's states it).
- [0139](0139-the-recipe-list-preview-is-read-only.md) —
  **the recipe list's preview is read-only** (owner-ruled 2026-09-29).
  Supersedes 0034 §6's second entry point: the Cook at Home list's expanded
  "Ingredients & method" has no Start cooking and no ingredient ⓘ; the recipe
  page is the one way into cook mode and the one place a note reads.
- [0140](0140-halal-kosher-meatarian-and-pork.md) —
  **Halal, Kosher and Meatarian are food preferences; pork is a presence
  tag** (owner-ruled 2026-09-29). `contains-pork` is inferred (named pig
  products; usually-pork foods unless another meat is named) and reached
  through Halal/Kosher, never an avoid chip. `halal`/`kosher` are dish-level
  claims only a venue states. Stored in top-level `foodPrefs`; Meatarian is
  inert. Supersedes 0092's rejection of a `contains-` meat tag, for pork only.
- [0141](0141-no-estimate-wording-on-prices-and-the-order-total.md) —
  **No estimate wording on the spend line, the price chip or the order total;
  "~" on the recipe list** (owner-ruled 2026-09-29). "Estimated total" →
  "Total" (its "confirm at the till" caption stays); "about" → "~" on the Cook
  at Home row, spoken "about". About states Faves is unaffiliated. Currency,
  travel and allergen wording not ruled on and unchanged. Amends 0125 §5.
- [0142](0142-the-footer-is-on-every-page-and-carries-about-and-suggestions.md) —
  **The footer is on every page and carries About and Suggestions**
  (owner-ruled 2026-09-29). About and "Suggest or report" leave the ⋯ menu;
  the latter is re-titled "Suggestions" and sits beside "About & privacy".
  Share this app sits above Settings. Cook mode's modal already covers the
  footer. Amends 0028's third entry point.
- [0143](0143-the-venue-spend-line-carries-a-tilde.md) —
  **The venue spend line carries a "~"** (owner-ruled 2026-09-29):
  `$$ ~$16 per person`, spoken "about", still no words. Amends 0141's first
  row only; the home chip stays bare.
- [0144](0144-the-home-price-chip-carries-a-tilde.md) —
  **The home price chip carries a "~" too** (owner-ruled 2026-09-29):
  `$$ ~$16pp`, spoken "about". Amends 0143's "not ruled on".
- [0145](0145-faves-scales-by-partition-and-fingerprint-and-user-data-by-versioned-store.md) — <!-- wrapscan:allow: a link target cannot wrap -->
  **Faves scales by partition and fingerprint, and user data by a versioned
  store** (owner-ruled 2026-09-30, design only). Published data in four layers
  with a fingerprint per file, so a phone fetches only its partitions and only
  what changed. Offline scope becomes "your partitions". All user data moves to
  one IndexedDB database with a forward-only upgrade chain. Six phases,
  roadmap `510`.
- [0146](0146-the-scaling-design-revised-after-its-cold-review.md) —
  **The scaling design, revised after its cold review** (owner-ruled
  2026-09-30). Supersedes parts of 0145 and amends 0127(b). The IndexedDB move
  is deferred (recipes fit in local storage); sync keeps one core copy and
  splits only recipes into buckets; older code carries unknown stores through
  and pauses only when a known store changes shape.
- [0147](0147-data-reads-come-from-the-phones-own-store-and-every-download-is-checked.md) — <!-- wrapscan:allow: a link target cannot wrap -->
  **Data reads come from the phone's own store, and every download is
  checked** (`510/030`). Network-first reads are rejected; an edit reaches an
  online phone one screen later, a trade the owner kept (2026-10-01).
- [0148](0148-the-data-check-waits-about-three-minutes-and-the-wait-survives-the-worker.md) — <!-- wrapscan:allow: a link target cannot wrap -->
  **The data check waits about three minutes, and the wait survives the
  worker** (owner-ruled 2026-10-01, `510/180`). A data read does not check the
  catalogue within ~3 minutes of the last check that succeeded; the time is a
  record in the data store, so a stopped worker keeps it. A resume and a forced
  check still go at once. Amends 0147's "once every 10 s".
- [0149](0149-the-first-install-revalidates-the-shell.md) —
  **The first install revalidates the shell rather than re-downloading it**
  (owner-ruled 2026-10-01, `510/170`). A first install fetches the shell with
  `cache: "no-cache"`: the server's 304 or the new bytes, never a stored copy
  on the browser's own say-so. `precache_check` reproduces the 2026-08-16
  incident to prove it. Update installs and data keep `reload`. Supersedes
  part of 0056; records that 0056's `_headers` half is not live for `js/`.
- [0150](0150-update-installs-revalidate-the-shell-too.md) —
  **Update installs revalidate the shell too** (owner-ruled 2026-10-01,
  `510/270`). Every install fetches the shell with `cache: "no-cache"`; data
  keeps `reload`. Shipped only after `tools/etag_survey.py` showed, across
  five real Pages deploys, that the ETag changes exactly when the bytes do.
  An update with one changed file goes from 621 to 66 KB gzip. Supersedes 0149
  decision 2.
- [0151](0151-each-sync-code-is-one-durable-object.md) —
  **Each sync code is one Durable Object** (owner-ruled 2026-10-02,
  `510/340`; built, not yet deployed). Each user's copies live in one
  SQLite-backed Durable Object, so a read always sees the latest write and
  `If-Match` is a synchronous compare-and-swap; the HTTP interface is unchanged,
  so old builds are fixed too. Retention is the KV Worker's to the day. KV is
  imported once per user, only five minutes after the deploy (a check on the
  copy cannot see a stale read), and mirrored for a lossless rollback.
- [0152](0152-three-guards-for-old-hearts-coming-back.md) —
  **Three guards for old hearts coming back** (owner-ruled 2026-10-02,
  `510/380`, `390`, `400`). A heart on a moved recipe follows it, in memory on
  every read and merge input, not by a storage migration; a merge with no base
  asks first and an unanswered question means nothing syncs; the device log
  keeps only syncs that did something.
- [0153](0153-a-retired-dish-id-is-absorbed-on-read-and-gated.md) —
  **A retired dish id is absorbed on read, and gated against git**
  (`310/090`, 28l, under the owner's 28j ruling). A page hands each record to
  the heart and rating stores, which move an entry on a retired id onto the
  dish claiming it, in memory, so the row lights and the favourites query
  keeps it. `validate.py --against REF` fails an id nothing answers for any
  more; `split_data.py`'s round trip folds rows onto a dish that claims their
  ids.
- [0154](0154-saved-orders-store-ids-not-names-and-stay-off-sync.md) —
  **Saved orders store ids, are per person, and stay off sync** (Theme 26a). A
  saved line keeps dish and option ids plus a name/price snapshot; recall
  re-prices from the live menu and skips-and-names what no longer resolves. Per
  person; outside `SCOPED_BASE_KEYS`; in the backup file only via
  `collectPersonalData(…, { localOnly: true })`, which sync never passes.
- [0155](0155-a-branch-that-is-anywhere-says-so-as-a-value.md) —
  **A branch that is anywhere says so as a value** (`470/050`, owner-ruled
  2026-09-08). Cook at Home's one public branch has
  `"address": {"anywhere": true}`, never an absent field or null. Only a recipe
  collection may use it, and its shipped branches must. It carries no
  lat/lng/phone, and near-miss spellings are refused. `data.js` normalises it
  to `address: null` + `anywhere: true` before any renderer sees it. The sort
  and the distance cut are unchanged (no distance). Sorting it at the reader's
  position is left to the owner.
- [0156](0156-a-required-choice-has-no-none-and-add-waits.md) —
  **A required choice has no None, and Add waits for it** (`200/090`,
  owner-ruled 2026-10-03). `"required": true` on a pick-one `adds` group, set
  only where the menu says "choice of" / "choose": no None, nothing
  pre-selected, and both Adds (picker and row) go `aria-disabled` with the
  reason in words until it is answered. Refused on `selects` and pick-many
  groups. Never changes an allergen warning.
- [0157](0157-a-size-ladders-default-is-the-menus-else-the-cheapest.md) —
  **A size ladder's default is the menu's, else the cheapest** (`200/110`,
  owner-ruled 2026-10-03). A `selects` default dearer than its cheapest sibling
  is a `validate.py` error unless `data/defaults/<venue>.json` records the cue
  (`wording` or `headline`) with the printed text. Repo-only, because a shipped
  `defaultFrom` would be a field no screen renders (0047/0137). Rows are checked
  both ways, so a stale cue errors. Spices Indian's three Full defaults stay as
  `headline`. The `adds` side needs no rule: it has no default.
- [0158](0158-an-unfinished-dish-is-flagged-on-the-sheet-and-finished-there.md) —
  **An unfinished dish is flagged on the order sheet and finished there**
  (`200/130`, owner-ruled 2026-10-03). Add still waits on the menu (0156); any
  line missing a compulsory choice, however it arrived, shows on the sheet with
  a words-first warning, a floor price and a total that says it is short, and the
  choice is made in place with the picker's own question and allergen sentence.
  Finishing re-keys the line and merges into an identical one. Recall lands such
  a line flagged instead of dropping it.
- [0159](0159-a-must-see-choice-opens-when-you-press-add.md) —
  **A must-see choice opens when you press Add** (`200/120`, owner-ruled
  2026-10-03 and 2026-10-16). The row's ＋ Add (none to one) opens the picker, a
  closed `<details>` today, for every `selects` ladder by rule and any `adds`
  group flagged `"mustSee": true` (four are: Gong Cha size, two coffee-milk
  groups, Abrakebabra combo); the dish is still added. A change made in the
  revealed picker **updates the one unit just added** (a move of one unit, joining
  an existing line or splitting a larger one) until the reader confirms a quantity
  or closes it. Words on the page and in a status region, no focus move (the
  stepper now keeps focus across its own re-render). `required` is not must-see;
  `mustSee` on a `selects` or `required` group is an error.
- [0160](0160-a-failed-launch-is-retried-and-a-refused-click-leaves-a-photo.md) —
  **A failed browser launch is retried, and a refused click leaves a photo**
  (`510/420`). `launchChrome` retries once, loudly, when Chrome never writes its
  DevTools port file (CI hit it three times); a per-call retry stays forbidden
  because a launch with no page re-issues nothing. An unreachable or unstable
  click now saves a screenshot and a page-state line.
- [0161](0161-google-maps-is-a-source-for-opening-hours-on-two-chains.md) —
  **Google Maps is a source for opening hours on two chains** (`080/130`,
  owner-ruled 2026-10-03). `google-maps` is a `detailsVerifiedBy` value, legal
  only on a branch of McDonald's or Subway that has hours, and never as a menu
  source. It renders as "Opening hours … read from its Google Maps listing", never
  in the first-party voice. A 24-hour day is `["00:00", null]`.
- [0162](0162-serve-n-people-and-makes-are-labelled-facts.md) —
  **"Serve N people" is the scale chosen by another name, and "Makes" is its own
  labelled fact** (`250/010`, owner-ruled 2026-08-16). A stepper moves the same
  scale as ½×/1×/2×/3× (N people from S is N/S; cook mode and the shopping list
  follow through the key), says "about" under an estimated base, and keeps focus
  and announces itself across the page's rebuild. `yield` ships on the four stated
  ones and renders as a "Makes" cell, shown as written at any scale but 1×.
- [0163](0163-a-pick-many-group-can-ask-for-n-picks-and-charge-for-extras.md) —
  **A pick-many group can ask for N picks and charge for extras** (`200/140`,
  owner-ruled 2026-10-03). Three optional fields: `min` (the reader must pick at
  least N; exactly N is `min == max`) is an obligation through the same `owed`
  mechanism as `required` (picker gate, row Add, sheet finish, recall); `included`
  + `extraPrice` charge a fee per pick beyond an allowance, carried in the line's
  price, on free options only. Leaving all three out changes nothing. Charley
  Noble's "Choose two" is the one data change; the grill sauce and Hell's dips
  fit the shape but are not structured groups yet; per-category counts inside a
  build are left out on purpose.
- [0166](0166-a-dish-states-its-minimum-order-and-what-its-price-is-for.md) —
  **A dish states its minimum order and what its price is for** (`200/170`). Optional
  `minQty` (integer >= 2) and `unit` (`each` / `per person` / `per 100 g`), only
  where the menu prints them. A new line starts at the minimum, ＋ jumps a short
  line to it, − at the minimum becomes ✕ and removes the line. The rule is read
  from the live record when the sheet draws (never stored on a line), so old and
  shared lines are judged too; a short line is flagged in words and the total says
  so. A per-100 g line shows its unit price and is left out of the total, which
  says so. Recall raises a short quantity and says it. Party-size scaling, per-head
  platters and multi-buy stay in prose.
- [0164](0164-the-activity-log-is-per-person-device-local-and-honest.md) —
  **The activity log is per person, device-local, capped at 500 and honest**
  (`390/010`+`390/040`, owner-ruled 2026-08-16). `faves.activity.v1` rides
  `profileScopedStorage()`, is outside `SCOPED_BASE_KEYS` and the sync snapshot,
  and travels only in the backup file (named per-person field, merged by union).
  No per-entry delete: removals appear as removals. `settings.change` records the
  dial's name, never the value, enforced in the recorder. Stores record after
  their own write and never throw.
- [0165](0165-a-booking-link-is-an-ordering-kind-the-venue-published.md) —
  **A booking link is an `ordering[]` entry with `kind: "booking"`, and the venue
  published it** (`400/010`, roadmap 33a). Renders as "Book a table" on the contact
  card, never under "Order online", never an in-app flow, and no "Call to book".
  Shipped only if the venue's own website published it and it answered 200; each
  has a provenance row in `data/bookings/` that `validate.py` checks both ways.
  Six venues ship; Now Book It links are withheld (its pages cannot show a venue
  today, and answer 200 to any id).
- [0167](0167-delete-everything-is-an-epoch-the-whole-group-honours.md) —
  **"Delete everything" is an epoch the whole sync group honours** (`180/010`,
  owner-ruled 2026-08-16). A second typed control (`delete everything`, not
  Reset's `I agree`) that erases every `faves.` key but a four-key keep-list
  (sync pairing, storage stamp, two browser answers). A three-way merge cannot
  carry it (what another device added since the base merges back; four stores
  never sync), so it travels as a marker in the snapshot: the side whose
  deletion is newer voids the other, and the later of two simultaneous
  deletions wins on both ends. No device count in the wording.
- [0168](0168-a-swap-names-what-it-replaces-and-removes-nothing.md) —
  **A swap names what it replaces, and removes nothing** (`200/160` part 1). One
  optional `replaces` on a pick-one group, a noun phrase in the menu's own words;
  validate.py requires every dish offering the group to state it. The picker says
  "instead of the milk bun" and the line reads "No gluten added bun (instead of the
  milk bun)", carried in the option `name` so the codec, backup and saved orders
  need no change. Words only: `composeTags` never reads it, so allergens still
  union in and a swap drops no tag or warning (tested, break-probed); whether a
  swap may drop the replaced component's allergen is the owner's decision.
- [0169](0169-provider-branch-and-menu-are-three-independent-objects.md) —
  **Provider, branch and menu are three independent objects** (Theme 41,
  owner-directed 2026-11-15/16). Not a hierarchy: joined by relationships
  (operated by, offered by, serves), each of which is data and can start and
  stop. A provider has at least one branch and one menu. Time in three senses
  (lifecycle, availability, versions); one availability model for branches
  and menus with three kinds of evidence (sighting, announcement, schedule);
  branch kind permanent/temporary/mobile; a meal is not a menu; more than one
  provider may offer cooking at home. Storage not decided; staged migration,
  each stage its own ADR, today's venue file the degenerate case throughout.
- [0170](0170-recipe-quantities-are-a-third-usage-and-only-the-us-converts.md) —
  **Recipe quantities are a third usage, and only the US converts** (`260/010`,
  18b). `cooking` joins `distance` and `oven` on ADR 0087's usage table; no new
  setting. A US reader sees cups, tablespoons, teaspoons, quarts, ounces and
  pounds: US cup 236.588 ml (not the 240 ml label cup), so a NZ cup reads 5.7%
  more; spoons within 3% keep their words. Runs after the 17a scaler, rounds once,
  never turns volume into weight, and returns a line it cannot spell within 8%
  exactly as written, marked "as written". GB stays metric: CLDR has no cooking
  usage and its GB volume row has no cup. A judgement, put to the owner.
- [0171](0171-family-recipes-the-owner-made-private-leave-the-research-store.md) —
  **Family recipes the owner made private leave the research store** (`340/400`).
  Narrows ADR 0047's keep-forever rule for five records: their history rows and
  estimates are removed from `data/`, on the owner's pick "Remove completely".
  Git history keeps the old text, accepted. The tool that read those rows
  refuses for them by design.
- [0172](0172-method-step-measures-convert-for-a-us-reader.md) —
  **Measures in method steps convert within one dimension, for a US reader**
  (`260/050` (a), 18e). Tins, thicknesses, cups and weights inside a step's prose
  are rewritten at render time for exactly the readers 0170 converts, by formula
  and never across volume and weight: a tin to the nearest whole inch within 6%
  (20 cm is an 8-inch tin), any other length to a ruler grid (4–5 mm is 3/16
  inch), volume and weight by 0170's own `spell`. One function (`convertStep`)
  serves the recipe page, cook mode and the collection preview; nothing is scaled;
  a measure with no honest spelling is left as written. Proven over every step.
- [0173](0173-a-dish-s-own-measures-convert-beside-the-menu-s-words.md) —
  **A dish's own measures convert BESIDE the menu's words, and a marker spares a
  name** (`260/060`, 18f). `12 inch` reads `12 inch (30 cm)` and `8oz` reads `8oz
  (240 ml)` for a NZ reader, `330ml` reads `330ml (11 fl oz)` for a US reader;
  never instead, never a measure already in the reader's units, within one
  dimension by formula. The exception is data: `measure: "name"` on McDonald's
  Quarter Pounder, `"fluid"` where `oz` is a cup. Render-time on the menu screen
  only; the order line, search and allergen tagger keep the raw text. The whole
  corpus is classified and asserted exactly.
- [0174](0174-a-length-before-a-noun-is-inch-a-bracket-restating-us-units-stays.md) —
  **A length before a noun is `-inch`; a metric bracket after a US figure stays**
  (`260/070`). Refines 0172: `a 20cm cake` reads `an 8-inch cake` (the word after
  the figure is a noun, not a preposition, conjunction, adverb, dimension word or
  verb form), `7cm across` stays `2¾ inches across`; `10 inch (25cm)` and `8 oz
  (225g)` are left as written, never converted twice; the cook-mode timer
  notification now speaks the reader's units like the face and the voice do.
- [0175](0175-a-scaled-recipe-suggests-a-tin-beside-its-own-words.md) —
  **A scaled recipe suggests a tin beside its own words** (`250/090`, 17h). A recipe
  that names a sized tin or a count carries `vessels` (the exact words, shape, size or
  count, a noun), keyed by its words and not a step number. At any scale but 1× the
  step keeps its own words and a bracket follows: `a 20cm cake tin (at 2×: a 28cm
  tin, or two 20cm tins)`; area scales with the factor so a diameter grows by its
  square root, rounded to an owned size within 10% of the area, else a whole number of
  the recipe's own tins, else deeper or shallower only with the recipe's own doneness
  test; a count scales by count. In the reader's units through `convertStep`; no
  cooking time is shown or changed (17i). One function, `showStep`, for the page and
  cook mode.
- [0176](0176-headings-notes-per-100-g-and-add-on-labels-convert-beside.md) —
  **Section headings, notes, `per 100 g` and add-on labels convert beside too; a
  spelled-out metre converts** (`260/080`). Extends 0173: a US reader sees `Beer
  (330ml [11 fl oz])` (heading and its jump chip), `330ml (11 fl oz)` in a note,
  `per 100 g (3½ oz)`, and `1L (34 fl oz)` as an add-on label in the picker; the
  radio's value, the order line, the cart and the share text keep `1L`.
  `addons-ui.js` becomes the second module allowed to import the converter. A
  spelled-out `metre` converts for a US reader (`a metre (39 inches) box`); a bare
  `m` never does. A group's name and a photograph's alt stay as written.
- [0177](0177-saved-orders-sync-between-a-persons-own-devices.md) —
  **Saved orders sync between a person's own devices** (`220/020`, 26b,
  owner-ruled "YES, SYNC IT" 2026-10-18). Supersedes 0154 §3 only. A named
  per-person `savedOrders` field in the sync snapshot (beside `SCOPED_BASE_KEYS`,
  not in it, so the store's own sanitiser stays on the path), merged three-way by
  order id like a rating (not `mergeSet`, because an order is edited in place; an
  edit beats a delete; two orders sharing a name are both kept). `STORE_SCHEMA.savedOrders`
  goes 1 → 2 so an older build pauses ("Update Faves") instead of syncing around
  the store; a copy with no list is "no opinion", never "none". Every enumerating
  table is walked in the record; Delete everything still reaches it (0167).
- [0178](0178-the-shopping-list-is-each-persons-and-syncs.md) —
  **The shopping list is each person's, and syncs between their devices**
  (`250/120`, the owner's pick 2026-12-05: "Yes, sync it"). Supersedes 0124 §2 (and
  the table rows that followed from it). The first real step of the upgrade chain,
  schema 1 → 2, moves each device's list to whoever was active (decided by
  profiles.js's own sanitiser, now in the pure `profile-registry.js`). A named
  per-person `shopping` field in the backup and the sync snapshot, merged three-way
  by line (a change beats a removal; new lines kept in the recipe's order by a rule
  symmetric in the two devices). `STORE_SCHEMA.profiles` goes 1 → 2, the number
  every older build knows, so they pause instead of syncing around the list;
  `shopping` is numbered 2. A copy with no list is "no opinion".
- [0179](0179-an-amount-is-written-into-a-step-only-when-the-words-leave-no-doubt.md)
  —
  **An amount is written into a method step only when the words leave no doubt**
  (17c, `250/030`). "Cream the 125g butter": the ingredient list's own figure, at the
  chosen scale, in front of the name, in the recipe page and cook mode alike. Read
  from the words, with no schema, and refused on any doubt (two lines it could mean,
  named twice, half or the rest of it, dusting and greasing, "egg mixture", one line
  the scaler will not scale). A step's own "1 cup of flour" now follows the scale,
  closing 0172 §7. Every amount in the published recipes was read by a person. 36b's
  `steps[].uses` stays the owner's call, for the split it alone can record.
- [0180](0180-a-second-menu-is-a-label-on-sections-never-a-second-list.md)
  —
  **A second menu is a label on sections, never a second list** (`530/070` slice 1).
  `menus` names a venue's menus and which branches serve each; every section stays in
  `menu` and names its own, so nothing that walks `menu` changes. A dish on two menus
  is two rows, because Rock Yard's vermicelli is $29 with pork or chicken at the
  restaurant and $14 with chicken or tofu at the truck. A second menu states its own
  reading, `null` included. Nothing ships it yet. Replaces 0080 §3's candidate.
- [0181](0181-a-dish-takes-the-allergens-its-name-settles-and-no-guess-beyond.md)
  —
  **A dish takes the allergens its name settles, and no guess beyond** (`080/310`).
  Every dish was read once, by readers and not by patterns: 738 findings, each judged
  by someone who did not find it. One step from the name is tagged (tabouli is wheat),
  two is refused (the wheat in the soy in a marinade nobody named). A described dish is
  what it says. A definition becomes a rule; one venue's wording is tagged by hand.
  Where a menu contradicts its own diet claim, the warning goes on and the claim waits
  for the owner.
