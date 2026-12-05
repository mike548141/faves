# 0177 — Saved orders sync between a person's own devices

**Status:** accepted
**Date:** 2026-12-06
**Supersedes in part:**
[ADR 0154](0154-saved-orders-store-ids-not-names-and-stay-off-sync.md) — its
§3 only ("on this device only: outside `SCOPED_BASE_KEYS`, and not in the sync
snapshot") and, with it, the **Rejected** entry "put it in `SCOPED_BASE_KEYS` now"
as far as it said the store must not sync. Everything else in 0154 stands: a saved
line stores ids and snapshots the rest (§1), it is per person (§2), the backup
carries it as a named field (§4), recall adds to the tally (§5).
**Roadmap:** `220/020` (26b)

## Context

ADR 0154 kept saved orders off sync because 26a's brief was "never leaves the
device", and said *"26b is the item that decides"*. The owner decided on
2026-10-18: *"YES, SYNC IT"*. A usual follows its person to their own devices.

Two facts about the code today shape the build:

1. **Saved orders are already per person, not per device.** They read through
   `profileScopedStorage()` (key `faves.p.<profile>.savedorders.v1`), as
   favourites and notes do. So "per person" needs no reconciling with a
   device-level store: they ride inside that person's profile in the snapshot, and
   a second person on the same phone keeps a separate list. The sync unit is the
   group of devices that share a sync code (the code is "treat it like a
   password"): every profile in the group syncs, saved orders included, exactly as
   favourites do. "Reaches only that person's own devices" means a different code,
   or an unpaired device, never sees them.
2. **Saved orders are edited in place.** `save` under a name already used for the
   venue keeps the id and replaces the lines. A favourite is immutable; an order is
   not. That decides the merge.

## Decision

1. **A named per-person field, not `SCOPED_BASE_KEYS`.** The store is added to the
   sync snapshot as `profiles[].savedOrders`, collected on every
   `collectPersonalData` call (sync and backup both), cleaned by the store's own
   `sanitiseSavedOrders`. It stays *beside* `SCOPED_BASE_KEYS`, not in it: that
   list's generic walk would name the field `savedorders` and carry the raw string,
   skipping the sanitiser (this is also why recipes, which need cleaning, are a
   named case in that walk). `localOnly` now means the activity log only.
2. **Merge: three-way, by order id, per id like a rating** (`mergeSavedOrders` in
   `sync-merge.js`, on top of `mergeMap`). Against the last agreed snapshot (the
   base), each id is one value:
   - only one side changed it: that side's value wins (an add, an edit);
   - the other side deleted it and this side did not change it since the base: the
     delete wins;
   - **one side edited it and the other deleted it: the edit wins** (absence is a
     value, `tieBreak` of a value and nothing is the value). The person's newer
     work is never what a tie-break throws away;
   - both edited it: `tieBreak` picks one answer that is the same on both devices,
     and it is reported as a `saved-order` conflict (not blocking, like a rating's).
   Output order is a function of the inputs (base's order, then the rest by id),
   so the pair cannot swap one list's order back and forth forever. Every side is
   run through the sanitiser, so the 60-order cap (`MAX_SAVED`) cuts the same
   orders on both devices.
3. **Why not `mergeSet`, which favourites use.** `mergeSet` keeps `mine` whenever
   both sides hold the key. For an entry that is edited in place that is not a
   function of the pair: the edited device keeps its edit, the stale one keeps its
   stale copy, and each pull swaps them (the test written first failed against
   it; see the break-probes at the end).
4. **Same venue and name on two phones before they met: both are kept.** `save`
   treats a repeat name as the same order, but two different ids are two orders to
   the merge, and merging them would silently drop one device's lines. The person
   can delete the spare. Nothing they saved is lost to a tie-break.
5. **The store number goes 1 → 2, so an older build PAUSES rather than syncs
   around a store it cannot see.** `STORE_SCHEMA.savedOrders` is 2 and every
   snapshot this build writes carries it in `stores`; `storesAhead` makes a 26a
   build stop with "Update Faves" and write nothing (ADR 0146 §3). Without the
   bump an older build would carry the bytes through (`carryUnknown`) but never
   merge them: its own usuals would stay on its phone, the others' would never
   reach it, and nothing on screen would say why. No `UPGRADE_STEPS` entry and no
   `USER_SCHEMA` bump: no stored key is renamed or reshaped (`recipes: 2` is the
   precedent for a store number that moves on its own), and the test that ties
   steps to store numbers goes the other way only.
6. **A copy with no list is "no opinion", never "none".** A snapshot written by a
   build that has never heard of the store has no `savedOrders` on its profiles. The
   merge reads that side as the other side's list, `writeSnapshot` writes nothing
   for a profile whose snapshot carries no list, `baselessPeople` counts nothing
   against it, and `keepTheirsFor` leaves the person's orders alone. Reading the
   silence as "the person has none" is the exact loss ADR 0146 §3 closes for an
   unknown store, and 26a's builds are the ones that would cause it. (Every build
   since this one writes an array, empty or not, so an empty list *is* an opinion:
   the person deleted them all.)
7. **Every table that enumerates stores, walked** (the lesson of this repo: a
   whitelist sheds the field added after it). What each now does for saved orders:

   | Table | What it does |
   |---|---|
   | `SCOPED_BASE_KEYS` (`profiles.js`) | Unchanged. Saved orders are deliberately not in it (decision 1). Its comment now says the list is the *generic* route and saved orders travel by a named field beside it. |
   | `PURGED_BASE_KEYS` | Unchanged; already held the key. A person sync or the person list removes takes their usuals with them. |
   | `collectPersonalData` | Collects `savedOrders` on every call, sanitised. The key stays in `known`, so the catch-all `other` bag never also carries it. `localOnly` adds only the activity log now. |
   | Backup export / import (`parsePersonalData`, `applyPersonalData`) | Export carries it exactly as before (named field). Import is unchanged (merge: yours win by id then venue and name; replace restores). A file stamped `savedOrders: 2` is refused by an older build (`storesAhead`), which is the cost of decision 5 and is accepted. |
   | `STORE_SCHEMA` (`user-schema.js`) | `savedOrders: 2`, with the reason beside it. |
   | `mergePersonal` / `KNOWN_PROFILE_FIELDS` | The field is named, so it is merged by `mergeSavedOrders` and not carried as an unknown one. `changes` counts adds, removes and conflicts. |
   | `baselessPeople`, `keepTheirsFor` | A usual only this device holds is one of the "extras" the no-base question asks about; "keep what sync has" drops it. Both ignore a server copy with no list. The question's wording (`sync-ui.js`) names saved orders. |
   | `writeSnapshot` (`sync.js`) | Replaces the stored list with the merged one, sanitised, only when the snapshot carries a list; no key is written for an empty list on a device that holds none. A person the pull removes is purged as before. |
   | `sameSnapshot` | Compares saved orders, so a new usual makes a write owed (without it a usual would never be sent). A missing list equals an empty one. |
   | `recordingStorage().unchanged` | Includes each person's saved-orders key, so a usual saved while a cycle is in the air is seen at step 4 and merged in rather than overwritten by the pull. |
   | `sync-start.js` | `savedOrders` is a store the engine subscribes to (saving or deleting schedules a sync) and is reloaded after a pull. |
   | Delete everything (`eraseEverything`, `resolveWipe`, `live-stores.js`, ADR 0167) | Unchanged and still correct. `eraseEverything` deletes every `faves.` key but the four kept; the epoch voids both sides' snapshots, so a usual made on the other device since the last agreement goes too, and one made on the deleting device after the deletion survives and arrives. Tested for all three (the deletion reaching it; the unsynced one; the later one). Saved orders no longer need the marker alone to empty them, but nothing relies on that. |
   | `sync-log.js` `heartChange` | **Not extended.** It counts hearts only, so a cycle that moved only a saved order is not logged as having moved anything (and is skipped when nothing else did). The log is a diagnostic; left as is, recorded here. |
   | `worker/` | **Unchanged and not deployed.** The Worker stores an opaque sealed blob; it neither reads the snapshot nor checks store numbers. |
   | Activity log (ADR 0164) | Unchanged; still device-local and never in the snapshot (a test says `sync.js` must not name it). |
   | `tests/erase.test.js` classification, `tests/storage-writers.test.js` | Classification still `wiped`; the writers table's description no longer says "never synced". |

## Rejected

- **Put the store in `SCOPED_BASE_KEYS`.** It would sync, but by the generic walk:
  the field becomes `savedorders`, the value is the raw stored string, the
  sanitiser is skipped, and `tests/profiles.test.js` and `tests/erase.test.js`
  pin that list. The named field costs the same lines and keeps the cleaning.
- **`mergeSet` by id.** Wrong for an entry edited in place (decision 3).
- **Last-writer-wins by a clock.** The personal layer has no clock (ADR 0060); a
  stamp taken on the pushing device would be a guess dressed as precision.
- **Per-order tombstones.** The base already distinguishes a delete from an add,
  and ADR 0167 records the owner's ruling against per-entry tombstones (made for
  the activity log).
- **Merge two orders that share a venue and a name.** Drops one device's lines on
  a heuristic; two entries a person can delete is the safe error.
- **Carry the field through and not bump the store number.** An older build would
  appear to sync while ignoring the store (decision 5).
- **Bump `USER_SCHEMA` with an upgrade step.** Nothing stored changes shape; the
  step would exist to be empty.

## Consequences

- **An older build pauses on any snapshot this build writes**, whether or not
  anyone ever saved an order: the stamp is on every blob. ADR 0167 rejected the
  same trade for `profiles` ("pause every older build whether or not anyone ever
  deleted anything"); here the owner asked for the schema bump by name. A phone that
  has not updated shows "Update Faves to keep syncing", its data is untouched.
- **A backup written by this build is refused by an older one** ("came from a newer
  version"), for the same reason, so a file made now cannot be restored into a phone
  that has not updated. A file from an older build imports as before.
- **A pathological store could exceed the Worker's 256 KiB body cap**, which today
  covers the whole snapshot. A realistic usual is about 1 KB, so 60 of them are
  well under it; a hand-edited backup of 60 orders of 40 lines each could not be
  sent, and sync would say it could not save (the data stays on the device). The cap
  is not changed here.
- **Two orders with one name can exist** after two phones that never met each saved
  "My Subway" (decision 4); the cap cuts the 61st by id, the same one on both ends.
- Saved orders now count toward the 90-second pull window's "does this device hold
  something unsent" test (`holdsUnsent`), through `sameSnapshot`.
- The sync panel's intro ("favourites, ratings and food preferences") is not an
  exhaustive list (it never named notes or recipes) and is left alone.
- **Break-probes run** (each reverted and watched fail): drop saved orders from the
  collect; leave the store number at 1; let Delete everything spare the key; take
  `mine` when both sides hold an id; read a missing list as "none"; skip
  `writeSnapshot`'s write; make `sameSnapshot` ignore them; leave the key out of
  `recordingStorage`; unsubscribe the store from `sync-start`. All fail tests.
