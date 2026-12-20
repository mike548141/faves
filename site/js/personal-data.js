// The whole device-local personal layer, gathered into one serialisable
// object — everything the user themselves put into Faves, as opposed to the
// curated data we ship in the repo (ROADMAP Theme 12).
//
// WHY THIS EXISTS AS ITS OWN MODULE. Three separate features need exactly
// this "gather the personal layer / hand it back" operation, and writing it
// three times guarantees they drift:
//   • data export (Theme 12a) — the only consumer today, via settings-ui.js;
//   • the cross-device sync blob (ADR 0017 / Theme 9 v2) — same object, then
//     encrypted before it leaves the device;
//   • cross-person share grants (Theme 10) — a *scoped subset* of the same.
// So this is deliberately built one step more general than export needs.
//
// THE APPLY COUNTERPART (Theme 12b, ADR 0030) lives at the bottom of this file:
// `parsePersonalData` → `planImport` → `applyPersonalData`. It is the one seam
// everything coming back into the personal layer uses, whatever door the bytes
// arrived by. Three rules it exists to hold, all of them recorded in ADR 0030:
//   • merge is the default; replace is destructive and the UI confirms it;
//   • a profile matching an existing one by name alone, OR by id alone, is a
//     QUESTION, never a guess — the plan says "this needs a decision" and
//     refuses to apply without one;
//   • allergen/dietary preferences are safety data: a difference between the
//     file and this device is surfaced and chosen, never silently resolved.
// The plan proposes and the UI asks; nothing in here touches the DOM.
//
// WHAT IS DELIBERATELY NOT COLLECTED, and the rule behind it: if the import
// path wouldn't put it back usefully, the export has no business carrying it
// (owner's ruling, ROADMAP 36g). `EXCLUDED` below is the whole list and the
// only list — this paragraph deliberately no longer counts them, because it
// said "three stores qualify" while the table held five, and a prose tally that
// drifts is how a reader concludes a store is covered when it isn't. Two shapes
// qualify: what is about the meal or the moment in front of you rather than
// about you (the Near-me origin, cook-mode ticks, a running timer), and what is
// this DEVICE's standing rather than your data (the sync pairing, the promise
// not to ask about your location). The exported file NAMES each and says why,
// because a backup that silently omitted something would be the dishonest kind
// of quiet. Note the trap `EXCLUDED` documents too: entries are matched on more
// than their bare key, because a per-profile store's real key carries a profile
// id.
//
// Pure and DOM-free (storage is injected), so it unit-tests without a browser.

import { PROFILES_KEY, SCOPED_BASE_KEYS, sanitiseName, sanitiseRegistry, scopeKey } from "./profiles.js";
import { CHECKLIST_KEY } from "./checklist.js";
import { TIMERS_KEY } from "./cook.js";
import { CONSENT_KEY } from "./geo-consent.js";
import { createFavourites, favKey } from "./favourites.js";
import { migrateDishKeys } from "./dish-id.js";
import { clampRating } from "./ratings.js";
import { normaliseNoteText } from "./notes.js";
import { createSettings, sanitiseDiet, sanitiseFoodPrefs, DEFAULTS as SETTINGS_DEFAULTS } from "./settings.js";
import { mergeItems, normaliseNote } from "./cart.js";
import { optionId } from "./addons.js";
import { listStoredKeys, storageAhead } from "./store.js";
import {
  USER_SCHEMA,
  STORE_SCHEMA,
  storesAhead,
  UPGRADE_STEPS,
  upgradePersonalData,
  SCHEMA_KEY,
  UPGRADE_SNAPSHOT_KEY,
} from "./user-schema.js";
import { PERSIST_ASKED_KEY } from "./storage-persist.js";
import { SEEN_VERSIONS_KEY } from "./system-events.js";
import { RECIPES_KEY, sanitiseRecipes, sortedRecipes } from "./recipe-record.js";
import { followMovesInProfile } from "./recipe-move.js";
import { SAVED_ORDERS_KEY, sanitiseSavedOrders } from "./saved-orders.js";
import { ACTIVITY_KEY, sanitiseActivity, mergeActivity } from "./activity.js";
import { SHOPPING_KEY, sanitiseShopping, shoppingLineKey } from "./shopping-record.js";

// Every settings field EXCEPT diet, which is handled just below by its own
// safety-critical choice logic (keep/incoming/combine) rather than a plain
// overwrite. Driven from DEFAULTS' own keys rather than a second hand-written
// list: units (ADR 0029) and currency (ADR 0045) both landed after the old
// literal list ["favBoostKm", "farKm", "lang", "mapsApp"] was written and
// were never added to it, so a MERGE import silently dropped them (a NEW
// profile was unaffected — writeProfileStores writes the whole object — which
// is why nobody noticed). A field added to DEFAULTS is covered here for free;
// there is nothing left to remember to update.
const MERGE_SETTINGS_FIELDS = Object.keys(SETTINGS_DEFAULTS).filter((f) => f !== "diet");

/** Marker of the on-disk shape. This is a contract we have to keep being able
 *  to read, which is exactly why the file is not a raw dump of localStorage:
 *  the internal key names are ours to change, this isn't. Its version is
 *  `USER_SCHEMA` (user-schema.js), carried as `v` — the one number every copy
 *  of the personal layer carries (roadmap 510/040). */
export const FORMAT = "faves.personal-data";

// The schema number, the per-store numbers and the upgrade chain live in
// user-schema.js, because the chain must run at startup before any store module
// is evaluated and this module imports all of them. Re-exported so sync.js and
// the tests keep one place to import the personal layer from.
export { USER_SCHEMA, STORE_SCHEMA, storesAhead, UPGRADE_STEPS, upgradePersonalData, SCHEMA_KEY, UPGRADE_SNAPSHOT_KEY };
export { listStoredKeys };

/** Device-level (not per-profile) stores. The order tally is one order for
 *  the table, shared by whoever is using the phone — see ADR 0012. */
export const ORDER_KEY = "faves.order.v1";

const README =
  "Your own Faves data — favourites, ratings, notes, settings, profiles, your own recipes, saved orders, the activity history and the order tally. " +
  "Faves keeps this in your browser only; this file is a copy you asked for, and " +
  "producing it sent nothing anywhere.";

