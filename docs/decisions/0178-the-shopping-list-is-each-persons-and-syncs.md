# 0178 — The shopping list is each person's, and syncs between their devices

**Status:** accepted
**Date:** 2026-12-20
**Supersedes in part:**
[ADR 0124](0124-the-shopping-list-is-the-order-tallys-twin-not-a-second-list.md) —
its §2 ("Where it lives — device-level, like the tally") and the first of its
Consequences ("The list does not sync across devices"), and the rows of its tables
that followed from them (`PURGED_BASE_KEYS` "not added", `personal-data.js` "rides
the catch-all sweep", `sync.js` "not synced"). Everything else in 0124 stands: a
shopping line IS an order line, identity on the raw line and amount on the render
(§1), never combining across recipes (§3), the three ways out (§4), which ticks
survive an update (§5).
**Roadmap:** `250/120`
**Built like:** [ADR 0177](0177-saved-orders-sync-between-a-persons-own-devices.md)
(saved orders, 26b), on purpose: the owner's pick names it.

## Context

ADR 0124 put the shopping list on the device, beside the order tally, because
"a household shops once", and recorded as a consequence that the list therefore
does not sync: sync's unit is a person, and making the list sync means making it
per person, which reverses §2. "That is a decision for him and a roadmap item, not
a quiet widening here."

It was put to the owner on 2026-12-05, offered with 26b's build as the precedent,
and he picked **"Yes, sync it (Recommended)"**. The item's own text names the build:
an ADR superseding 0124's device-level scope, the list moved into each person's
profile and the sync snapshot behind a schema bump (an older build pauses),
`sync_check` assertions, and a cold review queued afterwards.

Three facts about the code shaped the build, and each is where it differs from 26b:

1. **The list lived on the device, not in a profile.** Saved orders were per person
   already, so 26b only had to carry them. This store has to MOVE first, on every
   device that holds one, and a move of stored data is exactly what the upgrade
   chain (ADR 0145/0146, roadmap 510/040) exists for. No step had ever shipped.
2. **A line is edited in place** — ticked in the trolley, or its text rewritten
   when the recipe is re-scaled (`putRecipe` keeps the identity). So it merges like
   a saved order or a rating, never like a heart.
3. **Order matters to the reader.** A shopper reads a recipe's lines in the
   recipe's order. 26b's merge puts new orders in id order, which for a list of
   ingredients would print "butter, eggs, flour" for a recipe that says flour first.

## Decision

1. **Per person, read through `profileScopedStorage()`**, like favourites and saved
   orders; the singleton follows the registry (`profiles.subscribe`) as saved orders
   and cook ticks do. Deleting a person takes their list (`PURGED_BASE_KEYS`).
   `shopping-record.js` (pure) holds the key, the sanitiser and a line's identity,
   so sync, the backup and the upgrade step need none of the store's singleton.

2. **The move is schema 1 → 2, the first real step of the chain.** `USER_SCHEMA`
   goes to 2 and `UPGRADE_STEPS[1]` moves the list to the person who was **active**
   on the device — who was using it, and the answer 510/120 gave a per-device
   cookbook becoming per person:
   - *storage:* `faves.shopping.v1` → `faves.p.<active>.shopping.v1`, the bytes as
     they were. "Active" is decided by profiles.js's own sanitiser
     (`sanitiseRegistry`), moved with the key rule into `profile-registry.js` — the
     registry's pure half — because the chain may import nothing that reads storage,
     and profiles.js builds its singleton as it loads. A stale `activeId` resolves to
     the person the app will show; no registry is the first profile. A person who
     already has a list under the new key (no schema-1 build writes one) keeps it,
     and the old key is left, not overwritten.
   - *snapshot:* a schema-1 **backup** carried the list in its `other` bag; it moves
     into the active profile entry as `shopping`. A schema-1 **sync copy or base**
     never held a list, and is given NO `shopping` field — an empty one would read
     as "this person cleared their list" (decision 5).
   - The sync base is untouched by the storage half (`tests/old-hearts-320.test.js`
     asks 510/320's question of the real step).

3. **A named per-person field, beside `SCOPED_BASE_KEYS`**, as ADR 0177 §1 argues:
   the generic walk would carry the raw string and skip the sanitiser.

4. **Merge: three-way by line identity** (`mergeShopping`, on `mergeMap`). A line's
   identity is its recipe plus its raw ingredient key. An add, a tick, a new amount
   and a removal made on one phone arrive on the other; a change beats a removal
   (the shopper's newer action is never what a tie-break discards); two different
   edits of one line settle on `tieBreak` on both phones and are reported as a
   `shopping-line` conflict, not blocking.
   **Order:** what base held, in base's order; then new lines grouped by recipe,
   each group placed by where it first appears on whichever side holds it, each line
   by its position there (the smaller of the two when both do), ties by recipe then
   key. Every term is symmetric in the two devices, so both compute one list and the
   pair cannot swap orders back and forth (the convergence argument `mergeSet`
   makes for hearts). A recipe added on one phone arrives in the recipe's order.

5. **A copy with no list is "no opinion", never "none"** — ADR 0177 §6, for the same
   reason: every copy written before this build lacks the field.

6. **The pause: `STORE_SCHEMA.profiles` goes 1 → 2; `shopping` is numbered 2.** A
   build only pauses on a store number it KNOWS is newer (`storesAhead`); no build
   before this one knew the shopping list as a store, so numbering `shopping` alone
   would pause nothing — those builds would carry the field unread and sync around
   the list, which is the failure 0177 §5 names. Every build knows `profiles`, and
   each person's copy now carries a store those builds cannot read, so that is the
   number that makes them stop with "Update Faves". `shopping: 2` is recorded so a
   later reshape of the list can pause the builds from this one on. The step declares
   both (`reshapes: { profiles: 2, shopping: 2 }`).

7. **Every table that enumerates stores, walked** (the whitelist-sheds-a-field
   lesson). What each now does for the list:

   | Table | What it does |
   |---|---|
   | `SCOPED_BASE_KEYS` (`profiles.js`) | Unchanged; the list is not in it (decision 3). |
   | `PURGED_BASE_KEYS` | **Added.** Deleting a person takes their list; the other people's stay. Until now ADR 0124 asserted the opposite. |
   | `collectPersonalData` | Collects `shopping` per person, sanitised, on every call; the scoped key is `known`, so the `other` bag never carries it too. |
   | `parsePersonalData` | Cleans `shopping` on each profile; refuses a raw scoped shopping key in a file's `other` bag (it would bypass the cleaning and overwrite the field), as it refuses a cookbook's. A schema-1 file is upgraded first (decision 2). |
   | `applyPersonalData` | New person: written. Merge: the lines this person lacks are added after their own, theirs win on a shared line (a ticked or re-scaled line is the one being shopped from). Replace: restored; the fallback purge names the scoped and the old device key. The import preview and report count shopping-list items. |
   | `eraseEverything` | Unchanged where storage enumerates (every `faves.` key goes); the fallback list names the scoped and old keys. The epoch (ADR 0167) voids both sides, as for every synced store. |
   | `mergePersonal`, `KNOWN_PROFILE_FIELDS` | Named and merged (decision 4); changes counted as `shoppingAdded/Removed/Changed`. |
   | `baselessPeople`, `keepTheirsFor` | A line only this device holds, or holds differently, is one of the extras the no-base question counts and names; "keep what sync has" replaces the list only when the server's copy has one. |
   | `writeSnapshot` | Replaces the stored list with the merged one when the copy carries a list; no key is written for an empty list on a device that holds none. |
   | `sameSnapshot` | Compares the list, order included (the merge fixes the order), so a new line or a tick makes a write owed. |
   | `recordingStorage().unchanged` | Includes each person's shopping key, so a line added mid-cycle is merged in, not overwritten. |
   | `sync-start.js` | `shopping` is a store the engine subscribes to, and is reloaded after a pull. |
   | `sync-ui.js` | The no-base question names shopping-list items. |
   | `shopping-ui.js` | The cross-tab listener watches the active person's scoped key. |
   | `recipe-move.js`, `tools/move_recipes.mjs` | A moved recipe's lines are followed on each person's list (`faves.p.<id>.shopping.v1`, and the profile's `shopping` field in a backup), and on the old device key for a schema-1 backup; counted per person. |
   | `sw.js` `SHELL` | `profile-registry.js` and `shopping-record.js` added; `SHELL_VERSION` bumped. |
   | `worker/` | Unchanged: it stores an opaque sealed blob. |

## Rejected

- **Keep the list on the device and sync it as a device-level store.** Sync has no
  device-level unit; every store it carries belongs to a person in the snapshot.
  This would need a second, household-shaped sync path for one store.
- **Move the list lazily in `shopping.js`** (copy it forward the first time the
  scoped key is empty, as `profiles.migrate` did before the chain existed). A
  second migration mechanism beside the chain the house built for exactly this, and
  without the chain's protections: no snapshot to go back to, and a stale tab of the
  old build could still write the device key after the move (the chain's stamp makes
  store.js refuse that tab's writes).
- **Give the list to the first profile, or to every profile.** The first is
  arbitrary on a shared phone; every profile duplicates it so that each person later
  deletes the others' copies. The active person is who was using it.
- **Number only `shopping`.** Pauses no build that matters (decision 6).
- **Bump `order` instead of `profiles`.** Every build knows it too, but the order
  tally did not change; the number would say something false about a store.
- **Sort new lines by key, as `mergeSavedOrders` does.** Converges, but scrambles a
  recipe arriving from the other phone (decision 4's test fails against it).
- **Combine a person's lines across recipes while merging.** ADR 0124 §3 refuses
  this on one device; a merge has no better grounds.

## Consequences

- **Every older build pauses on any copy this build writes**, whether or not anyone
  ever used the shopping list — the stamp is on every blob, as ADR 0177 accepted for
  `savedOrders`. A phone that has not updated shows "Update Faves to keep syncing";
  its data is untouched. **A backup written by this build is refused by an older
  one** (`v: 2`).
- **On a phone several people share, the list becomes the active person's.** The
  others see an empty list until they add to it. That is the owner's ruling applied
  (per person), and it reverses 0124 §2's household reasoning; it is named in the
  changelog so nobody is surprised.
- **The first real upgrade runs on every device** on its first load of this build.
  It holds a full copy of every `faves.` key in `faves.upgrade.snapshot.v1` until
  the load after a page has finished rendering on the upgraded data (510/040's
  design); a device too full to hold the copy does not upgrade and tries again next
  load. `boot_check` met this: it removes the stamp between screens, so every later
  screen now upgrades for real, and its assertion accepts a snapshot this page's
  render marked done.
- **A line conflict is resolved by `tieBreak`**: a tick on one phone against a new
  amount on the other keeps one of them, the same one on both, reported.
- `summarisePersonalData` (the export confirmation) still does not count the list;
  the import preview and report now do.
- **Tests:** `tests/shopping-sync.test.js` (29 cases: merge, schema, the move, two
  real devices on the real Worker, Delete everything, deleting a person); three of
  `tests/shopping.test.js`'s table tests rewritten, since they asserted 0124's
  device-level answers; schema-2 fixture pair added; the v1 backup fixture gained a
  list in its `other` bag. **Fourteen break-probes**, each reverted and watched
  fail: collect drops the list; `profiles` left at 1; `mine` wins when both hold a
  line; no list read as none; `writeSnapshot` skips it; `sameSnapshot` ignores it;
  `recordingStorage` misses the key; `sync-start` does not subscribe; new lines
  sorted by key; the step trusts the raw `activeId`; deleting a person spares the
  list; the snapshot half invents empty lists; the store not per person; a merge
  import overwrites. `sync_check` 52 → 57 (section 5c3); with `writeSnapshot`'s
  write removed, four of the five fail.
