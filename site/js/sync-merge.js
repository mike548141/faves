// Merging one person's personal layer across their own devices (ROADMAP
// Theme 9 v2, ADR 0017). Pure and DOM-free — storage never appears in here;
// it works on three `collectPersonalData()` snapshots and hands back a fourth.
//
// WHY THIS IS NOT `applyPersonalData`. That function is the *import* path, and
// import is deliberately additive: `favourites.merge()` never removes, ratings
// are yours-win, and an unknown store is never clobbered. Those are the right
// rules for reading a backup file into a device, and the wrong rules for two
// devices that are meant to end up the same. Applied continually they give you:
//   • un-hearting is impossible — device A drops a heart, device B still has it,
//     the next pull puts it back on A, forever;
//   • ratings never converge — A says 3, B says 5, each keeps its own because
//     "yours win" fires on both ends.
// Import runs once and a human is watching. Sync runs unattended and both ends
// run the same code, so the merge has to be a *function of the pair*, not of
// which device happens to be asking.
//
// WHY THREE WAY. The personal layer carries no clock: not favourites (an array
// of entry objects), not ratings (a bare `{key: 1..5}` map), not notes (a bare
// `{key: text}` map — the same shape, added ADR 0131), not settings, not
// the profile registry. So there is nothing to do last-write-wins with, and
// ADR 0017's "union hearts, last-write-wins settings" cannot be implemented as
// written. The way out costs no schema change: keep the snapshot as it stood at
// the last successful sync (`base`) and diff both sides against it. A heart
// missing from one side is then *deletion* if base had it and *never-added* if
// base did not — the distinction the additive path cannot make.
//
// THE PROPERTY THAT MATTERS IS SYMMETRY. Both devices merge the same pair with
// the same base, so every tie-break here must give the same answer whichever
// way round the arguments arrive. "Prefer theirs" would be the natural reading
// of a pull and is exactly wrong: each device would take the other's value and
// the pair would swap forever without settling. `mergePersonal(a, b)` and
// `mergePersonal(b, a)` return the same merged state, and the test suite asserts
// it on every branch rather than trusting the reading.
//
// SAVED ORDERS SYNC (Theme 26b, ADR 0177), per person, by order id — see
// `mergeSavedOrders` below. THE SHOPPING LIST SYNCS (roadmap 250/120, ADR 0178)
// the same way, per person, by line — see `mergeShopping`.
//
// WHAT IS DELIBERATELY NOT SYNCED. The order tally (`faves.order.v1`) is one
// live order for the table (ADR 0012), not a preference. `planImport` already
// refuses to bulk up an order someone is midway through; syncing it continually
// would do that on every pull. It is passed through from `mine` untouched.

import { favKey } from "./favourites.js";
import { sanitiseDiet, sanitiseFoodPrefs } from "./settings.js";
import { sanitiseSavedOrders } from "./saved-orders.js";
import { sanitiseShopping, shoppingLineKey } from "./shopping-record.js";

/** The safety-critical field. Its conflicts are reported and never resolved
 *  quietly — the same rule ADR 0030 holds for an imported file's diet. */
export const DIET_FIELD = "diet";

/** Halal / Kosher / Meatarian (ADR 0140). Not `diet`, so not put to the user —
 *  but Halal and Kosher each switch warnings ON, so a two-sided change resolves
 *  to the UNION rather than to one side: a tie-break would switch a warning off
 *  on one device to agree with the other, and under-warning is the direction
 *  this file never takes. Union cannot invent a claim — every key here only
 *  adds warnings or does nothing (dietary.js). */
export const FOOD_PREFS_FIELD = "foodPrefs";

/** Conflict kinds a caller has to be able to tell apart. `diet` must be put to
 *  the user; the others are already resolved and are reported so the UI can say
 *  what it did rather than change something behind the reader's back. */
export const CONFLICT_DIET = "diet";
export const CONFLICT_RATING = "rating";
export const CONFLICT_NOTE = "note";
export const CONFLICT_SETTING = "setting";
export const CONFLICT_SAVED_ORDER = "saved-order";
export const CONFLICT_SHOPPING = "shopping-line";
export const CONFLICT_PROFILE_IDENTITY = "profile-identity";

const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const list = (v) => (Array.isArray(v) ? v : []);
const map = (v) => (isObj(v) ? v : {});

/**
 * Symmetric tie-break for two values neither side inherited from base — i.e.
 * both devices genuinely changed the same thing since they last agreed.
 *
 * There is no honest way to know which edit came last: no clock exists, and a
 * wall-clock stamp taken on the pushing device would be a guess dressed as
 * precision the moment the two devices disagree about the time. So the rule is
 * chosen for the one property that actually matters — it must settle. Higher
 * number, then lexicographically-first string, both of which are functions of
 * the values alone and so give the same answer on both devices.
 *
 * Every use of this is surfaced as a conflict. A rule that silently picks is
 * only acceptable because the picking is reported.
 */
export function tieBreak(a, b) {
  if (a === b) return a;
  if (a === undefined) return b;
  if (b === undefined) return a;
  if (typeof a === "number" && typeof b === "number") return Math.max(a, b);
  const sa = JSON.stringify(a) ?? "";
  const sb = JSON.stringify(b) ?? "";
  return sa <= sb ? a : b;
}

