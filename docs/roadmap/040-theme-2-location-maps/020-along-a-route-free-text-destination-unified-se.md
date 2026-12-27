- [ ] **"Along a route" → free-text destination + unified search bar**
  `[L][constraint][owner-ratified 2026-07-23]` — owner: the suburb/place
  **dropdown** (ADR 0014) is too limiting; wants to **type any address/area**,
  and to **fold it into the restaurants-page search bar** (type a dish/restaurant
  → results; type a place → "on the way to there"). Free text → coordinates needs
  a **geocoder = an external request**, which relaxes the offline/zero-dependency
  invariant (ADR 0001) — the exact wall ADR 0014 cited. **Owner has ratified
  crossing it** for destination entry (online-only; rest of site stays offline).
  Chosen: **Nominatim/OSM** (no key, attribution + usage-policy compliance),
  behind graceful offline degradation. **Owner GO 2026-07-24 — build it as a
  dedicated next session** (evidenced: see the 2026-12-27 block below)
  (not folded into a queue run; it's a new external
  **trust surface**). That session's build order: (1) write the ADR — relax the
  offline/zero-dep invariant *for destination entry only* + confirm Nominatim/OSM
  as provider (attribution + usage-policy); (2) add the **CSP `connect-src`**
  allowance (and confirm the SW/offline degradation path); (3) the geocode module
  (debounced, cached, graceful-offline); (4) search-bar intent detection (dish/
  venue vs place); (5) ~~re-wire `route.js` off the ADR-0014 dropdown~~
  🛑 **[`route.js` was deleted — see §C below]**. The ADR is
  written and confirmed *before* any network code lands — trust surface = the
  informed-confirmation floor still applies to wiring the actual request.

---

## What he has said, read from the transcripts

**Re-checked 2026-12-27 (work run `6440e5aa`):** the 2026-09-09 note that stood here
said his go-ahead had no record, that he had dropped the feature, and that it
was open whether he still wanted it. **All three were wrong**, so they are
replaced by the record:

- 2026-07-23 05:29 UTC, session `b75cbbac`, a pick from options: *"Online
  geocoder (any address)"*. At 05:42, on when: *"Fresh next session"*.
- 2026-07-23 13:51 UTC, session `96a19d1d`, a pick. Asked when to build it, and
  told it is a new outside dependency needing its own ADR and a security look:
  *"Build it as a dedicated next session"*. That was already 2026-07-24 in New
  Zealand, which is the date this item carries.
- 2026-08-16 12:22 UTC, session `74bb107e`, **his words**: *"The along the route
  feature was supposed to be the user can type in any address and Faves shows
  all the places to eat that are close to the route that runs from their
  current location to the entered address. That is not buit yet"*, and *"Lets
  remove the along a route feature all together from faves and leave it until
  we build the proper along a route I described i.e. to a specific address"*.

So he removed the suburb version
([ADR 0014](../../decisions/0014-pick-along-a-route.md), superseded by
[ADR 0068](../../decisions/0068-the-home-list-ranks-on-one-blend.md)) because it
answered wrongly, and is waiting for the real one. **The feature is wanted.**

### §C — step 5 names a deleted file

`site/js/route.js` **does not exist**. It was deleted by commit
[`1ba396d`](https://github.com/mike548141/faves/commit/1ba396d), *"home: remove
the Along a route sort whole"*, on **2026-08-17**. A session following this build
order literally would reach step 5 and find nothing to re-wire.

### What has changed since he agreed

- **A second outside service.** He agreed to an address lookup. Showing places
  *close to the route* also needs the road route, from a routing service. A
  straight line between two exact addresses repeats the fault he rejected.
- **A promise the app makes.** It says *"Your location never leaves your
  device"*. A routing service has to be sent the start and the destination.
- **The provider's rules**, read 2026-12-27: Nominatim allows at most one
  request a second across all of an app's users, no search-as-you-type, and no
  personal data.
- **Step 2 has nothing to loosen.** The site sets no content security policy.

🎯 **One question, for when he wants it built.** To show places along your
drive, Faves must send your start and destination to an outside mapping
service. The app promises your location never leaves your phone. Is that trade
all right if it asks first, each time you use this feature?
- **Yes, with the ask**, and the promise reworded to stay true. A large build
  that rests on outside services staying available.
- **Hand the trip to the maps app.** Nothing more leaves Faves, but it cannot
  list Faves places along the way.
- **Stay parked** (recommended until he raises it).

🛑 A new outside service is on this repo's always-confirm floor, so this is
confirmed with him before any network code, whatever was agreed in July.

The other half of the scope, one box that takes a dish, a venue or a place, is
only the present search until the address lookup exists, so it is not a
separate question.