// The stores this module refuses to put in a backup, keyed on the store's own
// BASE key and carrying the sentence the exported file shows the user. `spare`
// marks the ones a `replace` import must also leave alone; everything else
// under `faves.` is wiped by a replace, exclusion or not.
const EXCLUDED = {
  "faves.origin.v1": {
    spare: true, // sessionStorage and somebody else's business — never ours to delete
    why:
      "Your last “Near me” location. Deliberately not exported: it is your " +
      "whereabouts, and it is session-only anyway.",
  },
  // ROADMAP 36g, owner's ruling: "if it isn't restored, it shouldn't be
  // exported." Ticks reached the backup through the catch-all sweep below, not
  // through the named-field path — ADR 0067 kept the checklist out of
  // `SCOPED_BASE_KEYS` and read the sweep as a free safety net. It wasn't one:
  // a tick is keyed to the EXPORTING device's profile id and dies after twelve
  // hours, so restoring it is a no-op at best, and at worst hands a profile
  // that merely shares an id somebody else's half-cooked recipe. Not spared by
  // a replace: making the device look like the file means the file's no-ticks.
  [CHECKLIST_KEY]: {
    spare: false,
    why:
      "Which ingredients and steps you had ticked off while cooking. " +
      "Deliberately not exported: those ticks are about the meal in front of " +
      "you, they expire twelve hours after you make them, and restoring them " +
      "into a different day’s cooking would be worse than losing them.",
  },
  // A cook-mode timer that is still running (cook.js `TIMERS_KEY`). Same ruling
  // as the ticks — if the import path wouldn't put it back usefully, the export
  // has no business carrying it — and here it is stronger than that: a record is
  // a wall clock, so restoring one onto another device (or onto this one an hour
  // later) either says nothing at all, because it has already expired, or claims
  // that something is in an oven that isn't. It is also what stops the sync blob
  // carrying it, which is the case that would actually mislead: the other phone
  // is not in this kitchen. Not spared by a replace — a bell nobody set is worse
  // than a bell lost.
  [TIMERS_KEY]: {
    spare: false,
    why:
      "Any cook-mode timer still counting down on this device. Deliberately not " +
      "exported: it is a clock about the food in front of you right now, and it " +
      "expires an hour after it finishes.",
  },
  // The sync pairing (Theme 9 v2). `faves.sync.v1` holds the sync CODE — a
  // bearer credential to the group's encrypted blob (sync-code.js) — and
  // `faves.sync.base.v1` the last-agreed snapshot the three-way merge reads
  // from. Neither is personal data; both are THIS DEVICE's standing with a
  // sync group. Found by the 2026-08-17 cold review: sync landed after ADR
  // 0074's sweep was written, so the catch-all carried the code into the
  // plaintext backup file, and an import wrote it back — silently pairing the
  // importing device to the exporter's group, with no report line saying so.
  // A credential is turned on in Settings, never restored from a file. Spared
  // by a replace: the pairing is a fact about the device, and the restored
  // content is what it will sync out next.
  // Named as literals rather than imported from sync.js: sync.js imports this
  // module (collectPersonalData is what it syncs), and this table is built at
  // load, so the import would be circular and empty. tests/personal-data.test.js
  // pins the literals to sync.js's own SYNC_KEY / SYNC_BASE_KEY.
  "faves.sync.v1": {
    spare: true,
    why:
      "Your sync code and pairing. Deliberately not exported: it is a key to " +
      "your synced data, not the data — turn sync on in Settings on the other " +
      "device instead of copying it about in a file.",
  },
  "faves.sync.base.v1": {
    spare: true,
    why: "Sync’s own last-agreed snapshot. Internal to syncing on this device.",
  },
  // The device's sync log (roadmap 510/380, sync-log.js). A record of what
  // sync did HERE — which page, which build, which hearts — so it is this
  // device's, like the pairing above: carried to another device it would say
  // things that never happened there. Without this line the catch-all sweep
  // would put it in every backup and an import would write it onto the
  // receiving device. Spared by a Replace: the syncs around a Replace are
  // exactly the ones worth reading afterwards (510/320 was one).
  // A literal, as the two above are: sync-log.js is imported by sync.js,
  // which imports this module. tests/sync-log.test.js pins it to SYNC_LOG_KEY.
  "faves.sync.log.v1": {
    spare: true,
    why:
      "A short log of what sync did on this device, kept so a problem can be " +
      "looked into. Deliberately not exported: it describes this device only.",
  },
  // The location ask's "don't ask me again" tickbox (ADR 0083, geo-consent.js).
  // Two places already said in writing that this key is outside the export —
  // ARCHITECTURE's location-ask paragraph and geo-consent.js's own header — and
  // neither was the code: the key was never in this table, so the catch-all
  // sweep carried it and a merge import wrote it onto the receiving device.
  // Found by the Theme 38 cold review (roadmap 490/020), executed rather than
  // inferred. It is the same class ADR 0074 was written for and the same table
  // it recurred in — a promise made in prose is not a promise until the
  // whitelist that has to keep it names the key.
  // WHY it must not travel, either way round: the flag shadows a browser
  // permission that is per-origin-per-device, so restoring "don't ask" onto a
  // fresh phone silences an ask that phone never declined, and restoring its
  // absence resurrects a nag someone had deliberately turned off. Spared by a
  // replace for that second reason — "make this device look like the file"
  // cannot mean re-arming a prompt the person holding the phone switched off,
  // and unlike the cook-mode ticks it spares nothing that expires.
  // Imported rather than written as a literal (unlike the sync keys above,
  // where the import would be circular): geo-consent.js imports only store.js, so a
  // rename cannot silently reopen this hole.
  [CONSENT_KEY]: {
    spare: true,
    why:
      "Whether you told Faves to stop asking about your location. Deliberately " +
      "not exported: it is a promise about this device and this browser, and " +
      "carrying it to another one would either silence an ask that phone never " +
      "turned down, or bring back a prompt you had switched off.",
  },
  // The startup upgrade chain's own two keys (roadmap 510/040, user-schema.js).
  // Both are facts about THIS device's storage. A backup carries its own schema
  // number as `v`; restoring this device's number onto another would tell that
  // device its data is in a shape it may not be. Spared by a replace for the
  // same reason: a replace writes data in this build's shape, which is exactly
  // what the number already says — wiping it would make the next load read the
  // restored data as schema 1.
  [SCHEMA_KEY]: {
    spare: true,
    why:
      "Which version of Faves’ storage layout this device’s data is in. " +
      "Deliberately not exported: the file carries its own version.",
  },
  // A whole second copy of this device's data, held only across an upgrade.
  // Exporting it would double the file and restore stale data over new. Spared
  // by a replace: it is the way back if the upgraded version fails, and a
  // replace is not grounds to throw that away.
  [UPGRADE_SNAPSHOT_KEY]: {
    spare: true,
    why:
      "A copy of this device’s data from just before Faves last upgraded it, " +
      "kept until the new version has run. Deliberately not exported: it is " +
      "this device’s safety net, not more of your data.",
  },
  // Whether this browser has already been asked to keep the data (roadmap
  // 510/090, storage-persist.js). A fact about this browser's answer, like the
  // location promise above: carried to another device it would stop that
  // browser ever being asked. Spared by a replace for the same reason.
  [PERSIST_ASKED_KEY]: {
    spare: true,
    why:
      "Whether this browser has already been asked to keep your Faves data. " +
      "Deliberately not exported: the answer belongs to this browser.",
  },
  // The app and menu versions this device last ran (roadmap 390/030,
  // system-events.js): the baseline "the app was updated" is measured from. A
  // fact about this browser's service worker, so it must not travel — restored
  // onto another device it would log updates that never happened there. Spared
  // by a replace, which writes this build's data and says nothing about which
  // worker is running.
  [SEEN_VERSIONS_KEY]: {
    spare: true,
    why:
      "The app and menu versions this browser last ran, kept to notice when they " +
      "change. Deliberately not exported: it describes this browser, not you.",
  },
};

/** What the exported file shows: one plain sentence per store, no internals. */
const EXCLUDED_NOTES = Object.fromEntries(Object.entries(EXCLUDED).map(([k, e]) => [k, e.why]));

