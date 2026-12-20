// The shopping list's RECORD (roadmap 250/120, ADR 0178): its storage key, the
// sanitiser every copy of a list passes through, and a line's identity. Pure,
// and imports only dish-id.js (pure), for the same reason recipe-record.js is
// split from recipes.js: the stores that SYNC a list (sync.js, sync-merge.js),
// the backup (personal-data.js) and the upgrade step that moved it
// (user-schema.js) all need these, and none of them may drag in the store
// singleton shopping.js builds — the upgrade chain least of all, since nothing
// it imports may read storage as it loads.
//
// A shopping line IS an order line (ADR 0124), so the shape below is the one
// `createOrder().add` writes (cart.js): `{ venueId, venueName, currency, phone,
// name, price, options, qty, collected, dishId? }`, where `venueId` is the
// recipe and `dishId` the ingredient line's raw key. The sanitiser does not
// rebuild a line field by field — a line keeps every field it carries, so a
// field a newer build adds is carried, not shed (the whitelist-sheds-a-field
// lesson, ADR 0177 §7). It only refuses what no screen could render.

import { dishId } from "./dish-id.js";

/** The base key. Per-profile since 250/120 (profiles.js scopes it, and
 *  `faves.p.<id>.shopping.v1` is where it lives); until then this literal was
 *  the device-level key, and the schema-2 upgrade step moves one to the other. */
export const SHOPPING_KEY = "faves.shopping.v1";

/** A list far longer than any shop: a bound on what a hand-edited backup or a
 *  newer build's copy can put on a screen. Cut the same way on every device
 *  (first lines kept), so a merge over the cap converges. */
export const MAX_SHOPPING_LINES = 500;

const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);

/** A line's identity: the recipe plus the raw ingredient key — `lineKey` in
 *  cart.js reduced to the two parts a shopping line uses (it never carries
 *  add-ons or a note). Two lines with one identity are one line. */
export function shoppingLineKey(line) {
  return `${line.venueId}\n${dishId(line)}`;
}

/**
 * Any value → a clean list. A line survives if it names its recipe and says
 * what to buy (a non-empty string `venueId`, a string `name`); `collected` is
 * read as a boolean, because a tick is the one field the merge compares that a
 * hand edit could make truthy-but-not-true. A repeated identity keeps the first.
 * Never throws; anything that is not an array is an empty list.
 */
export function sanitiseShopping(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const seen = new Set();
  for (const line of raw) {
    if (!isObj(line) || typeof line.venueId !== "string" || !line.venueId || typeof line.name !== "string") continue;
    let key;
    try {
      key = shoppingLineKey(line);
    } catch {
      continue;
    }
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(line.collected === true || line.collected === false ? line : { ...line, collected: !!line.collected });
    if (out.length >= MAX_SHOPPING_LINES) break;
  }
  return out;
}