/** Deep-equal enough for this layer: every value here is JSON that came out of
 *  `JSON.parse`, so structural comparison on the serialisation is exact. Key
 *  order is stable because both sides were produced by the same sanitisers. */
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * Three-way merge of a set, keyed by `keyOf`.
 *
 * The whole point of `base` is here: an entry present on one side only is an
 * *addition* when base never had it and a *deletion* when base did. Without
 * base the two are indistinguishable, which is why the additive import path
 * cannot propagate an un-heart.
 *
 * Entry objects are denormalised (venueName, name), so when both sides hold the
 * same key the object is taken from `mine` — arbitrary, but the fields differ
 * only in labels cached at heart-time.
 *
 * `added` and `removed` describe what THIS MERGE does to this device's list, so
 * a caller can report it — not what changed since base. An entry both devices
 * had already dropped appears in neither: it is correctly absent from the
 * output, and saying "1 favourite removed" about something the reader deleted
 * on both phones last week would be a report of an event that did not happen.
 *
 * ORDER IS PART OF THE CONVERGENCE, not presentation. Hearts are stored as an
 * array in insertion order, and two devices that agree on the *set* but not the
 * order serialise to different JSON — so each pull would see a changed blob and
 * push a new one, forever, against the one resource ADR 0017 names as scarce
 * (KV writes, 1k/day free). So the output order is a function of the inputs and
 * not of which side is asking: base's order first, for the entries base knew,
 * then everything new sorted by key. The result is that a merge reshuffles a
 * list at most once, rather than the pair ping-ponging on it indefinitely.
 */
export function mergeSet(base, mine, theirs, keyOf = favKey) {
  const index = (items) => {
    const m = new Map();
    for (const e of list(items)) {
      try {
        m.set(keyOf(e), e);
      } catch {
        /* an entry too malformed to key cannot be merged or deleted — drop it */
      }
    }
    return m;
  };
  const b = index(base);
  const m = index(mine);
  const t = index(theirs);

  const kept = new Map();
  const added = [];
  const removed = [];
  for (const key of new Set([...m.keys(), ...t.keys()])) {
    const inM = m.has(key);
    const inT = t.has(key);
    const inB = b.has(key);
    if (inM && inT) {
      kept.set(key, m.get(key));
    } else if (inM && !inB) {
      kept.set(key, m.get(key)); // I added it since we last agreed
      added.push(key);
    } else if (inT && !inB) {
      kept.set(key, t.get(key)); // they added it
      added.push(key);
    } else {
      removed.push(key); // in base, gone from one side — a real deletion
    }
  }

  const out = [];
  const placed = new Set();
  for (const key of b.keys()) {
    if (!kept.has(key)) continue;
    out.push(kept.get(key));
    placed.add(key);
  }
  // Everything base never held, in key order — the half that has to be sorted
  // rather than insertion-ordered, because the two devices inserted separately.
  for (const key of [...kept.keys()].filter((k) => !placed.has(k)).sort()) {
    out.push(kept.get(key));
  }
  return { items: out, added: added.sort(), removed: removed.sort() };
}

/**
 * Three-way merge of a flat `{key: value}` map (ratings, and — since ADR
 * 0131 — personal notes on a recipe).
 *
 * Absence is treated as a value, so a cleared rating (or note) flows through
 * the same three rules as a changed one and deletion needs no separate
 * branch. `kind` labels a genuine two-sided conflict for the caller — a
 * rating conflict and a note conflict are reported distinctly even though the
 * merge itself is identical, because "your 3 vs their 5" and "your note vs
 * their note" want different words in a UI that ever shows them. A note's
 * conflict is resolved the SAME deterministic way a rating's is — there is no
 * clock in this layer to do real last-write-wins with (see the header above);
 * a genuine two-sided edit of one recipe's note between two devices is rare
 * enough that settling on a reproducible pick, rather than losing one edit
 * silently, is the right trade.
 */
export function mergeMap(base, mine, theirs, kind = CONFLICT_RATING) {
  const b = map(base);
  const m = map(mine);
  const t = map(theirs);
  const out = {};
  const conflicts = [];

  for (const key of new Set([...Object.keys(m), ...Object.keys(t)])) {
    const bv = b[key];
    const mv = m[key];
    const tv = t[key];
    let value;
    if (same(mv, tv)) value = mv;
    else if (same(mv, bv)) value = tv; // only they moved
    else if (same(tv, bv)) value = mv; // only I moved
    else {
      value = tieBreak(mv, tv);
      conflicts.push({ kind, key, mine: mv, theirs: tv, resolved: value });
    }
    if (value !== undefined) out[key] = value;
  }
  return { map: out, conflicts };
}