/**
 * Which EXCLUDED entry a real storage key belongs to, or null.
 *
 * WHY THIS ISN'T `key in EXCLUDED`. A per-profile store's key in storage is
 * never its base key: `profileScopedStorage()` rewrites `faves.checklist.v1`
 * into `faves.p.<id>.checklist.v1`, one per profile (profiles.js `scopeKey`).
 * A flat lookup would therefore exclude *nothing at all* for those stores while
 * looking exactly right. Matching on the suffix instead covers every profile —
 * including one whose id has left the registry, because the sweep enumerates
 * real storage rather than the roll of profiles, and an orphaned key is the
 * case a registry-driven loop would miss. Suffix rather than a parsed
 * `faves.p.<id>.` because an imported profile id is untrusted text that may
 * itself contain dots.
 */
function excludedEntry(key) {
  if (key in EXCLUDED) return EXCLUDED[key];
  if (!key.startsWith("faves.p.")) return null;
  for (const base of Object.keys(EXCLUDED)) {
    if (key.endsWith("." + base.replace(/^faves\./, ""))) return EXCLUDED[base];
  }
  return null;
}

/** Is this a cookbook's storage key, any person's (or the bare one no build
 *  writes any more)? A raw copy of one in a file's `other` bag would bypass the
 *  cleaning the named `recipes` field gets, so parse refuses it (510/050). */
const isRecipesKey = (k) => k === RECIPES_KEY || (k.startsWith("faves.p.") && k.endsWith(RECIPES_KEY.slice("faves".length)));

/** A person's shopping-list key (250/120). The list is a named, cleaned field
 *  now; a raw scoped copy in a file's `other` bag would bypass that and
 *  overwrite it, so parse refuses it, as it refuses a cookbook's. */
const isScopedShoppingKey = (k) => k.startsWith("faves.p.") && k.endsWith(SHOPPING_KEY.slice("faves".length));

const isSavedOrdersKey = (k) =>
  k === SAVED_ORDERS_KEY || (k.startsWith("faves.p.") && k.endsWith(SAVED_ORDERS_KEY.slice("faves".length)));

function cleanSavedOrdersJson(v) {
  try {
    return JSON.stringify(sanitiseSavedOrders(JSON.parse(v)));
  } catch {
    return "[]";
  }
}

// The activity log (Theme 32a), the same shape of question as saved orders: a
// raw copy of its key in a file's `other` bag would bypass the cleaning the named
// `activity` field gets — and the log's cleaning is what keeps a settings entry
// to a dial's name — so it is cleaned, never trusted raw.
const isActivityKey = (k) =>
  k === ACTIVITY_KEY || (k.startsWith("faves.p.") && k.endsWith(ACTIVITY_KEY.slice("faves".length)));

function cleanActivityJson(v) {
  try {
    return JSON.stringify(sanitiseActivity(JSON.parse(v)));
  } catch {
    return "[]";
  }
}

/** Is this storage key one the backup refuses to carry, for any profile? */
const isExcludedKey = (key) => excludedEntry(key) !== null;

function parse(raw) {
  try {
    return raw == null ? null : JSON.parse(raw);
  } catch {
    return null; // corrupt/hand-edited value — record it as absent, never throw
  }
}

/**
 * Collect the whole personal layer.
 *
 * Reads the raw stores directly rather than going through the live
 * favourites/settings/ratings singletons, because those are scoped to whoever
 * is *active* — and a backup that silently held one person's data while three
 * people use the phone would be worse than no backup at all.
 *
 * `exportedAt` is injected (no clock in here) so the output is deterministic
 * and testable.
 *
 * `localOnly` adds what lives on this device and is NOT synced (the activity
 * log, Theme 32a): true only for the file the person asks for in Settings. Sync
 * collects through this same function and must never pass it — that default, not
 * a filter further down, is what keeps the log off the wire. Saved orders (Theme
 * 26a) were in that list until 26b (ADR 0177, supersedes ADR 0154 §3): they now
 * sync, so they are collected on EVERY call and `localOnly` no longer decides
 * them. Their per-person field is `savedOrders`, cleaned by the store's own
 * sanitiser, never the generic `SCOPED_BASE_KEYS` walk above (which would name
 * the field `savedorders` and take the raw string).
 */
export function collectPersonalData(storage, { exportedAt, localOnly = false } = {}) {
  const registry = sanitiseRegistry(parse(storage.getItem(PROFILES_KEY)));
  // Seeded with the EXCLUDED keys as well as the known ones: without that, the
  // catch-all sweep below would happily re-collect the location this module
  // promises never to export, the moment it appeared in localStorage. An
  // exclusion that only holds while nobody moves a key is not an exclusion.
  const known = new Set([PROFILES_KEY, ORDER_KEY, ...Object.keys(EXCLUDED)]);

  const people = registry.profiles.map((p) => {
    const entry = { id: p.id, name: p.name, active: p.id === registry.activeId };
    for (const base of SCOPED_BASE_KEYS) {
      const key = scopeKey(p.id, base);
      known.add(key);
      // `faves.favourites.v1` → `favourites`; the field reads as what it is.
      const field = base.replace(/^faves\./, "").replace(/\.v\d+$/, "");
      entry[field] = parse(storage.getItem(key));
      // A person's own recipes (roadmap 510/120) are cleaned on the way out
      // too, and sorted, so two devices holding the same ones say the same.
      if (base === RECIPES_KEY) entry[field] = sortedRecipes(sanitiseRecipes(entry[field]));
    }
    // Saved orders (Theme 26a, synced since 26b, ADR 0177): a named per-person
    // field, always collected — sync reads it from here, and so does the backup.
    // The key is `known`, so the catch-all sweep below never hands it to
    // `other` as an unnamed store as well.
    const savedKey = scopeKey(p.id, SAVED_ORDERS_KEY);
    known.add(savedKey);
    entry.savedOrders = sanitiseSavedOrders(parse(storage.getItem(savedKey)));
    // The shopping list (17e), per person and synced since 250/120 (ADR 0178):
    // a named field like saved orders, cleaned by its own sanitiser, always
    // collected. Until then it was a device-level store the `other` sweep below
    // carried for the backup only, and sync never saw.
    const shoppingKey = scopeKey(p.id, SHOPPING_KEY);
    known.add(shoppingKey);
    entry.shopping = sanitiseShopping(parse(storage.getItem(shoppingKey)));
    // The activity log (Theme 32a) is device-local in exactly the same way: a
    // named per-person field for the file the person asks for, never for sync.
    const activityKey = scopeKey(p.id, ACTIVITY_KEY);
    known.add(activityKey);
    if (localOnly) entry.activity = sanitiseActivity(parse(storage.getItem(activityKey)));
    // A heart, rating or note left on a recipe this person moved goes out on
    // the moved id (roadmap 510/400): what a backup holds and what sync sends
    // never carry the old key beside the new one, whatever put it in storage.
    return followMovesInProfile(entry);
  });

  // Anything else under the `faves.` namespace — a store added after this
  // module was last touched, or data left by an older version. Carried through
  // verbatim so "everything you put in" stays true without this file having to
  // be updated in lockstep with every new feature.
  //
  // `known` alone can't hold the exclusions here: it names exact keys, and a
  // per-profile store's real keys carry a profile id (see `excludedEntry`). The
  // filter is still derived from EXCLUDED rather than naming a key, so moving
  // or renaming a store doesn't quietly reopen the hole.
  //
  // 🚩 This bag only does its job on the manual backup/restore path
  // (`applyPersonalData`, below). `sync.js` calls this same function to build
  // what it pushes, and `sync-merge.js`'s `mergePersonal` does not read `other`
  // at all — an unnamed store is collected here and then never delivered by
  // continuous sync. Deliberate, not a bug; see `mergePersonal`'s docstring and
  // ADR 0127 for why.
  const other = {};
  for (const key of listStoredKeys(storage)) {
    if (!known.has(key) && !isExcludedKey(key)) other[key] = storage.getItem(key);
  }

  const data = {
    format: FORMAT,
    v: USER_SCHEMA,
    stores: { ...STORE_SCHEMA },
    exportedAt: exportedAt ?? null,
    _readme: README,
    profiles: people,
    order: parse(storage.getItem(ORDER_KEY)) ?? [],
    // Personal recipes are in each PROFILE above (roadmap 510/120), not here:
    // one cookbook per person, like hearts. A file from the one day they were
    // per device carries a top-level `recipes`; parsePersonalData folds it in.
    excluded: EXCLUDED_NOTES,
  };
  if (Object.keys(other).length) data.other = other;
  return data;
}

