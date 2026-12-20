// The one line each screen calls to make sync actually run (ROADMAP Theme 9 v2).
//
// WHY THIS IS ITS OWN FILE, AND NOT TWO LINES IN `sync.js`. `sync.js` is pure
// and injectable — it takes its storage, its `fetch` and its clock as arguments
// so the whole engine unit-tests without a browser. The moment it imports the
// live `favourites`/`ratings`/`settings` singletons it stops being that, because
// importing them constructs them against real `localStorage` at module load.
// So the *engine* stays injectable and this thin file does the one thing that
// cannot be: bolt it to the app's real, already-constructed stores.
//
// It also exists as a named, importable thing because the failure it fixes was
// exactly an absence. Every part of the sync family — the code, the crypto, the
// merge, the deployed Worker — was built, tested and green while **nothing
// imported any of it**, so sync did not work and every check still passed. A
// file called `sync-start.js`, imported by all three screens, is much harder to
// forget than a call buried in an init function.

import { favourites } from "./favourites.js";
import { ratings } from "./ratings.js";
import { notes } from "./notes.js";
import { settings } from "./settings.js";
import { profiles, reloadProfileStores } from "./profiles.js";
import { sync } from "./sync.js";
import { recipes } from "./recipes.js";
import { savedOrders } from "./saved-orders.js";
import { shopping } from "./shopping.js";
import { reloadAllLiveStores } from "./live-stores.js";

/**
 * Start continual sync on this screen. Safe to call on every page and more than
 * once — `sync.start()` is idempotent.
 *
 * Deliberately does nothing at all when the user has not turned sync on, which
 * is the default: no fetch, no listeners of consequence, no cost. Sync is an
 * addition to a local-first app and must be invisible until it is asked for.
 */
export function startSync() {
  try {
    return sync.start({
      // `recipes` (roadmap 510/050; per person since 510/120): nothing edits
      // it on a screen yet, but an import does, and that change must sync too.
      // `savedOrders` (Theme 26b, ADR 0177): saving or deleting a usual is a
      // change to sync, like a heart. `shopping` (roadmap 250/120, ADR 0178):
      // adding a recipe, ticking a line or clearing the list is one too.
      stores: [favourites, ratings, notes, settings, recipes, savedOrders, shopping],
      // The half that only exists in a browser: a pull rewrites localStorage,
      // and these singletons hold their state in memory. Without this the
      // synced data is correct on disk and every open screen keeps rendering
      // what it read at load — a heart (or a note) arrives and nothing moves
      // until reload. Order is load-bearing inside reloadProfileStores
      // (settings last, so the allergen repaint runs after the data it reads
      // is in place).
      // The REGISTRY first: a pull can add a profile, or remove the one this
      // device is showing (writeSnapshot then moves activeId in storage). The
      // profiles singleton holds the registry in memory and only re-read it
      // on a cross-tab `storage` event — which never fires in the tab that
      // wrote — so until 2026-08-17 a profile synced in did not appear in
      // People, the next rename/switch here committed the stale registry back
      // over it (deleting it for everyone), and a remotely-deleted ACTIVE
      // profile left the scoped stores reading a purged key: the old name
      // still on screen, no allergens flagged. Cold review, 2026-08-17.
      onApplied: (_snapshot, info) => {
        // A deletion from another device (ADR 0167) emptied the stores that
        // never sync as well, so every live store is re-pointed, not four.
        if (info?.wiped) return reloadAllLiveStores();
        profiles.reload();
        recipes.reload(); // a pull can bring a recipe in (and the registry just moved)
        savedOrders.reload(); // …and a saved order (it follows the registry too, but say so)
        shopping.reload(); // …and a shopping line (250/120; it follows the registry too)
        reloadProfileStores({ favourites, ratings, notes, settings });
      },
    });
  } catch {
    // A fault in an optional backend feature must never take a screen down
    // with it — the menu, the hearts and the order tally all work offline and
    // must keep working if sync cannot start for any reason at all.
    return () => {};
  }
}