/**
 * Three-way merge of one person's saved orders (Theme 26b, ADR 0177), keyed by
 * the order's own `id`.
 *
 * `mergeSet` is the wrong tool here and `mergeMap` is the right one, for one
 * reason: a favourite is immutable (an entry either exists or does not) but a
 * saved order is EDITED in place — saving "my Subway" again under the same name
 * keeps the id and replaces the lines (saved-orders.js `save`). `mergeSet` takes
 * the entry from `mine` whenever both sides hold the key, which for an editable
 * entry is not a function of the pair: the edited device keeps its edit, the
 * stale device keeps its stale copy, each pull swaps them and the two never
 * settle. `mergeMap` runs each id through the three rules (only they moved /
 * only I moved / both moved, settled by `tieBreak`), and treats absence as a
 * value, so a delete is a delete (the other side unchanged since base) and an
 * edit beats a delete (the other side changed it, so it is kept, never lost).
 *
 * Every side is passed through the same sanitiser the store reads with, so a
 * hand-edited or newer-shaped server copy cannot put an unreadable order on a
 * screen, and the 60-order cap (MAX_SAVED) cuts the same orders on both devices:
 * the output order is a function of the inputs — base's order for what base held,
 * then the rest by id — never of which side is asking (the convergence argument
 * `mergeSet` makes for hearts).
 *
 * Two orders with the same venue and name but different ids (one made on each
 * phone before they met) are BOTH kept. `save` treats a repeat name as the same
 * order, but merging them would silently drop one device's lines; the person can
 * delete the spare, and nothing they saved is lost to a tie-break.
 */
export function mergeSavedOrders(base, mine, theirs) {
  const index = (items) => new Map(sanitiseSavedOrders(items).map((o) => [o.id, o]));
  const b = index(base);
  const m = index(mine);
  const t = index(theirs);
  const asMap = (x) => Object.fromEntries(x);
  const r = mergeMap(asMap(b), asMap(m), asMap(t), CONFLICT_SAVED_ORDER);
  const out = [];
  const placed = new Set();
  for (const id of b.keys()) {
    if (id in r.map) {
      out.push(r.map[id]);
      placed.add(id);
    }
  }
  for (const id of Object.keys(r.map).filter((k) => !placed.has(k)).sort()) out.push(r.map[id]);
  const had = new Set(m.keys());
  const added = out.filter((o) => !had.has(o.id)).length;
  const removed = [...had].filter((id) => !(id in r.map)).length;
  return { items: sanitiseSavedOrders(out), conflicts: r.conflicts, added, removed };
}

/**
 * Three-way merge of one person's shopping list (roadmap 250/120, ADR 0178),
 * keyed by a line's identity — its recipe plus the raw ingredient key
 * (shopping-record.js `shoppingLineKey`).
 *
 * `mergeMap`, for the reason `mergeSavedOrders` gives: a line is EDITED in place
 * — ticked in the trolley, or its amount updated when the recipe is re-scaled
 * (shopping.js `putRecipe` keeps the identity and rewrites the text) — so each
 * key is one value run through the three rules. An add, a tick, an amount and a
 * removal made on one phone arrive on the other; a line ticked on one and taken
 * off on the other stays (the change beats the delete, so nothing the shopper
 * did is what a tie-break throws away); two different edits of one line settle
 * on `tieBreak`'s answer on both phones and are reported, not blocking.
 *
 * ORDER, which matters more here than for any other synced store: a shopper
 * reads a recipe's lines in the recipe's order, and a merge that sorted new
 * lines by key would print "butter, eggs, flour" for a recipe that says
 * "flour, butter, eggs". So the output is: the lines base held, in base's
 * order; then the new ones, grouped by recipe, each group placed by where it
 * first appears on whichever side holds it and each line by its position
 * there (the smaller of the two when both do). Every term is symmetric in
 * `mine` and `theirs`, so both phones compute one list and the pair cannot
 * swap orders back and forth (the convergence `mergeSet` argues for hearts).
 */
export function mergeShopping(base, mine, theirs) {
  const index = (items) => new Map(sanitiseShopping(items).map((l) => [shoppingLineKey(l), l]));
  const b = index(base);
  const m = index(mine);
  const t = index(theirs);
  const asMap = (x) => Object.fromEntries(x);
  const r = mergeMap(asMap(b), asMap(m), asMap(t), CONFLICT_SHOPPING);
  const out = [];
  const placed = new Set();
  for (const key of b.keys()) {
    if (Object.hasOwn(r.map, key)) {
      out.push(r.map[key]);
      placed.add(key);
    }
  }
  // Where a key or a recipe first appears on a side, or Infinity.
  const position = (side) => {
    const line = new Map();
    const group = new Map();
    [...side.entries()].forEach(([key, l], i) => {
      line.set(key, i);
      if (!group.has(l.venueId)) group.set(l.venueId, i);
    });
    return { line: (k) => line.get(k) ?? Infinity, group: (g) => group.get(g) ?? Infinity };
  };
  const pm = position(m);
  const pt = position(t);
  const fresh = Object.keys(r.map).filter((k) => !placed.has(k));
  const rank = (k) => {
    const g = r.map[k].venueId;
    return [Math.min(pm.group(g), pt.group(g)), g, Math.min(pm.line(k), pt.line(k)), k];
  };
  const cmp = (a, b2) => {
    const x = rank(a);
    const y = rank(b2);
    for (let i = 0; i < x.length; i += 1) {
      if (x[i] < y[i]) return -1;
      if (x[i] > y[i]) return 1;
    }
    return 0;
  };
  for (const k of fresh.sort(cmp)) out.push(r.map[k]);
  const had = new Set(m.keys());
  const added = out.filter((l) => !had.has(shoppingLineKey(l))).length;
  const removed = [...had].filter((k) => !Object.hasOwn(r.map, k)).length;
  return { items: sanitiseShopping(out), conflicts: r.conflicts, added, removed };
}