/** Counts for the "here's what you just saved" confirmation. Tolerant of a
 *  corrupt store: a missing/!array favourites list counts as 0, never throws. */
export function summarisePersonalData(data) {
  const people = Array.isArray(data?.profiles) ? data.profiles : [];
  const count = (v) => (Array.isArray(v) ? v.length : 0);
  return {
    profiles: people.length,
    favourites: people.reduce((n, p) => n + count(p.favourites), 0),
    ratings: people.reduce(
      (n, p) => n + (p.ratings && typeof p.ratings === "object" ? Object.keys(p.ratings).length : 0),
      0
    ),
    notes: people.reduce(
      (n, p) => n + (p.notes && typeof p.notes === "object" ? Object.keys(p.notes).length : 0),
      0
    ),
    orderItems: count(data?.order),
    savedOrders: people.reduce((n, p) => n + count(p.savedOrders), 0),
    activity: people.reduce((n, p) => n + count(p.activity), 0),
    recipes: people.reduce(
      (n, p) => n + (p.recipes && typeof p.recipes === "object" ? Object.keys(p.recipes).length : 0),
      0
    ),
  };
}

/** `faves-data-2026-08-08.json` — dated so successive backups don't overwrite
 *  each other in the Downloads folder. Falls back to an undated name rather
 *  than emitting something like `faves-data-undefined.json`. */
export function personalDataFilename(exportedAt) {
  const day = /^\d{4}-\d{2}-\d{2}/.exec(String(exportedAt ?? ""))?.[0];
  return day ? `faves-data-${day}.json` : "faves-data.json";
}

/** Pretty-printed on purpose: "machine readable" was the ask, but a person
 *  opening their own backup should recognise their own favourites in it. */
export function personalDataJson(data) {
  return JSON.stringify(data, null, 2) + "\n";
}

// =========================================================================
// APPLY — reading a personal-layer payload back in (Theme 12b + 9 v1, ADR 0030)
// =========================================================================

/** merge (default) folds the payload into what's here; replace makes this
 *  device look like the payload and destroys everything else under `faves.`. */
export const IMPORT_MODES = ["merge", "replace"];

/** How a diet difference may be resolved. No default: the UI must ask, because
 *  a wrong allergen setting is the one mistake in this app that can hurt. */
export const DIET_CHOICES = ["keep", "incoming", "combine"];

// The payload is attacker-authorable once it can arrive over a link, so every
// list is capped and every string clipped before it can reach storage.
const MAX_ITEMS = 2000;
const MAX_STR = 200;

const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const clip = (v, n = MAX_STR) => (typeof v === "string" ? v : String(v ?? "")).slice(0, n).trim();
const fail = (error) => ({ ok: false, error });

function sanitiseFavourites(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  const seen = new Set();
  for (const e of list) {
    if (!isObj(e)) continue;
    const type = e.type === "venue" || e.type === "dish" ? e.type : null;
    const venueId = clip(e.venueId);
    if (!type || !venueId) continue;
    const entry = { type, venueId, venueName: clip(e.venueName), isRecipe: !!e.isRecipe };
    if (e.sub) entry.sub = clip(e.sub);
    if (type === "dish") {
      entry.name = clip(e.name);
      if (!entry.name) continue;
      // Carried so a heart on a disambiguated row (ADR 0051) survives an
      // export/import round trip; without it the id would be dropped here and
      // the restored heart would silently attach to the bare-slug dish.
      if (e.dishId) entry.dishId = clip(e.dishId);
    }
    // Deduped by the same key the store uses. Since ADR 0051 that key slugs the
    // name, so two id-less entries whose names differ only in punctuation
    // ("Fish & Chips" / "Fish + Chips") now collapse into one — correct, because
    // the live store never held them as two hearts either.
    const k = favKey(entry);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(entry);
    if (out.length >= MAX_ITEMS) break;
  }
  return out;
}

// Rating keys arrive as strings, and a payload exported by a build that predates
// dish ids carries them in NAME form — so they are migrated here, on the way in,
// not left for the live store's own read() to fix later. The difference is
// visible to the user: without it, an incoming `d:kk Roti Canai` doesn't collide
// with a device's `d:kk roti-canai`, both get written, and the import report
// claims a rating it added that the very next read then discards.
// (Only the dish half. The venue half — `migrateRatingKeys` — is not applied
// here and never has been; an old venue id still lands intact and is rewritten
// on the next store read, because renames.js is non-destructive too.)
function sanitiseRatings(map) {
  const out = {};
  if (!isObj(map)) return out;
  let n = 0;
  for (const [k, v] of Object.entries(migrateDishKeys(map))) {
    const key = clip(k);
    const score = clampRating(v); // the same gate ratings.js writes through
    if (!key || !score) continue;
    out[key] = score;
    if (++n >= MAX_ITEMS) break;
  }
  return out;
}

// Personal notes (17e, ADR 0131) — a flat `{recipeId: text}` map, exactly the
// shape ratings already use, so it goes through the same drop-rather-than-trust
// gate: `normaliseNoteText` is the one function every write, sync merge and
// import passes through, so a payload cannot smuggle in an over-length or
// non-string note.
function sanitiseNotes(map) {
  const out = {};
  if (!isObj(map)) return out;
  let n = 0;
  for (const [k, v] of Object.entries(map)) {
    const key = clip(k);
    const text = normaliseNoteText(v);
    if (!key || !text) continue;
    out[key] = text;
    if (++n >= MAX_ITEMS) break;
  }
  return out;
}

// An imported file is as untrusted as a shared link — same clipping, same
// drop-rather-than-trust rule for a half-formed option.
function sanitiseOptions(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const o of list.slice(0, 20)) {
    if (!isObj(o)) continue;
    const group = clip(o.group);
    const name = clip(o.name);
    if (!group || !name) continue;
    const price = Number(o.price);
    const option = { group, name, price: Number.isFinite(price) && price >= 0 ? price : null };
    // The option's id is what the order line KEYS on (ADR 0126) — the field
    // this whitelist would otherwise shed, and a restored line would then key
    // on its name and stop merging with the line the picker makes once the
    // venue renames the option. Kept in slug form whatever the file says, via
    // the same resolver the key uses; absent on a backup written before ids
    // existed, which then resolves by name exactly as it always did.
    if (typeof o.id === "string" && o.id) {
      const id = optionId({ id: clip(o.id) });
      if (id) option.id = id;
    }
    out.push(option);
  }
  return out;
}

function sanitiseOrderLines(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const i of list) {
    if (!isObj(i)) continue;
    const venueId = clip(i.venueId);
    const name = clip(i.name);
    const qty = Math.floor(Number(i.qty));
    if (!venueId || !name || !Number.isFinite(qty) || qty <= 0) continue;
    const price = Number(i.price);
    const line = {
      venueId,
      venueName: clip(i.venueName),
      phone: i.phone ? clip(i.phone, 32) : null,
      name,
      price: Number.isFinite(price) && price >= 0 ? price : null,
      qty: Math.min(qty, 99),
      collected: !!i.collected,
    };
    // This whitelist is exhaustive by design, so a field it doesn't name is
    // silently dropped on export — which for an add-on selection would mean a
    // restored order quietly losing what someone asked for (ADR 0048), and for
    // a dish id would mean a restored order re-merging the $28 Cheeseburger and
    // the $21 one back into one line at the wrong price (ADR 0051).
    if (i.dishId) line.dishId = clip(i.dishId);
    const options = sanitiseOptions(i.options);
    if (options.length) line.options = options;
    // The note is part of LINE IDENTITY (cart.js lineKey, Theme 14c) and the
    // currency is what the sheet totals by (ADR 0043). Both were added to the
    // line after this whitelist was last extended, and the whitelist did what
    // it is built to do — dropped them — so a restored order re-merged two
    // lines that differed only by their note, and lost what the person had
    // typed. Cold review, 2026-08-17. Cap matches cart-ui's MAX_NOTE_LEN.
    if (typeof i.note === "string") {
      const note = normaliseNote(clip(i.note, 80));
      if (note) line.note = note;
    }
    if (typeof i.currency === "string" && /^[A-Z]{3}$/.test(i.currency)) line.currency = i.currency;
    out.push(line);
    if (out.length >= MAX_ITEMS) break;
  }
  return out;
}

function normaliseProfile(p) {
  if (!isObj(p)) return null;
  const name = sanitiseName(p.name);
  if (!name) return null; // a nameless profile can't be shown, matched or chosen
  return {
    id: typeof p.id === "string" ? p.id.slice(0, 64) : "",
    name,
    active: !!p.active,
    favourites: sanitiseFavourites(p.favourites),
    ratings: sanitiseRatings(p.ratings),
    notes: sanitiseNotes(p.notes),
    recipes: sanitiseRecipes(p.recipes),
    savedOrders: sanitiseSavedOrders(p.savedOrders),
    activity: sanitiseActivity(p.activity),
    shopping: sanitiseShopping(p.shopping),
    // Settings stay raw here; settings.js's own sanitiser is the single gate
    // they pass through on the way to storage, and `diet` has to survive
    // untouched until the comparison below can see whether it differs.
    settings: isObj(p.settings) ? p.settings : null,
  };
}

/**
 * Validate + normalise an incoming payload (a JSON string, or an object).
 * Returns `{ ok: true, data }` or `{ ok: false, error }` with a message meant
 * to be shown as-is: "that didn't work" without saying why is the unhelpful
 * kind of quiet. Idempotent, so `applyPersonalData` can re-validate whatever
 * it is handed rather than trusting its caller.
 */
export function parsePersonalData(input) {
  let raw = input;
  if (typeof input === "string") {
    if (!input.trim()) return fail("That file is empty.");
    try {
      raw = JSON.parse(input);
    } catch {
      return fail("That file isn’t valid JSON — pick the .json file Faves downloaded.");
    }
  }
  if (!isObj(raw)) return fail("That doesn’t look like a Faves data file.");
  if (raw.format != null && raw.format !== FORMAT) return fail("That file wasn’t made by Faves.");
  if (typeof raw.v !== "number" || !Number.isFinite(raw.v)) {
    return fail("That doesn’t look like a Faves data file — it carries no format version.");
  }
  if (raw.v > USER_SCHEMA) {
    return fail(`This file came from a newer version of Faves (format ${raw.v}). Update Faves, then try again.`);
  }
  // A store this build knows, written in a newer shape, would be misread by the
  // sanitisers below — the same test sync pauses on (ADR 0146 §3).
  if (storesAhead(raw).length) {
    return fail("This file came from a newer version of Faves. Update Faves, then try again.");
  }
  // An older file is UPGRADED, never refused (roadmap 510/010 step 2). Until
  // 2026-09-30 this refused it with "can no longer read", which turned every
  // format bump into a lost backup.
  if (raw.v < USER_SCHEMA) {
    const up = upgradePersonalData(raw);
    if (!up.ok) return fail(`This file uses format ${raw.v}, which this version of Faves can no longer read.`);
    raw = up.data;
  }
  if (!Array.isArray(raw.profiles)) return fail("That file has no people in it.");
  const profiles = raw.profiles.map(normaliseProfile).filter(Boolean);
  if (!profiles.length) return fail("That file has no people in it.");
  // A file written on 2026-09-30/10-01, when the cookbook was one per device
  // (roadmap 510/050), carries it at the top. The owner has since ruled it per
  // person (510/120): it goes to whoever was active on that device, as hearts
  // made there would have. Their own copy of a recipe wins, as on a merge.
  const deviceBook = sanitiseRecipes(raw.recipes);
  if (Object.keys(deviceBook).length) {
    const owner = profiles.find((p) => p.active) || profiles[0];
    owner.recipes = sortedRecipes({ ...deviceBook, ...owner.recipes });
  }

  const other = {};
  if (isObj(raw.other)) {
    for (const [k, v] of Object.entries(raw.other)) {
      // Never re-import a key this module promises never to export — including
      // from a file written before it made that promise, which is where the
      // scoped tick keys will still be found.
      // The cookbook is a named field above, cleaned; a raw copy of its key in
      // the bag would bypass that and overwrite it.
      if (!k.startsWith("faves.") || isExcludedKey(k) || isRecipesKey(k) || isScopedShoppingKey(k)) continue;
      if (typeof v !== "string") continue;
      // A saved-orders key in the bag is what a build older than this one writes
      // into a backup (its catch-all sweep names a store it has never heard of).
      // It is cleaned, never trusted raw — and kept, because dropping it would
      // lose the orders (the "other" bag exists so nothing you put in is lost).
      other[k] = isSavedOrdersKey(k) ? cleanSavedOrdersJson(v) : isActivityKey(k) ? cleanActivityJson(v) : v;
    }
  }
  return {
    ok: true,
    data: {
      format: FORMAT,
      v: USER_SCHEMA,
      exportedAt: typeof raw.exportedAt === "string" ? raw.exportedAt : null,
      profiles,
      order: sanitiseOrderLines(raw.order),
      other,
    },
  };
}

// --- planning ------------------------------------------------------------

const dietKey = (d) => `${[...d.dietary].sort().join(",")}|${[...d.avoid].sort().join(",")}`;
const sameDiet = (a, b) => dietKey(a) === dietKey(b);

function readRegistry(storage) {
  return sanitiseRegistry(parse(storage.getItem(PROFILES_KEY)));
}

function profileView(storage, id) {
  return {
    getItem: (k) => storage.getItem(scopeKey(id, k)),
    setItem: (k, v) => storage.setItem(scopeKey(id, k), v),
    removeItem: (k) => storage.removeItem(scopeKey(id, k)),
  };
}

/** Existing diet for a profile, read through settings.js's own sanitiser. */
function existingDiet(storage, id) {
  return sanitiseDiet(createSettings(profileView(storage, id)).get().diet);
}