/**
 * Three-way merge of one profile's settings object.
 *
 * The field list is the union of the keys actually present rather than a
 * hardcoded whitelist. A whitelist in this position has already rotted once —
 * `applyPersonalData`'s settings patch named four fields and silently dropped
 * `units` (ADR 0029) and `currency` (ADR 0045) when they landed later. A field
 * added to `settings.js` tomorrow syncs without anyone remembering this file.
 *
 * `diet` is the exception in two directions: it is safety data, so a genuine
 * two-sided change is never resolved quietly (ADR 0030's rule for an imported
 * file, which applies with more force to an unattended pull); and while the
 * question is pending the provisional value is the **union** of both sides, so
 * no device is left without an allergen warning it had a moment ago. Over-
 * warning is an inconvenience; under-warning is the one failure in this app
 * that can hurt someone.
 */
export function mergeSettings(base, mine, theirs) {
  const b = map(base);
  const m = map(mine);
  const t = map(theirs);
  const out = {};
  const conflicts = [];

  for (const field of new Set([...Object.keys(m), ...Object.keys(t)])) {
    const bv = b[field];
    const mv = m[field];
    const tv = t[field];

    if (same(mv, tv)) {
      if (mv !== undefined) out[field] = mv;
      continue;
    }
    if (same(mv, bv)) {
      if (tv !== undefined) out[field] = tv;
      continue;
    }
    if (same(tv, bv)) {
      if (mv !== undefined) out[field] = mv;
      continue;
    }

    if (field === DIET_FIELD) {
      const mineDiet = sanitiseDiet(mv);
      const theirsDiet = sanitiseDiet(tv);
      out[field] = {
        dietary: [...new Set([...mineDiet.dietary, ...theirsDiet.dietary])].sort(),
        avoid: [...new Set([...mineDiet.avoid, ...theirsDiet.avoid])].sort(),
      };
      conflicts.push({
        kind: CONFLICT_DIET,
        field,
        mine: mineDiet,
        theirs: theirsDiet,
        // Provisional, not decided: the caller must ask. Named so a UI cannot
        // mistake the union for an answer the user gave.
        provisional: out[field],
      });
      continue;
    }

    if (field === FOOD_PREFS_FIELD) {
      out[field] = sanitiseFoodPrefs([...list(mv), ...list(tv)]);
      conflicts.push({ kind: CONFLICT_SETTING, field, mine: mv, theirs: tv, resolved: out[field] });
      continue;
    }

    const value = tieBreak(mv, tv);
    if (value !== undefined) out[field] = value;
    conflicts.push({ kind: CONFLICT_SETTING, field, mine: mv, theirs: tv, resolved: value });
  }
  return { settings: out, conflicts };
}

/**
 * The fields of a profile, and of a snapshot, that THIS build reads. Anything
 * else in one was put there by a newer build, and is carried through by
 * `carryUnknown` rather than dropped (ADR 0146 §3, roadmap 510/010).
 *
 * `other` and `excluded` are listed as known on purpose: `other` is this
 * device's LOCAL bag of storage keys it cannot name (personal-data.js), which
 * ADR 0127(b) keeps out of sync, and `excluded` is the backup file's
 * explanation table. Neither is a store a newer device put on the server.
 */
// `recipes` on a profile (roadmap 510/120) is that person's cookbook. Like the
// top-level field below it never travels in the core copy — sync.js merges it
// in buckets — so it is named here, and `mergeOne` leaves it out.
//
// `savedOrders` (Theme 26b, ADR 0177) is a store a build can now NAME: it is
// merged below, so it is listed here and `carryUnknown` leaves it alone. A build
// from before 26b does not list it and so carries it through untouched — which is
// the other half of why it pauses on the new store number rather than relying on
// that carry (user-schema.js).
export const KNOWN_PROFILE_FIELDS = Object.freeze([
  "id",
  "name",
  "active",
  "favourites",
  "ratings",
  "notes",
  "settings",
  "recipes",
  "savedOrders",
  // The shopping list (roadmap 250/120, ADR 0178): named and merged, like
  // saved orders. A build from before it carries the field through unread —
  // which is why such a build pauses on `profiles: 2` (user-schema.js).
  "shopping",
]);
export const KNOWN_SNAPSHOT_FIELDS = Object.freeze([
  "format",
  "v",
  "stores",
  "exportedAt",
  "_readme",
  "profiles",
  "order",
  "excluded",
  "other",
  // Recipes (roadmap 510/050) never travel in the core copy: sync.js merges
  // them bucket by bucket and records the buckets' versions itself, and the
  // base keeps a hash per recipe. Per person since 510/120 (in each profile);
  // `recipes` here is the top-level field a 510/050 build still writes. Named here so the carry-through below never
  // mistakes them for a newer build's store and carries a stale copy.
  "recipes",
  "recipeBuckets",
  "recipeHashes",
  // The deletion marker (roadmap 180/010, ADR 0167): decided by `resolveWipe`
  // and stamped by the cycle, never carried or merged field-by-field.
  "wipe",
]);