/**
 * What would an import do? Pure — reads storage, writes nothing. Re-run it
 * after every answer the user gives (`decisions` feeds back in), so the preview
 * always describes the import that is actually about to happen.
 *
 * `decisions` is keyed by the *incoming* profile's index-and-name signature
 * (`decisionKey`), because a payload's profile ids may be blank or duplicated.
 */
export function planImport(storage, data, { mode = "merge", decisions = {} } = {}) {
  const parsed = parsePersonalData(data);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const clean = parsed.data;
  const registry = readRegistry(storage);
  const byId = new Map(registry.profiles.map((p) => [p.id, p]));
  const byName = new Map();
  for (const p of registry.profiles) {
    const k = p.name.toLowerCase();
    if (!byName.has(k)) byName.set(k, p);
  }

  const blocking = [];
  const entries = clean.profiles.map((p, i) => {
    const key = decisionKey(p, i);
    const decided = decisions[key] || {};
    const idMatch = p.id ? byId.get(p.id) : null;
    const nameMatch = byName.get(p.name.toLowerCase());
    const sameName = !!idMatch && idMatch.name.toLowerCase() === p.name.toLowerCase();
    // Matching ids are NOT proof of the same person. The first profile on every
    // device is deterministically `default` (profiles.js mints it that way so
    // two tabs converge), so a friend's export collides on id with yours by
    // construction. Only id *and* name together are safe to act on silently;
    // either one alone is a question. Getting this wrong merges two people's
    // allergen settings, which is why it is asked rather than inferred.
    const candidate = idMatch || nameMatch || null;
    const ambiguous = mode !== "replace" && !!candidate && !sameName;

    let target = sameName ? idMatch : null;
    if (ambiguous) {
      if (decided.target === "new") target = null;
      else if (decided.target && byId.has(decided.target)) target = byId.get(decided.target);
      else target = undefined; // undecided — apply must refuse
    }
    // Replace wipes the device first, so nothing survives to collide with.
    if (mode === "replace") target = null;

    const entry = {
      key,
      id: p.id,
      name: p.name,
      favourites: p.favourites.length,
      ratings: Object.keys(p.ratings).length,
      notes: Object.keys(p.notes).length,
      recipes: Object.keys(p.recipes).length,
      savedOrders: p.savedOrders.length,
      activity: p.activity.length,
      shopping: p.shopping.length,
      hasSettings: !!p.settings,
      match: mode === "replace" ? null : idMatch ? "id" : nameMatch ? "name" : null,
      collides: ambiguous,
      candidateId: ambiguous ? candidate.id : null,
      candidateName: ambiguous ? candidate.name : null,
      targetId: target ? target.id : null,
      targetName: target ? target.name : null,
      action: target === undefined ? "undecided" : target ? "merge" : "new",
      diet: null,
    };
    if (target === undefined) {
      blocking.push(`Is “${p.name}” the same person as “${candidate.name}” already on this device?`);
    }

    // Allergen/dietary prefs are safety data (ADR 0012): a difference between
    // the payload and a profile we're merging into is never resolved quietly.
    // Only when the payload actually carries a `diet` — an absent one means
    // "nothing to say", not "clear theirs".
    if (entry.action === "merge" && isObj(p.settings) && isObj(p.settings.diet)) {
      const mine = existingDiet(storage, target.id);
      const theirs = sanitiseDiet(p.settings.diet);
      if (!sameDiet(mine, theirs)) {
        const choice = DIET_CHOICES.includes(decided.diet) ? decided.diet : null;
        entry.diet = { existing: mine, incoming: theirs, choice };
        if (!choice) blocking.push(`Choose which food preferences “${target.name}” keeps.`);
      }
    }
    return entry;
  });

  const existingOrder = sanitiseOrderLines(parse(storage.getItem(ORDER_KEY)) ?? []);
  return {
    ok: true,
    mode,
    exportedAt: clean.exportedAt,
    totals: {
      profiles: clean.profiles.length,
      favourites: clean.profiles.reduce((n, p) => n + p.favourites.length, 0),
      ratings: clean.profiles.reduce((n, p) => n + Object.keys(p.ratings).length, 0),
      notes: clean.profiles.reduce((n, p) => n + Object.keys(p.notes).length, 0),
      orderItems: clean.order.length,
      recipes: clean.profiles.reduce((n, p) => n + Object.keys(p.recipes).length, 0),
      savedOrders: clean.profiles.reduce((n, p) => n + p.savedOrders.length, 0),
      activity: clean.profiles.reduce((n, p) => n + p.activity.length, 0),
      shopping: clean.profiles.reduce((n, p) => n + p.shopping.length, 0),
      otherStores: Object.keys(clean.other).length,
    },
    entries,
    // The order tally is one live order for the table, not a preference: a
    // restore must not quietly bulk up an order someone is mid-way through.
    order: { incoming: clean.order.length, existing: existingOrder.length },
    orderRestores: clean.order.length > 0 && (mode === "replace" || existingOrder.length === 0),
    blocking,
    data: clean,
  };
}

/** Stable handle for an incoming profile's answers. Index-prefixed because a
 *  hand-edited file can carry two profiles with the same id or name. */
export const decisionKey = (p, i) => `${i}:${p?.id || ""}:${p?.name || ""}`;

// --- applying ------------------------------------------------------------

let seq = 0;
const mintId = () => `p${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

/** Does a write actually stick? `safeStorage()` degrades to an in-memory shim
 *  when a browser blocks storage (Safari private mode), and a real localStorage
 *  can throw on quota — either way the import works for this session only, and
 *  the UI has to be able to say so instead of claiming a save that didn't happen. */
function storageWritable(storage) {
  const probe = "__faves_import_probe__";
  try {
    storage.setItem(probe, "1");
    const ok = storage.getItem(probe) === "1";
    storage.removeItem(probe);
    return ok;
  } catch {
    return false;
  }
}

function writeKey(storage, key, value) {
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false; // over quota or blocked — reported, never thrown
  }
}

function removeKey(storage, key) {
  try {
    storage.removeItem(key);
  } catch {
    /* nothing persisted to remove */
  }
}

function writeProfileStores(storage, id, p) {
  const view = profileView(storage, id);
  if (p.favourites.length) writeKey(storage, scopeKey(id, "faves.favourites.v1"), JSON.stringify(p.favourites));
  if (Object.keys(p.ratings).length) writeKey(storage, scopeKey(id, "faves.ratings.v1"), JSON.stringify(p.ratings));
  if (Object.keys(p.notes).length) writeKey(storage, scopeKey(id, "faves.notes.v1"), JSON.stringify(p.notes));
  if (Object.keys(p.recipes).length) writeKey(storage, scopeKey(id, RECIPES_KEY), JSON.stringify(sortedRecipes(p.recipes)));
  if (p.savedOrders.length) writeKey(storage, scopeKey(id, SAVED_ORDERS_KEY), JSON.stringify(p.savedOrders));
  if (p.activity.length) writeKey(storage, scopeKey(id, ACTIVITY_KEY), JSON.stringify(p.activity));
  if (p.shopping.length) writeKey(storage, scopeKey(id, SHOPPING_KEY), JSON.stringify(p.shopping));
  // Through the store, so the payload's settings pass settings.js's clamps.
  if (p.settings) createSettings(view).set(p.settings);
}

function uniqueId(wanted, taken) {
  const id = wanted && !taken.has(wanted) ? wanted : mintId();
  taken.add(id);
  return id;
}

/**
 * Apply a payload to `storage`. Returns a plain-language report; never throws.
 * Refuses (rather than guesses) when the plan still has unanswered questions —
 * profile collisions and allergen differences are the caller's to ask about.
 */
export function applyPersonalData(storage, data, { mode = "merge", decisions = {} } = {}) {
  if (!IMPORT_MODES.includes(mode)) return fail(`Unknown import mode “${mode}”.`);
  // A tab whose build is behind storage writes nothing (roadmap 510/110):
  // store.js would refuse each write anyway, but an import is many writes, and
  // a report of "added 12 favourites" that were never kept is the dishonest
  // kind of quiet. Refused whole, before the first one.
  if (storageAhead(storage)) {
    return fail("Faves was updated in another tab. Reload this page, then import again.");
  }
  const plan = planImport(storage, data, { mode, decisions });
  if (!plan.ok) return fail(plan.error);
  if (plan.blocking.length) {
    return { ...fail("Some choices are still needed before this can be applied."), blocking: plan.blocking };
  }

  const clean = plan.data;
  const persisted = storageWritable(storage);
  const report = {
    ok: true,
    mode,
    persisted,
    created: [],
    merged: [],
    unchanged: [], // matched, but the payload held nothing this device lacked
    favouritesAdded: 0,
    ratingsAdded: 0,
    notesAdded: 0,
    settingsUpdated: 0,
    dietChanged: [],
    orderRestored: false,
    recipesAdded: 0,
    savedOrdersAdded: 0,
    activityAdded: 0,
    shoppingAdded: 0,
    otherRestored: 0,
  };

  if (mode === "replace") {
    // Everything under `faves.` goes, bar the keys this module refuses to
    // handle at all — the `spare` ones, which are somebody else's to delete.
    // Note that is NOT every excluded key: cook-mode ticks are excluded from
    // the backup and still wiped here, because "make this device look like the
    // file" cannot mean "and keep the last occupant's half-cooked recipe".
    // Best-effort when the backend can't enumerate: purge the keys we can name
    // from the registry we're about to overwrite.
    const listed = listStoredKeys(storage);
    const doomed = listed.length
      ? listed.filter((k) => !excludedEntry(k)?.spare)
      : // The checklist is deliberately absent from SCOPED_BASE_KEYS (ADR 0067)
        // but a replace still owes it the same wipe as the enumerable path, so
        // it is named here rather than surviving only when storage is blocked.
        [
          PROFILES_KEY,
          ORDER_KEY,
          RECIPES_KEY,
          SHOPPING_KEY, // the device-level key a schema-1 build wrote
          ...readRegistry(storage).profiles.flatMap((p) =>
            [...SCOPED_BASE_KEYS, CHECKLIST_KEY, SAVED_ORDERS_KEY, ACTIVITY_KEY, SHOPPING_KEY].map((b) => scopeKey(p.id, b))
          ),
        ];
    for (const k of doomed) removeKey(storage, k);
  }

  const registry = mode === "replace" ? { v: 1, activeId: null, profiles: [] } : readRegistry(storage);
  const taken = new Set(registry.profiles.map((p) => p.id));

  clean.profiles.forEach((p, i) => {
    const entry = plan.entries[i];
    if (entry.action === "new") {
      const id = uniqueId(p.id, taken);
      registry.profiles.push({ id, name: p.name });
      if (mode === "replace" && (p.active || !registry.activeId)) registry.activeId = id;
      writeProfileStores(storage, id, p);
      report.created.push(p.name);
      report.favouritesAdded += p.favourites.length;
      report.ratingsAdded += Object.keys(p.ratings).length;
      report.notesAdded += Object.keys(p.notes).length;
      report.recipesAdded += Object.keys(p.recipes).length;
      report.savedOrdersAdded += p.savedOrders.length;
      report.activityAdded += p.activity.length;
      report.shoppingAdded += p.shopping.length;
      if (p.settings) report.settingsUpdated += 1;
      return;
    }

    const id = entry.targetId;
    const view = profileView(storage, id);
    let touched = 0;

    const favAdded = createFavourites(view).merge(p.favourites);
    report.favouritesAdded += favAdded;
    touched += favAdded;

    // Ratings: yours win. A score you gave a dish is a judgement, and a restore
    // is not grounds to overwrite the newer one you're living with.
    const mineRatings = sanitiseRatings(parse(view.getItem("faves.ratings.v1")));
    let added = 0;
    for (const [k, v] of Object.entries(p.ratings)) {
      if (mineRatings[k]) continue;
      mineRatings[k] = v;
      added += 1;
    }
    if (added) writeKey(storage, scopeKey(id, "faves.ratings.v1"), JSON.stringify(mineRatings));
    report.ratingsAdded += added;
    touched += added;

    // Notes: yours win, same reasoning as ratings — a note you have since
    // edited or cleared is a judgement, and a restore is not grounds to
    // overwrite it. A recipe with no existing note gets the incoming one.
    const mineNotes = sanitiseNotes(parse(view.getItem("faves.notes.v1")));
    let notesAdded = 0;
    for (const [k, v] of Object.entries(p.notes)) {
      if (mineNotes[k]) continue;
      mineNotes[k] = v;
      notesAdded += 1;
    }
    if (notesAdded) writeKey(storage, scopeKey(id, "faves.notes.v1"), JSON.stringify(mineNotes));
    report.notesAdded += notesAdded;
    touched += notesAdded;

    // Their own recipes (roadmap 510/120): add the ones this person lacks and
    // keep their own where both hold one — yours win, as with ratings and
    // notes, because a recipe you have since changed is a judgement a restore
    // must not overwrite.
    const mineRecipes = sanitiseRecipes(parse(view.getItem(RECIPES_KEY)));
    let recipesAdded = 0;
    for (const [rid, r] of Object.entries(p.recipes)) {
      if (rid in mineRecipes) continue;
      mineRecipes[rid] = r;
      recipesAdded += 1;
    }
    if (recipesAdded) writeKey(storage, scopeKey(id, RECIPES_KEY), JSON.stringify(sortedRecipes(mineRecipes)));
    report.recipesAdded += recipesAdded;
    touched += recipesAdded;

    // Saved orders (Theme 26a): yours win, as with notes — an order of the same
    // name for the same venue is the one you have been living with, and a
    // restore is not grounds to overwrite it. Matched by id first (a re-import
    // of one's own file adds nothing), then by venue + name.
    const mineSaved = sanitiseSavedOrders(parse(view.getItem(SAVED_ORDERS_KEY)));
    const haveSaved = new Set(mineSaved.map((s) => s.id));
    const haveName = new Set(mineSaved.map((s) => `${s.venueId}\n${s.name.toLowerCase()}`));
    let savedAdded = 0;
    for (const s of p.savedOrders) {
      if (haveSaved.has(s.id) || haveName.has(`${s.venueId}\n${s.name.toLowerCase()}`)) continue;
      mineSaved.push(s);
      savedAdded += 1;
    }
    if (savedAdded) writeKey(storage, scopeKey(id, SAVED_ORDERS_KEY), JSON.stringify(sanitiseSavedOrders(mineSaved)));
    report.savedOrdersAdded += savedAdded;
    touched += savedAdded;

    // The shopping list (250/120): add the lines this person lacks, after their
    // own, and keep theirs where both hold one — yours win, as with notes, since
    // a line you have ticked or re-scaled is the one you are shopping from.
    const mineShopping = sanitiseShopping(parse(view.getItem(SHOPPING_KEY)));
    const haveLines = new Set(mineShopping.map(shoppingLineKey));
    const newLines = p.shopping.filter((l) => !haveLines.has(shoppingLineKey(l)));
    if (newLines.length) writeKey(storage, scopeKey(id, SHOPPING_KEY), JSON.stringify(sanitiseShopping([...mineShopping, ...newLines])));
    report.shoppingAdded += newLines.length;
    touched += newLines.length;

    // The activity log (Theme 32a): the union, in time order, newest 500 kept.
    // Nothing "wins" — an entry is a fact that happened, not a judgement — and
    // an entry already here (a re-import of one's own file) is not added twice.
    const mineActivity = sanitiseActivity(parse(view.getItem(ACTIVITY_KEY)));
    const { merged: mergedActivity, added: activityAdded } = mergeActivity(mineActivity, p.activity);
    if (activityAdded) writeKey(storage, scopeKey(id, ACTIVITY_KEY), JSON.stringify(mergedActivity));
    report.activityAdded += activityAdded;
    touched += activityAdded;

    if (isObj(p.settings)) {
      const patch = {};
      for (const f of MERGE_SETTINGS_FIELDS) {
        if (f in p.settings) patch[f] = p.settings[f];
      }
      // Halal / Kosher (ADR 0140) switch warnings ON, so merging a file into a
      // profile UNIONS them rather than letting the file's list replace this
      // device's — the same direction sync-merge.js takes, and the reason
      // `diet` is never overwritten quietly. Replace mode never reaches here.
      if ("foodPrefs" in p.settings) {
        const have = createSettings(view).raw().foodPrefs;
        patch.foodPrefs = sanitiseFoodPrefs([...have, ...(Array.isArray(p.settings.foodPrefs) ? p.settings.foodPrefs : [])]);
      }
      if (entry.diet) {
        const { existing, incoming, choice } = entry.diet;
        if (choice === "incoming") patch.diet = incoming;
        else if (choice === "combine") {
          patch.diet = {
            dietary: [...new Set([...existing.dietary, ...incoming.dietary])],
            avoid: [...new Set([...existing.avoid, ...incoming.avoid])],
          };
        }
        if (choice !== "keep") report.dietChanged.push(entry.targetName);
      } else if (isObj(p.settings.diet)) {
        patch.diet = sanitiseDiet(p.settings.diet); // identical to ours; a no-op write
      }
      if (Object.keys(patch).length) {
        const store = createSettings(view);
        // Compared before and after, not merely "we wrote something": a
        // re-import of the same file must be able to say nothing changed
        // rather than claim an update it didn't make.
        const before = JSON.stringify(store.get());
        store.set(patch);
        if (JSON.stringify(store.get()) !== before) {
          report.settingsUpdated += 1;
          touched += 1;
        }
      }
    }
    if (touched) report.merged.push(entry.targetName);
    else report.unchanged.push(entry.targetName);
  });

  if (!registry.profiles.length) registry.profiles.push({ id: mintId(), name: "Me" });
  if (!registry.profiles.some((p) => p.id === registry.activeId)) registry.activeId = registry.profiles[0].id;
  writeKey(storage, PROFILES_KEY, JSON.stringify(sanitiseRegistry(registry)));

  if (plan.orderRestores) {
    const base = mode === "replace" ? [] : sanitiseOrderLines(parse(storage.getItem(ORDER_KEY)) ?? []);
    writeKey(storage, ORDER_KEY, JSON.stringify(mergeItems(base, clean.order)));
    report.orderRestored = true;
  }

  for (const [k, v] of Object.entries(clean.other)) {
    // Merge never clobbers a store we don't understand well enough to merge.
    if (mode === "merge" && storage.getItem(k) != null) continue;
    if (writeKey(storage, k, v)) report.otherRestored += 1;
  }

  return report;
}

// --- "Delete everything" (roadmap 180/010, ADR 0167) -------------------------

/**
 * The only keys a Delete-everything leaves, each a fact about this DEVICE or
 * BROWSER rather than anything a person put in:
 *   • the sync pairing — the code is how the deletion REACHES the other devices
 *     and what keeps this one in step afterwards; turning sync off is its own
 *     control, and deleting data must not silently sign a device out;
 *   • the storage-layout stamp — wiping it would make the next load read an
 *     empty store as the oldest layout and run the upgrade chain over nothing;
 *   • the "already asked to keep the data" flag and the location-ask promise,
 *     both answers this BROWSER gave (personal-data.js EXCLUDED explains each).
 * Everything else under `faves.` is deleted — including any key a later build
 * adds and nobody classified. That is the direction this list fails in on
 * purpose: a store forgotten here is deleted, never kept, and
 * tests/erase.test.js fails until the new store is named and its fate decided.
 * (The replace import's `spare` list is NOT this one: it spares the sync log,
 * the upgrade snapshot and the Near-me origin as well, which a deletion must
 * not — the log names hearts, the snapshot is a whole second copy of the data.)
 */
export const ERASE_KEEPS = Object.freeze(["faves.sync.v1", SCHEMA_KEY, PERSIST_ASKED_KEY, CONSENT_KEY]);


/**
 * Delete every personal store on this device, every person's, and the profiles
 * themselves (the device goes back to a single empty "Me"). Returns
 * `{ ok, removed }`; never throws. Refused whole, before the first removal, in
 * a tab whose build is behind storage — the same refusal an import gives.
 *
 * Enumerates real storage rather than walking the registry, so a person
 * already gone from the registry (and any key an older build left) goes too.
 * Where storage cannot enumerate (the in-memory shim) it removes what it can
 * name — the same best-effort `applyPersonalData` documents for a replace.
 *
 * The sync pairing stays, scrubbed of the one thing in it that is data: an
 * open "add these hearts?" question carries heart NAMES. sync.js records the
 * deletion itself (`sync.eraseEverywhere`) — this function is storage only.
 */
export function eraseEverything(storage) {
  if (storageAhead(storage)) {
    return { ok: false, error: "Faves was updated in another tab. Reload this page, then try again." };
  }
  const keeps = new Set(ERASE_KEEPS);
  const listed = listStoredKeys(storage);
  const doomed = listed.length
    ? listed.filter((k) => !keeps.has(k))
    : [
        // Every excluded store but the ones a deletion keeps (the sync log, the
        // sync base, cook ticks and timers, the upgrade snapshot…), then the
        // stores the backup carries by name.
        ...Object.keys(EXCLUDED).filter((k) => !keeps.has(k)),
        PROFILES_KEY,
        ORDER_KEY,
        SHOPPING_KEY, // the device-level key a schema-1 build wrote (250/120)
        RECIPES_KEY,
        ...readRegistry(storage).profiles.flatMap((p) =>
          [...SCOPED_BASE_KEYS, CHECKLIST_KEY, SAVED_ORDERS_KEY, ACTIVITY_KEY, SHOPPING_KEY].map((b) => scopeKey(p.id, b))
        ),
      ];
  for (const k of doomed) removeKey(storage, k);
  try {
    const cfg = JSON.parse(storage.getItem("faves.sync.v1") || "null");
    if (cfg && typeof cfg === "object" && "ask" in cfg) {
      const { ask: _ask, ...rest } = cfg;
      storage.setItem("faves.sync.v1", JSON.stringify(rest));
    }
  } catch {
    /* an unreadable config holds no question to scrub */
  }
  return { ok: true, removed: doomed.length };
}