// A value carried without being read must not be able to act on the object it
// lands in — the same refusal ADR 0127 gives settings.js's futureSettings().
const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/**
 * Carry every field this build does not understand from either side into the
 * merge, untouched (ADR 0146 §3).
 *
 * WHY ABSENCE IS "NO OPINION" HERE, when everywhere else in this file it is a
 * value. A device that does not know a store never has it, so its side is
 * absent however the store was edited — reading that absence as a deletion is
 * the exact loss this exists to stop: an old device writes the server copy
 * without the store, and the newer device's three-way merge then deletes it,
 * locally and on the server. So the side that has it wins; when both have it
 * the usual base rules apply, and a genuine two-sided difference settles by
 * `tieBreak`, which keeps the merge symmetric. What this cannot do is delete an
 * unknown store — that is the newer build's merge's job, and it knows the store.
 *
 * No size bound, unlike futureSettings(): a store is whatever a newer build
 * made it (recipes, later), and a cap would drop exactly the data this keeps.
 * The Worker's MAX_BODY_BYTES already bounds the whole copy.
 */
export function carryUnknown(base, mine, theirs, known) {
  const b = map(base);
  const m = map(mine);
  const t = map(theirs);
  const skip = new Set(known);
  const out = {};
  const keys = new Set([...Object.keys(m), ...Object.keys(t)]);
  for (const key of [...keys].sort()) {
    if (skip.has(key) || UNSAFE_KEYS.has(key)) continue;
    const mv = m[key];
    const tv = t[key];
    let value;
    if (mv === undefined) value = tv;
    else if (tv === undefined) value = mv;
    else if (same(mv, tv)) value = mv;
    else if (same(mv, b[key])) value = tv;
    else if (same(tv, b[key])) value = mv;
    else value = tieBreak(mv, tv);
    if (value !== undefined) out[key] = value;
  }
  return out;
}

/** The larger of two version numbers, whichever side holds it. */
const maxVersion = (a, b) => {
  const nums = [a, b].filter((n) => typeof n === "number" && Number.isFinite(n));
  return nums.length ? Math.max(...nums) : null;
};

/** Merge two `stores` maps (personal-data.js STORE_SCHEMA): each store takes
 *  the higher number either side records. A newer build's own copy upgrades an
 *  older one's stores before merging, so the higher number is the shape the
 *  merged copy is in; a store only one side names is carried. Null when neither
 *  side carries the map, so a snapshot from before the numbers stays as it was. */
function mergeStores(mine, theirs) {
  const m = map(mine);
  const t = map(theirs);
  if (!isObj(mine) && !isObj(theirs)) return null;
  const out = {};
  for (const name of [...new Set([...Object.keys(m), ...Object.keys(t)])].sort()) {
    if (UNSAFE_KEYS.has(name)) continue;
    const v = maxVersion(m[name], t[name]);
    if (v !== null) out[name] = v;
  }
  return out;
}

/** Profiles are matched by id, and an id alone is not proof of a person: every
 *  device mints its first profile as `default` (profiles.js), so two devices
 *  that were never paired collide by construction. Id AND name together is the
 *  only pair safe to merge without asking — the same test `planImport` applies
 *  to an imported file, held to here so the two doors cannot disagree. */
const profileKey = (p) => String(p?.id ?? "");
const sameName = (a, b) =>
  String(a?.name ?? "").trim().toLowerCase() === String(b?.name ?? "").trim().toLowerCase();

/**
 * Merge two `collectPersonalData()` snapshots against the snapshot they last
 * agreed on.
 *
 * `base` is null on the very first pull, when the two devices have no shared
 * history. Everything then looks like an addition, which is correct — nothing
 * can have been deleted since an agreement that never happened — but it also
 * means the first pull is the one moment profile identity has to be settled by
 * a human. That is a pairing-time question, asked once, not a question every
 * pull; after it, `base` carries the answer forward.
 *
 * Returns `{ merged, conflicts, changes }`. `merged` is a snapshot in the same
 * shape, ready to be written back and re-encrypted. `conflicts` carrying any
 * `CONFLICT_DIET` entry means the caller must ask before it writes.
 *
 * 🔑 **A field of the SNAPSHOT or of a PROFILE that this build does not know
 * is carried through, not dropped** (`carryUnknown`, ADR 0146 §3, roadmap
 * 510/010). A newer build puts its new stores there, and an old device that
 * dropped them made the newer device's next merge read them as deleted — on
 * that device and on the server. That is a different thing from the `other`
 * bag below, which is this device's own LOCAL storage keys it cannot name.
 *
 * 🔑 **`mine.other`/`theirs.other` — the catch-all bag `collectPersonalData`
 * fills with any `faves.` store this build cannot name (personal-data.js) — is
 * READ BY NEITHER SIDE HERE, and `merged` never carries an `other` key at all**
 * (found while filing roadmap 150/040; recorded rather than fixed, ADR 0127).
 * That is deliberate, not an oversight this docstring is patching over: it is
 * the same rule `sync.js`'s `writeSnapshot` already states one level down —
 * *"overwriting data we do not understand is worse than not syncing it"* — and
 * merging an unnamed store would mean writing bytes this build cannot validate
 * into a reader's device. The consequence today is narrower than "dropped":
 * nothing is destroyed (the local copy is untouched), a store this build
 * cannot name simply never syncs. `collectPersonalData`'s `other` bag is real
 * and does its job for the manual backup/restore path (`personal-data.js`'s
 * `applyPersonalData`); it is only the continuous, unattended sync path here
 * that stops short of it, and ADR 0127 records why that gap is left open
 * rather than closed by teaching this function to merge bytes it cannot name.
 */
export function mergePersonal(base, mine, theirs) {
  const baseProfiles = new Map(list(base?.profiles).map((p) => [profileKey(p), p]));
  const mineProfiles = list(mine?.profiles);
  const theirsProfiles = new Map(list(theirs?.profiles).map((p) => [profileKey(p), p]));

  const conflicts = [];
  const changes = {
    favouritesAdded: 0,
    favouritesRemoved: 0,
    ratingsChanged: 0,
    notesChanged: 0,
    settingsChanged: 0,
    savedOrdersAdded: 0,
    savedOrdersRemoved: 0,
    savedOrdersChanged: 0,
    shoppingAdded: 0,
    shoppingRemoved: 0,
    shoppingChanged: 0,
    profilesAdded: 0,
  };
  const merged = [];
  const handled = new Set();

  const mergeOne = (b, m, t) => {
    const fav = mergeSet(b?.favourites, m?.favourites, t?.favourites);
    const rat = mergeMap(b?.ratings, m?.ratings, t?.ratings, CONFLICT_RATING);
    // A note is a flat `{recipeId: text}` map — the exact shape ratings
    // already use — so it merges through the same three-way logic rather than
    // a second implementation of "merge a map" (this repo's own scar: one
    // question, two implementations, only one ever updated).
    const note = mergeMap(b?.notes, m?.notes, t?.notes, CONFLICT_NOTE);
    const set = mergeSettings(b?.settings, m?.settings, t?.settings);
    // A side whose copy has no `savedOrders` list at all was written by a build
    // that has never heard of the store (every build since 26b writes an array,
    // empty or not). Its absence is "no opinion", not "none": reading it as a
    // deletion is the exact loss ADR 0146 §3 closes for an unknown store. The
    // other side's list stands in for it, so the merge keeps what the one that
    // knows the store holds.
    const orders = (p) => (Array.isArray(p?.savedOrders) ? p.savedOrders : undefined);
    const so = mergeSavedOrders(orders(b), orders(m) ?? orders(t), orders(t) ?? orders(m));
    changes.savedOrdersAdded += so.added;
    changes.savedOrdersRemoved += so.removed;
    changes.savedOrdersChanged += so.conflicts.length;
    // The shopping list (250/120): the same "no list is no opinion" rule, for
    // the same reason — a copy written before 250/120 never carries one.
    const shop = (p) => (Array.isArray(p?.shopping) ? p.shopping : undefined);
    const sh = mergeShopping(shop(b), shop(m) ?? shop(t), shop(t) ?? shop(m));
    changes.shoppingAdded += sh.added;
    changes.shoppingRemoved += sh.removed;
    changes.shoppingChanged += sh.conflicts.length;
    changes.favouritesAdded += fav.added.length;
    changes.favouritesRemoved += fav.removed.length;
    changes.ratingsChanged += rat.conflicts.length;
    changes.notesChanged += note.conflicts.length;
    changes.settingsChanged += set.conflicts.length;
    for (const c of [...rat.conflicts, ...note.conflicts, ...set.conflicts, ...so.conflicts, ...sh.conflicts]) {
      conflicts.push({ ...c, profileId: profileKey(m ?? t), profileName: (m ?? t)?.name ?? "" });
    }
    return {
      // First, so a known field below can never be shadowed by a carried one.
      ...carryUnknown(b, m, t, KNOWN_PROFILE_FIELDS),
      id: profileKey(m ?? t),
      name: (m ?? t)?.name ?? "",
      // `active` is which profile this DEVICE is showing. It is a property of
      // the device in the hand, not of the person, so it is never taken from
      // the other end — syncing it would switch profiles under someone mid-tap.
      active: !!m?.active,
      favourites: fav.items,
      ratings: rat.map,
      notes: note.map,
      settings: set.settings,
      savedOrders: so.items,
      shopping: sh.items,
    };
  };

  for (const m of mineProfiles) {
    const key = profileKey(m);
    handled.add(key);
    const t = theirsProfiles.get(key);
    if (!t) {
      // A profile that exists here and not there: added on this device, or
      // deleted on the other. Base tells them apart — the mirror of the loop
      // below. Until 2026-08-17 this branch kept the profile whatever base
      // said and merged it against an EMPTY "theirs", which read every heart
      // as removed-there and every setting as unset-there: the profile
      // survived with its allergen list wiped, was written back to the blob,
      // and the device that had deleted it got it back, empty. Deletion now
      // propagates in both directions, and a profile new here is merged
      // against nothing (its stores are additions).
      if (baseProfiles.has(key)) continue;
      merged.push(mergeOne(null, m, null));
      continue;
    }
    if (!baseProfiles.has(key) && !sameName(m, t)) {
      // Same id, different name, no shared history — the `default` collision.
      // Merged provisionally on the safe reading (they are the same person's
      // two devices, which is what sync is for), but reported so the caller
      // asks before this becomes the base everything later is diffed against.
      conflicts.push({
        kind: CONFLICT_PROFILE_IDENTITY,
        profileId: key,
        mine: m.name,
        theirs: t.name,
      });
    }
    merged.push(mergeOne(baseProfiles.get(key), m, t));
  }

  for (const [key, t] of theirsProfiles) {
    if (handled.has(key)) continue;
    // A profile that exists there and not here: added on the other device, or
    // deleted on this one. Base tells them apart, exactly as it does for hearts.
    if (baseProfiles.has(key)) continue;
    merged.push({ ...mergeOne(null, null, t), active: false });
    changes.profilesAdded += 1;
  }

  const stores = mergeStores(mine?.stores, theirs?.stores);
  return {
    merged: {
      ...carryUnknown(base, mine, theirs, KNOWN_SNAPSHOT_FIELDS),
      format: mine?.format ?? theirs?.format ?? null,
      // The higher of the two, not "mine first": until 2026-09-30 an old device
      // stamped its own lower version over a newer copy it had just carried
      // (roadmap 510/010), so the stamp lied about what the copy held.
      v: maxVersion(mine?.v, theirs?.v),
      ...(stores ? { stores } : {}),
      profiles: merged,
      // Not synced — see the header. Carried through so the merged snapshot is
      // a complete one and the writer needs no second source.
      order: list(mine?.order),
    },
    conflicts,
    changes,
  };
}

/** Does this merge need a human before it can be written? Only the diet
 *  conflict blocks: the others are already resolved and merely reported. */
export const needsDecision = (conflicts) => list(conflicts).some((c) => c.kind === CONFLICT_DIET);

// --- a merge with no last agreement (roadmap 510/390, guard A of 510/320) ----

/** The question sync puts when it would otherwise merge without a base. */
export const CONFLICT_NO_BASE = "no-base";

/** How many of a person's extra hearts the question names; the count is exact. */
export const NO_BASE_SAMPLE = 6;

/**
 * The people a merge would add this device's extras for WITHOUT a last
 * agreement to tell an addition from something removed elsewhere — and so the
 * people sync must ask about rather than merge silently (510/390).
 *
 * A person counts when the server and this device both hold them, `base` does
 * not (no base at all, one that will not read, or one for other people), and
 * this device holds a heart, a rating, a note, a saved order or a shopping-list
 * line the server does not hold, or holds differently. Without the last condition there is nothing to decide:
 * merging adds only the server's side, which is what "keep what sync has"
 * would do anyway. Settings are deliberately NOT counted: the allergen
 * question already stops a base-less diet difference (ADR 0060), and the
 * answer here must never be what changes someone's allergens.
 *
 * Returns `[{ profileId, profileName, favourites, ratings, notes, savedOrders, shopping, sample }]`:
 * counts, and up to NO_BASE_SAMPLE of the extra hearts' own names for the
 * question to show. Empty when `theirs` is null (nothing on the server yet:
 * turning sync on, which has nothing to ask about).
 */
export function baselessPeople(base, mine, theirs) {
  if (!theirs) return [];
  const covered = new Set(list(base?.profiles).map(profileKey));
  const theirsById = new Map(list(theirs?.profiles).map((p) => [profileKey(p), p]));
  const out = [];
  for (const m of list(mine?.profiles)) {
    const key = profileKey(m);
    const t = theirsById.get(key);
    if (!t || covered.has(key)) continue;
    const held = new Set();
    for (const e of list(t.favourites)) {
      try {
        held.add(favKey(e));
      } catch {
        /* unkeyable — cannot match anything */
      }
    }
    const extraHearts = list(m.favourites).filter((e) => {
      try {
        return !held.has(favKey(e));
      } catch {
        return false;
      }
    });
    const differs = (mm, tm) => Object.keys(map(mm)).filter((k) => !same(map(mm)[k], map(tm)[k])).length;
    const ratings = differs(m.ratings, t.ratings);
    const notes = differs(m.notes, t.notes);
    // Saved orders (26b): the ones this device holds that the server does not
    // hold under that id. A server copy with no list at all (a build from
    // before 26b) has no opinion, so nothing here is "extra" against it.
    const theirOrders = new Set(sanitiseSavedOrders(t.savedOrders).map((o) => o.id));
    const savedOrders = Array.isArray(t.savedOrders)
      ? sanitiseSavedOrders(m.savedOrders).filter((o) => !theirOrders.has(o.id)).length
      : 0;
    // The shopping list (250/120): lines this device holds that the server does
    // not hold, or holds differently (a tick, an amount). A server copy with no
    // list (a build from before 250/120) has no opinion, so nothing is extra.
    const theirLines = new Map(sanitiseShopping(t.shopping).map((l) => [shoppingLineKey(l), l]));
    const shopping = Array.isArray(t.shopping)
      ? sanitiseShopping(m.shopping).filter((l) => !same(l, theirLines.get(shoppingLineKey(l)))).length
      : 0;
    if (!extraHearts.length && !ratings && !notes && !savedOrders && !shopping) continue;
    out.push({
      profileId: key,
      profileName: String(m?.name ?? ""),
      favourites: extraHearts.length,
      ratings,
      notes,
      savedOrders,
      shopping,
      sample: extraHearts
        .slice(0, NO_BASE_SAMPLE)
        .map((e) => (e?.type === "venue" ? String(e.venueName || e.venueId || "") : `${e?.name || ""}${e?.venueName ? ` (${e.venueName})` : ""}`))
        .filter(Boolean),
    });
  }
  return out;
}

/**
 * `mine` with each named person's hearts, ratings, notes, saved orders and shopping list replaced by the
 * server's: the answer "keep what sync has" (510/390). Merged against that, the
 * person comes out exactly as the server holds them, and this device's extras
 * are dropped — here and everywhere — because the person said so. Their
 * settings, every other person, and every other field are left as they are.
 */
export function keepTheirsFor(mine, theirs, profileIds) {
  const ids = new Set(list(profileIds).map(String));
  if (!ids.size || !isObj(mine)) return mine;
  const theirsById = new Map(list(theirs?.profiles).map((p) => [profileKey(p), p]));
  return {
    ...mine,
    profiles: list(mine.profiles).map((p) => {
      const t = theirsById.get(profileKey(p));
      if (!ids.has(profileKey(p)) || !t) return p;
      return {
        ...p,
        favourites: list(t.favourites),
        ratings: map(t.ratings),
        notes: map(t.notes),
        // Only when the server's copy has a list (26b): a build from before it
        // sends none, and replacing this device's orders with "nothing" would
        // delete them on the strength of a store that build cannot read.
        ...(Array.isArray(t.savedOrders) ? { savedOrders: t.savedOrders } : {}),
        // …and the shopping list (250/120), on the same condition.
        ...(Array.isArray(t.shopping) ? { shopping: t.shopping } : {}),
      };
    }),
  };
}

// --- "Delete everything" travelling (roadmap 180/010, ADR 0167) ---------------

/** The snapshot field that carries a deletion: `{ id, at }`. */
export const WIPE_FIELD = "wipe";

const wipeId = (m) => (typeof m?.id === "string" && m.id ? m.id : null);
const wipeOf = (m) => (wipeId(m) ? { id: m.id, at: typeof m.at === "string" ? m.at : null } : null);

/**
 * A new deletion marker. The id leads with the time so two markers sort by
 * when they were made, and carries a random tail so two made in one second
 * still differ; ordering is only ever used to make both ends pick the SAME
 * winner of two deletions, so clock skew costs nothing.
 */
export function newWipe(at, rand = () => Math.random().toString(36).slice(2, 10)) {
  return { id: `${at}~${rand()}`, at };
}

/**
 * Which side's DELETION stands, if either (ADR 0167).
 *
 * A three-way merge cannot carry "delete everything": an entry the other
 * device added since the last agreement looks like an addition, and the stores
 * that never travel (the activity log, cook ticks — and saved orders until 26b,
 * ADR 0177, and the shopping list until 250/120, ADR 0178) are not in the
 * snapshot at all. So a deletion is an EPOCH. The device
 * that deletes records a marker `{ id, at }` (in its sync config, until sent);
 * the marker rides in the snapshot and the base. A device that reads a marker
 * it has not yet honoured throws away everything it holds and takes the
 * server's copy — wherever the marker is NEWER than the last agreement, which
 * is what lets a later addition on the deleting device (made after it deleted)
 * survive while the other device's earlier ones do not.
 *
 *   `base`        the last agreed snapshot (its marker is the last one honoured)
 *   `mineMarker`  a deletion made here and not yet agreed, or null
 *   `theirs`      the server's snapshot, or null
 *
 * Returns `{ winner: "mine" | "theirs" | null, marker }`:
 *   • "mine"   — this device's deletion stands; what the server holds is void.
 *   • "theirs" — the server carries a deletion this device has not honoured;
 *                what this device holds is void.
 *   • null     — no deletion in play (or both sides already agree on it): the
 *                ordinary three-way merge runs, and `marker` is what to keep.
 * Two deletions at once: the later id wins on BOTH ends, so they converge.
 * No base means no history to be older than a deletion, so a marker is not
 * honoured by a device that has none (joining a group is the case; it is
 * asked, not wiped — roadmap 510/390) — but it is kept, so it is not read as
 * new on the next cycle.
 */
export function resolveWipe(base, mineMarker, theirs) {
  const baseId = base ? wipeId(base.wipe) : null;
  const theirsId = wipeId(theirs?.wipe);
  const mineId = wipeId(mineMarker);
  const theirsNew = !!base && theirsId !== null && theirsId !== baseId;
  if (mineId !== null && mineId !== theirsId) {
    if (theirsNew && theirsId > mineId) return { winner: "theirs", marker: wipeOf(theirs.wipe) };
    return { winner: "mine", marker: wipeOf(mineMarker) };
  }
  if (mineId === null && theirsNew) return { winner: "theirs", marker: wipeOf(theirs.wipe) };
  return { winner: null, marker: wipeOf(theirs?.wipe) ?? wipeOf(base?.wipe) ?? wipeOf(mineMarker) };
}

/** A snapshot with its people taken out: the server's copy once THIS device's
 *  deletion is the one that stands. Keeps only what says which shape it is in,
 *  so the merge and the write stay the ordinary ones. */
export function voidedSnapshot(snap) {
  if (!snap || typeof snap !== "object") return snap ?? null;
  return { format: snap.format, v: snap.v, ...(snap.stores ? { stores: snap.stores } : {}), profiles: [], order: [] };
}
