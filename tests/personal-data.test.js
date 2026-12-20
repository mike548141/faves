// Unit tests for the personal-layer collector (site/js/personal-data.js) —
// what a data export actually contains. Storage is faked; pure otherwise.
// Run: `node --test`.
//
// The load-bearing property under test is COMPLETENESS: an export that
// quietly held one profile's data, or dropped a store added after this module
// was written, would look like a backup and not be one.

import { test } from "node:test";
import assert from "node:assert/strict";
import { PROFILES_KEY, scopeKey } from "../site/js/profiles.js";
import { CHECKLIST_KEY } from "../site/js/checklist.js";
import { NOTES_KEY, MAX_NOTE } from "../site/js/notes.js";
import { SYNC_KEY, SYNC_BASE_KEY } from "../site/js/sync.js";
import { CONSENT_KEY } from "../site/js/geo-consent.js";
import { mergePersonal } from "../site/js/sync-merge.js";
import { readFileSync } from "node:fs";
import {
  FORMAT,
  USER_SCHEMA,
  ORDER_KEY,
  STORE_SCHEMA,
  upgradePersonalData,
  applyPersonalData,
  collectPersonalData,
  decisionKey,
  listStoredKeys,
  parsePersonalData,
  personalDataFilename,
  personalDataJson,
  planImport,
  summarisePersonalData,
} from "../site/js/personal-data.js";

/** Fake storage with the enumeration surface (`length`/`key`) that the real
 *  localStorage has — `enumerable: false` mimics the in-memory shim
 *  `safeStorage()` degrades to when a browser blocks storage. */
function fakeStorage(initial = {}, { enumerable = true } = {}) {
  const m = new Map(Object.entries(initial));
  const s = {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
  if (enumerable) {
    Object.defineProperty(s, "length", { get: () => m.size });
    s.key = (i) => [...m.keys()][i] ?? null;
  }
  return s;
}

const AT = "2026-08-08T04:05:06.000Z";

function seeded() {
  return fakeStorage({
    [PROFILES_KEY]: JSON.stringify({
      v: 1,
      activeId: "p2",
      profiles: [
        { id: "default", name: "Me" },
        { id: "p2", name: "Sam" },
      ],
    }),
    [scopeKey("default", "faves.favourites.v1")]: JSON.stringify([
      { type: "venue", venueId: "kk-malaysian", venueName: "KK Malaysian" },
    ]),
    [scopeKey("default", "faves.ratings.v1")]: JSON.stringify({ "v:kk-malaysian": 5 }),
    [scopeKey("default", "faves.settings.v1")]: JSON.stringify({ lang: "mi", farKm: 20 }),
    [scopeKey("p2", "faves.favourites.v1")]: JSON.stringify([
      { type: "dish", venueId: "kk-malaysian", name: "Roti Canai" },
      { type: "venue", venueId: "gold-lining-cafe", venueName: "Gold Lining Cafe" },
    ]),
    [scopeKey("p2", "faves.ratings.v1")]: JSON.stringify({
      "d:kk-malaysian Roti Canai": 4,
      "v:gold-lining-cafe": 3,
    }),
    [scopeKey("p2", NOTES_KEY)]: JSON.stringify({ "cook-at-home gingernut": "less sugar, better" }),
    [ORDER_KEY]: JSON.stringify([
      { venueId: "kk-malaysian", venueName: "KK Malaysian", name: "Roti Canai", price: 8.5, qty: 2 },
    ]),
  });
}

// --- completeness -----------------------------------------------------

test("collects every profile, not just the active one", () => {
  const data = collectPersonalData(seeded(), { exportedAt: AT });
  assert.deepEqual(
    data.profiles.map((p) => p.name),
    ["Me", "Sam"]
  );
  // The active profile is marked, but both carry their own data.
  assert.deepEqual(
    data.profiles.map((p) => p.active),
    [false, true]
  );
  assert.equal(data.profiles[0].favourites.length, 1);
  assert.equal(data.profiles[1].favourites.length, 2);
  assert.equal(data.profiles[1].ratings["d:kk-malaysian Roti Canai"], 4);
  assert.equal(data.profiles[0].notes, null); // Me never wrote a note — nothing stored
  assert.equal(data.profiles[1].notes["cook-at-home gingernut"], "less sugar, better");
});

test("per-profile stores land on readable field names", () => {
  const data = collectPersonalData(seeded(), { exportedAt: AT });
  assert.deepEqual(Object.keys(data.profiles[0]).sort(), [
    "active",
    "favourites",
    "id",
    "name",
    "notes",
    "ratings",
    "recipes",
    "savedOrders",
    "settings",
    "shopping",
  ]);
  assert.deepEqual(data.profiles[0].settings, { lang: "mi", farKm: 20 });
  assert.deepEqual(data.profiles[0].savedOrders, [], "no saved orders is an empty list, never null (26b)");
  assert.deepEqual(data.profiles[0].shopping, [], "no shopping list is an empty list, never null (250/120)");
  assert.deepEqual(data.profiles[0].recipes, {}, "no recipes is an empty cookbook, never null");
});

test("carries the device-shared order tally", () => {
  const data = collectPersonalData(seeded(), { exportedAt: AT });
  assert.equal(data.order.length, 1);
  assert.equal(data.order[0].name, "Roti Canai");
});

test("sweeps up an unknown faves.* store so a new feature can't be silently dropped", () => {
  const storage = seeded();
  storage.setItem("faves.pantry.v1", JSON.stringify([{ name: "Ginger Crunch" }]));
  const data = collectPersonalData(storage, { exportedAt: AT });
  assert.equal(data.other["faves.pantry.v1"], JSON.stringify([{ name: "Ginger Crunch" }]));
});

test("no unknown stores means no empty `other` key", () => {
  assert.equal("other" in collectPersonalData(seeded(), { exportedAt: AT }), false);
});

test("ignores keys outside the faves. namespace", () => {
  const storage = seeded();
  storage.setItem("someone-elses.thing", "nope");
  const data = collectPersonalData(storage, { exportedAt: AT });
  assert.equal("other" in data, false);
});

// --- envelope + honesty ------------------------------------------------

test("stamps the format marker, version and export time", () => {
  const data = collectPersonalData(seeded(), { exportedAt: AT });
  assert.equal(data.format, FORMAT);
  assert.equal(data.v, USER_SCHEMA);
  assert.equal(data.exportedAt, AT);
});

test("names what it deliberately left out", () => {
  const data = collectPersonalData(seeded(), { exportedAt: AT });
  assert.match(data.excluded["faves.origin.v1"], /Near me/);
});

test("the Near-me origin is never collected even if it is in this storage", () => {
  const storage = seeded();
  storage.setItem("faves.origin.v1", JSON.stringify({ lat: -41.2, lng: 174.8 }));
  const json = personalDataJson(collectPersonalData(storage, { exportedAt: AT }));
  assert.equal(json.includes("174.8"), false);
  assert.equal(json.includes('"other"'), false);
});

// --- resilience --------------------------------------------------------

test("an empty store still exports a valid, usable file", () => {
  const data = collectPersonalData(fakeStorage(), { exportedAt: AT });
  assert.equal(data.profiles.length, 1); // the default profile the app guarantees
  assert.equal(data.profiles[0].favourites, null); // nothing stored yet, honestly null
  assert.deepEqual(data.order, []);
});

test("a corrupt value is reported as absent rather than throwing", () => {
  const storage = seeded();
  storage.setItem(scopeKey("p2", "faves.favourites.v1"), "{not json");
  storage.setItem(ORDER_KEY, "also not json");
  const data = collectPersonalData(storage, { exportedAt: AT });
  assert.equal(data.profiles[1].favourites, null);
  assert.deepEqual(data.order, []);
});

test("a corrupt registry falls back to the default profile", () => {
  const data = collectPersonalData(fakeStorage({ [PROFILES_KEY]: "{{{" }), { exportedAt: AT });
  assert.equal(data.profiles.length, 1);
  assert.equal(data.profiles[0].active, true);
});

test("listStoredKeys returns [] when the backend cannot enumerate", () => {
  const blocked = fakeStorage({ "faves.order.v1": "[]" }, { enumerable: false });
  assert.deepEqual(listStoredKeys(blocked), []);
  // …and collecting still works, just without the unknown-store sweep.
  assert.equal("other" in collectPersonalData(blocked, { exportedAt: AT }), false);
});

// --- summary + filename ------------------------------------------------

test("summary counts across all profiles", () => {
  const s = summarisePersonalData(collectPersonalData(seeded(), { exportedAt: AT }));
  assert.deepEqual(s, { profiles: 2, favourites: 3, ratings: 3, notes: 1, orderItems: 1, savedOrders: 0, activity: 0, recipes: 0 });
});

test("summary tolerates a corrupt/empty shape", () => {
  assert.deepEqual(summarisePersonalData({}), {
    profiles: 0,
    favourites: 0,
    ratings: 0,
    notes: 0,
    orderItems: 0,
    savedOrders: 0,
    activity: 0,
    recipes: 0,
  });
  assert.deepEqual(summarisePersonalData({ profiles: [{ favourites: "nope", ratings: 7 }] }), {
    profiles: 1,
    favourites: 0,
    ratings: 0,
    notes: 0,
    orderItems: 0,
    savedOrders: 0,
    activity: 0,
    recipes: 0,
  });
});

test("filename is dated from the export time", () => {
  assert.equal(personalDataFilename(AT), "faves-data-2026-08-08.json");
});

test("filename falls back rather than emitting `undefined`", () => {
  assert.equal(personalDataFilename(undefined), "faves-data.json");
  assert.equal(personalDataFilename("rubbish"), "faves-data.json");
});

test("the file is pretty-printed and round-trips", () => {
  const data = collectPersonalData(seeded(), { exportedAt: AT });
  const json = personalDataJson(data);
  assert.match(json, /\n {2}"format"/); // indented, not one line
  assert.equal(json.endsWith("\n"), true);
  assert.deepEqual(JSON.parse(json), data);
});

// =========================================================================
// APPLY — the import seam (Theme 12b, ADR 0030)
// =========================================================================
// The load-bearing properties here are the three safety rules: merge never
// destroys, a name collision is a question rather than a guess, and an
// allergen difference cannot be resolved without someone choosing.

const FAV_KEY = "faves.favourites.v1";
const RAT_KEY = "faves.ratings.v1";
const SET_KEY = "faves.settings.v1";

const read = (s, k) => JSON.parse(s.getItem(k) || "null");

/** A device with two people, one of whom flags shellfish. */
function device() {
  return fakeStorage({
    [PROFILES_KEY]: JSON.stringify({
      v: 1,
      activeId: "default",
      profiles: [
        { id: "default", name: "Me" },
        { id: "pZ", name: "Sam" },
      ],
    }),
    [scopeKey("default", FAV_KEY)]: JSON.stringify([
      { type: "venue", venueId: "gold-lining-cafe", venueName: "Gold Lining Cafe" },
    ]),
    [scopeKey("default", SET_KEY)]: JSON.stringify({
      farKm: 40,
      diet: { dietary: [], avoid: ["contains-shellfish"] },
    }),
    [scopeKey("default", RAT_KEY)]: JSON.stringify({ "v:gold-lining-cafe": 2 }),
    [scopeKey("default", NOTES_KEY)]: JSON.stringify({ "cook-at-home gingernut": "less sugar" }),
  });
}

/** A file exported from a *different* device: same id for "Me", a different
 *  id for a person who also happens to be called Sam. */
function file(overrides = {}) {
  return {
    format: FORMAT,
    v: USER_SCHEMA,
    exportedAt: AT,
    profiles: [
      {
        id: "default",
        name: "Me",
        active: true,
        favourites: [{ type: "dish", venueId: "kk-malaysian", venueName: "KK Malaysian", name: "Roti Canai" }],
        ratings: { "v:gold-lining-cafe": 5, "d:kk-malaysian Roti Canai": 4 },
        notes: { "cook-at-home gingernut": "more butter", "cook-at-home pavlova": "double it" },
        settings: {
          farKm: 15,
          lang: "mi",
          units: "imperial",
          currency: "GBP",
          diet: { dietary: ["gf"], avoid: ["contains-nuts"] },
        },
      },
      {
        id: "p-other-device",
        name: "Sam",
        favourites: [{ type: "venue", venueId: "kk-malaysian", venueName: "KK Malaysian" }],
        ratings: {},
        notes: { "cook-at-home pavlova": "Sam's note" },
        settings: null,
      },
    ],
    order: [],
    ...overrides,
  };
}

const keyFor = (data, i) => decisionKey(data.profiles[i], i);

// --- validation ----------------------------------------------------------

test("parse accepts what collect produced — the round trip is the contract", () => {
  const data = collectPersonalData(seeded(), { exportedAt: AT });
  const r = parsePersonalData(personalDataJson(data));
  assert.equal(r.ok, true);
  assert.deepEqual(r.data.profiles.map((p) => p.name), ["Me", "Sam"]);
  assert.equal(r.data.exportedAt, AT);
});

test("malformed input is refused with a message worth showing", () => {
  const cases = [
    ["", /empty/],
    ["   ", /empty/],
    ["{not json", /valid JSON/],
    ["[1,2,3]", /Faves data file/],
    [JSON.stringify({ format: "someone.else", v: 1, profiles: [] }), /wasn’t made by Faves/],
    [JSON.stringify({ v: "one", profiles: [] }), /no format version/],
    [JSON.stringify({ v: 99, profiles: [] }), /newer version/],
    // Flipped 2026-09-30 (roadmap 510/010, ADR 0146): an OLDER file is upgraded,
    // not refused with "can no longer read". This one now gets past the version
    // gate and fails on what it actually lacks.
    [JSON.stringify({ v: 0, profiles: [] }), /no people/],
    // …and a store this build knows, written in a newer shape, is refused.
    [JSON.stringify({ v: 1, stores: { favourites: 99 }, profiles: [{ id: "x", name: "A" }] }), /newer version/],
    [JSON.stringify({ v: 1 }), /no people/],
    [JSON.stringify({ v: 1, profiles: [{ id: "x" }] }), /no people/], // nameless ⇒ unusable
  ];
  for (const [input, re] of cases) {
    const r = parsePersonalData(input);
    assert.equal(r.ok, false, `should have failed: ${input}`);
    assert.match(r.error, re);
  }
});

test("a hostile payload is clipped, clamped and deduped before it can be stored", () => {
  const r = parsePersonalData({
    v: 1,
    profiles: [
      {
        id: "x".repeat(500),
        name: "  Sam   the   Second  ",
        favourites: [
          { type: "venue", venueId: "kk" },
          { type: "venue", venueId: "kk" }, // duplicate
          { type: "dish", venueId: "kk" }, // nameless dish
          { type: "wat", venueId: "kk" }, // unknown type
          "nope",
          { type: "dish", venueId: "kk", name: "z".repeat(400) },
        ],
        ratings: { "v:kk": 99, "d:kk bad": -1, "": 3 },
        notes: { "cook-at-home kk": "  spaced   note  ", "": "no key", empty: "   ", over: "z".repeat(400) },
        settings: { farKm: 9999 },
      },
    ],
    other: { "faves.origin.v1": '{"lat":-41}', "evil.key": "x", "faves.pantry.v1": "[]" },
  });
  assert.equal(r.ok, true);
  const p = r.data.profiles[0];
  assert.equal(p.id.length, 64);
  assert.equal(p.name, "Sam the Second");
  assert.deepEqual(p.favourites.map((f) => f.type), ["venue", "dish"]);
  assert.equal(p.favourites[1].name.length, 200);
  assert.deepEqual(p.ratings, { "v:kk": 5 }); // clamped to MAX, junk dropped
  // Notes: whitespace normalised, empty/nameless/blank entries dropped, an
  // over-length one capped rather than refused.
  assert.deepEqual(Object.keys(p.notes).sort(), ["cook-at-home kk", "over"]);
  assert.equal(p.notes["cook-at-home kk"], "spaced note");
  assert.equal(p.notes.over.length, MAX_NOTE);
  // The Near-me origin is never re-imported, and non-faves keys never land.
  assert.deepEqual(Object.keys(r.data.other), ["faves.pantry.v1"]);
});

// --- planning ------------------------------------------------------------

test("plan asks before guessing: a same-name/different-id profile blocks", () => {
  const data = file();
  const plan = planImport(device(), data);
  assert.equal(plan.ok, true);
  const [me, sam] = plan.entries;
  assert.equal(me.match, "id"); // same id ⇒ the same person's other device
  assert.equal(me.action, "merge");
  assert.equal(sam.match, "name");
  assert.equal(sam.collides, true);
  assert.equal(sam.action, "undecided");
  assert.match(plan.blocking.join(" "), /same person/);
});

test("answering the collision unblocks it, either way", () => {
  const data = file();
  const k = keyFor(data, 1);
  const asNew = planImport(device(), data, { decisions: { [k]: { target: "new" } } });
  assert.equal(asNew.entries[1].action, "new");
  const merged = planImport(device(), data, { decisions: { [k]: { target: "pZ" } } });
  assert.equal(merged.entries[1].action, "merge");
  assert.equal(merged.entries[1].targetName, "Sam");
});

test("a differing allergen preference is surfaced, not resolved", () => {
  const plan = planImport(device(), file());
  const diet = plan.entries[0].diet;
  assert.deepEqual(diet.existing, { dietary: [], avoid: ["contains-shellfish"] });
  assert.deepEqual(diet.incoming, { dietary: ["gf"], avoid: ["contains-nuts"] });
  assert.equal(diet.choice, null);
  assert.match(plan.blocking.join(" "), /food preferences/);
});

test("identical preferences ask nothing", () => {
  const data = file();
  data.profiles[0].settings.diet = { dietary: [], avoid: ["contains-shellfish"] };
  const plan = planImport(device(), data, { decisions: { [keyFor(data, 1)]: { target: "new" } } });
  assert.equal(plan.entries[0].diet, null);
  assert.deepEqual(plan.blocking, []);
});

test("a payload with no diet at all never touches the existing one", () => {
  const data = file();
  delete data.profiles[0].settings.diet;
  const store = device();
  const plan = planImport(store, data, { decisions: { [keyFor(data, 1)]: { target: "new" } } });
  assert.equal(plan.entries[0].diet, null);
  assert.deepEqual(plan.blocking, []);
  applyPersonalData(store, data, { decisions: { [keyFor(data, 1)]: { target: "new" } } });
  assert.deepEqual(read(store, scopeKey("default", SET_KEY)).diet, {
    dietary: [],
    avoid: ["contains-shellfish"],
  });
});

test("replace has nothing to collide with, so it asks nothing", () => {
  const plan = planImport(device(), file(), { mode: "replace" });
  assert.deepEqual(plan.blocking, []);
  assert.deepEqual(plan.entries.map((e) => e.action), ["new", "new"]);
});

test("totals describe the payload, for the preview shown before anything happens", () => {
  const plan = planImport(device(), file());
  assert.deepEqual(plan.totals, {
    profiles: 2,
    favourites: 2,
    ratings: 2,
    notes: 3,
    orderItems: 0,
    savedOrders: 0,
    recipes: 0,
    savedOrders: 0,
    activity: 0,
    shopping: 0,
    otherStores: 0,
  });
  assert.equal(plan.exportedAt, AT);
});

// --- applying: merge -----------------------------------------------------

function applied(decisions, mode = "merge") {
  const store = device();
  const data = file();
  const named = Object.fromEntries(
    Object.entries(decisions).map(([i, d]) => [keyFor(data, Number(i)), d])
  );
  const report = applyPersonalData(store, data, { mode, decisions: named });
  return { store, report };
}

test("apply refuses while a question is unanswered — it never guesses", () => {
  const { report } = applied({});
  assert.equal(report.ok, false);
  assert.match(report.error, /choices are still needed/);
  assert.ok(report.blocking.length >= 2);
});

test("merge unions hearts and never drops an existing one", () => {
  const { store, report } = applied({ 0: { diet: "keep" }, 1: { target: "pZ" } });
  assert.equal(report.ok, true);
  const mine = read(store, scopeKey("default", FAV_KEY));
  assert.deepEqual(mine.map((f) => f.venueId), ["gold-lining-cafe", "kk-malaysian"]);
  assert.equal(report.favouritesAdded, 2);
});

test("merging the same file twice adds nothing the second time", () => {
  const store = device();
  const data = file();
  const decisions = { [keyFor(data, 0)]: { diet: "keep" }, [keyFor(data, 1)]: { target: "pZ" } };
  const first = applyPersonalData(store, data, { decisions });
  const second = applyPersonalData(store, data, { decisions });
  assert.equal(first.favouritesAdded, 2);
  assert.equal(second.favouritesAdded, 0);
  assert.equal(second.ratingsAdded, 0);
});

test("your own rating wins over the file's for the same thing", () => {
  const { store, report } = applied({ 0: { diet: "keep" }, 1: { target: "pZ" } });
  const r = read(store, scopeKey("default", RAT_KEY));
  assert.equal(r["v:gold-lining-cafe"], 2); // ours, not the file's 5
  // The file's key is in NAME form (it came from a pre-ADR-0051 build); it
  // lands under the id form this device keys by.
  assert.equal(r["d:kk-malaysian roti-canai"], 4); // theirs, we had none
  assert.equal(report.ratingsAdded, 1);
});

// Notes follow the SAME "yours win" rule as ratings (ADR 0131) — a note is a
// judgement about your own cooking, and a restore is not grounds to overwrite
// one you have since edited.
test("your own note wins over the file's for the same recipe; a recipe with none gets the file's", () => {
  const { store, report } = applied({ 0: { diet: "keep" }, 1: { target: "pZ" } });
  const n = read(store, scopeKey("default", NOTES_KEY));
  assert.equal(n["cook-at-home gingernut"], "less sugar"); // ours, not the file's "more butter"
  assert.equal(n["cook-at-home pavlova"], "double it"); // theirs — we had none
  // Sam's own note merges into pZ (the existing "Sam") the same way.
  assert.deepEqual(read(store, scopeKey("pZ", NOTES_KEY)), { "cook-at-home pavlova": "Sam's note" });
  // "Me"'s "pavlova" note + Sam's one note — the "gingernut" one is skipped.
  assert.equal(report.notesAdded, 2);
});

test("“keep” leaves the allergen flags exactly as they were", () => {
  const { store, report } = applied({ 0: { diet: "keep" }, 1: { target: "pZ" } });
  const s = read(store, scopeKey("default", SET_KEY));
  assert.deepEqual(s.diet, { dietary: [], avoid: ["contains-shellfish"] });
  assert.deepEqual(report.dietChanged, []);
  // …while the non-safety preferences do follow the file.
  assert.equal(s.farKm, 15);
  assert.equal(s.lang, "mi");
});

// units (ADR 0029) and currency (ADR 0045) landed after the merge patch's
// field whitelist was written, and were never added to it — so a MERGE import
// silently dropped them while a brand-new-profile import (which writes the
// whole settings object) carried them fine, hiding the bug.
test("a merge import restores units and currency too, not just favBoostKm/farKm/lang/mapsApp", () => {
  const { store } = applied({ 0: { diet: "keep" }, 1: { target: "pZ" } });
  const s = read(store, scopeKey("default", SET_KEY));
  assert.equal(s.units, "imperial");
  assert.equal(s.currency, "GBP");
});

test("“incoming” takes the file's preferences wholesale", () => {
  const { store, report } = applied({ 0: { diet: "incoming" }, 1: { target: "pZ" } });
  assert.deepEqual(read(store, scopeKey("default", SET_KEY)).diet, {
    dietary: ["gf"],
    avoid: ["contains-nuts"],
  });
  assert.deepEqual(report.dietChanged, ["Me"]);
});

test("“combine” keeps both sets of allergens flagged", () => {
  const { store } = applied({ 0: { diet: "combine" }, 1: { target: "pZ" } });
  assert.deepEqual(read(store, scopeKey("default", SET_KEY)).diet, {
    dietary: ["gf"],
    avoid: ["contains-shellfish", "contains-nuts"],
  });
});

test("“import as a new person” leaves the existing namesake untouched", () => {
  const { store, report } = applied({ 0: { diet: "keep" }, 1: { target: "new" } });
  const reg = read(store, PROFILES_KEY);
  assert.equal(reg.profiles.length, 3);
  assert.deepEqual(reg.profiles.map((p) => p.name), ["Me", "Sam", "Sam"]);
  assert.equal(reg.activeId, "default"); // an import never yanks you to someone else
  assert.deepEqual(report.created, ["Sam"]);
  // The new profile got its own scoped bucket, and the old Sam's is untouched.
  assert.equal(read(store, scopeKey("p-other-device", FAV_KEY)).length, 1);
  assert.equal(store.getItem(scopeKey("pZ", FAV_KEY)), null);
  // Notes travel with a brand-new profile too, same as favourites/ratings.
  assert.deepEqual(read(store, scopeKey("p-other-device", NOTES_KEY)), {
    "cook-at-home pavlova": "Sam's note",
  });
  // 2 = Sam's one note (new profile) + "Me"'s "pavlova" note, which this
  // device had none of yet (the "gingernut" one is skipped — yours wins).
  assert.equal(report.notesAdded, 2);
});

// The `default` id is deterministic on every device (profiles.js), so a file
// from someone *else's* phone collides on it by construction. Acting on the id
// alone would silently merge two people — including their allergen settings.
test("a matching id with a different name is a question, not a match", () => {
  const data = file();
  data.profiles[1].id = "default"; // the id the device's own "Me" carries
  data.profiles[1].name = "Ari";
  const plan = planImport(device(), data);
  const ari = plan.entries[1];
  assert.equal(ari.match, "id");
  assert.equal(ari.collides, true);
  assert.equal(ari.action, "undecided");
  assert.equal(ari.candidateName, "Me");
  assert.match(plan.blocking.join(" "), /Is “Ari” the same person as “Me”/);
});

test("choosing “new” for an id-colliding profile mints it a fresh id", () => {
  const store = device();
  const data = file();
  data.profiles[1].id = "default";
  data.profiles[1].name = "Ari";
  const r = applyPersonalData(store, data, {
    decisions: { [keyFor(data, 0)]: { diet: "keep" }, [keyFor(data, 1)]: { target: "new" } },
  });
  assert.equal(r.ok, true);
  const reg = read(store, PROFILES_KEY);
  assert.deepEqual(reg.profiles.map((p) => p.name).sort(), ["Ari", "Me", "Sam"]);
  // "Me" keeps `default`; Ari got a minted id, so neither overwrote the other.
  assert.equal(reg.profiles.find((p) => p.id === "default").name, "Me");
  assert.notEqual(reg.profiles.find((p) => p.name === "Ari").id, "default");
});

test("same id AND same name is the one case that merges without asking", () => {
  const data = file();
  const plan = planImport(device(), data, { decisions: { [keyFor(data, 1)]: { target: "new" } } });
  assert.equal(plan.entries[0].collides, false);
  assert.equal(plan.entries[0].action, "merge");
});

// --- applying: replace ---------------------------------------------------

test("replace makes the device look like the payload and drops the rest", () => {
  const { store, report } = applied({}, "replace");
  assert.equal(report.ok, true);
  const reg = read(store, PROFILES_KEY);
  assert.deepEqual(reg.profiles.map((p) => p.name), ["Me", "Sam"]);
  assert.equal(reg.activeId, reg.profiles[0].id); // the payload's active person
  // The device's own hearts and its shellfish flag are gone — that is the deal.
  assert.deepEqual(read(store, scopeKey("default", FAV_KEY)).map((f) => f.name), ["Roti Canai"]);
  assert.deepEqual(read(store, scopeKey("default", SET_KEY)).diet, {
    dietary: ["gf"],
    avoid: ["contains-nuts"],
  });
  assert.equal(store.getItem(scopeKey("pZ", FAV_KEY)), null);
});

test("replace never removes a key outside the faves namespace", () => {
  const store = device();
  store.setItem("someone-elses.thing", "keep me");
  applyPersonalData(store, file(), { mode: "replace" });
  assert.equal(store.getItem("someone-elses.thing"), "keep me");
});

test("an unknown mode is refused rather than silently treated as merge", () => {
  const r = applyPersonalData(device(), file(), { mode: "wipe" });
  assert.equal(r.ok, false);
  assert.match(r.error, /Unknown import mode/);
});

// --- the order tally -----------------------------------------------------

test("a restore won't bulk up an order you're in the middle of", () => {
  const store = device();
  store.setItem(
    ORDER_KEY,
    JSON.stringify([{ venueId: "kk-malaysian", venueName: "KK Malaysian", name: "Roti Canai", qty: 1 }])
  );
  const data = file({
    order: [{ venueId: "kk-malaysian", venueName: "KK Malaysian", name: "Roti Canai", qty: 4 }],
  });
  const decisions = { [keyFor(data, 0)]: { diet: "keep" }, [keyFor(data, 1)]: { target: "new" } };
  const r = applyPersonalData(store, data, { decisions });
  assert.equal(r.orderRestored, false);
  assert.equal(read(store, ORDER_KEY)[0].qty, 1);
});

test("…but it does restore the tally onto a device with no order running", () => {
  const store = device();
  const data = file({
    order: [{ venueId: "kk-malaysian", venueName: "KK Malaysian", name: "Roti Canai", qty: 4 }],
  });
  const decisions = { [keyFor(data, 0)]: { diet: "keep" }, [keyFor(data, 1)]: { target: "new" } };
  const r = applyPersonalData(store, data, { decisions });
  assert.equal(r.orderRestored, true);
  assert.equal(read(store, ORDER_KEY)[0].qty, 4);
});

// --- dish ids (ADR 0051) --------------------------------------------------

// `fixture-venue`, not `sprig-and-fern`: the latter is a RETIRED id — renames.js
// maps it to `sprig-and-fern-tawa`, and the five taverns are separate records
// now. A retired-but-live id in a synthetic fixture reads as a real venue to
// the next session, and these paths would start exercising the rename table the
// day one of them grew a migration. The `fixture-` prefix is reserved for tests
// and can never be a real venue id. The two Cheeseburgers stay — the price
// collision they encode is the real one this feature was built for.
test("an order line's dish id survives the export/import round trip", () => {
  // Without it, a restored order re-merges a $28 Cheeseburger and a $21 Gold
  // Card one into a single line at the wrong price.
  const store = device();
  const data = file({
    order: [
      { venueId: "fixture-venue", venueName: "Fixture Venue", name: "Cheeseburger", dishId: "cheeseburger", price: 28, qty: 1 },
      { venueId: "fixture-venue", venueName: "Fixture Venue", name: "Cheeseburger", dishId: "cheeseburger-gold-card", price: 21, qty: 1 },
    ],
  });
  const decisions = { [keyFor(data, 0)]: { diet: "keep" }, [keyFor(data, 1)]: { target: "new" } };
  applyPersonalData(store, data, { decisions });
  const lines = read(store, ORDER_KEY);
  assert.equal(lines.length, 2);
  assert.deepEqual(lines.map((l) => l.dishId), ["cheeseburger", "cheeseburger-gold-card"]);
  assert.equal(lines.reduce((s, l) => s + l.price * l.qty, 0), 49);
});

test("an order line's note and currency survive the round trip — two lines differing only by note stay two", () => {
  // The note is part of line identity (Theme 14c). Until 2026-08-17 the
  // whitelist dropped it, so a restore folded "Doner (no onion)" and "Doner"
  // into one line of qty 2 and threw the note away — the exact wrong-at-the-
  // counter outcome cart.js's lineKey exists to prevent.
  const store = device();
  const data = file({
    order: [
      { venueId: "fixture-venue", venueName: "Fixture Venue", name: "Doner", dishId: "doner", price: 14, qty: 1, note: "  no   onion ", currency: "NZD" },
      { venueId: "fixture-venue", venueName: "Fixture Venue", name: "Doner", dishId: "doner", price: 14, qty: 1, currency: "NZD" },
      { venueId: "fixture-venue", venueName: "Fixture Venue", name: "Pie", dishId: "pie", price: 9, qty: 1, currency: "not-a-code", note: 42 },
    ],
  });
  const decisions = { [keyFor(data, 0)]: { diet: "keep" }, [keyFor(data, 1)]: { target: "new" } };
  applyPersonalData(store, data, { decisions });
  const lines = read(store, ORDER_KEY);
  assert.equal(lines.length, 3, "the noted and un-noted Doner collapsed into one line");
  assert.equal(lines[0].note, "no onion"); // normalised as cart.js would
  assert.equal(lines[0].currency, "NZD");
  assert.equal("note" in lines[1], false);
  assert.equal("note" in lines[2], false); // a non-string note is not a note
  assert.equal("currency" in lines[2], false); // a currency must be a code
});

test("a heart's dish id survives too, and keys the entry", () => {
  const r = parsePersonalData({
    v: 1,
    profiles: [{
      name: "Me",
      favourites: [
        { type: "dish", venueId: "fixture-venue", name: "Cheeseburger" },
        { type: "dish", venueId: "fixture-venue", name: "Cheeseburger", dishId: "cheeseburger-gold-card" },
      ],
    }],
  });
  const favs = r.data.profiles[0].favourites;
  assert.equal(favs.length, 2); // the id keeps them apart…
  assert.equal(favs[1].dishId, "cheeseburger-gold-card");
  assert.equal("dishId" in favs[0], false); // …and adds no field where there is none
});

test("two id-less hearts whose names slug alike collapse to one", () => {
  // They were never two hearts in the live store either — favKey slugged them
  // to the same key. Deduping here just tells the truth about that.
  const r = parsePersonalData({
    v: 1,
    profiles: [{
      name: "Me",
      favourites: [
        { type: "dish", venueId: "kk", name: "Fish & Chips" },
        { type: "dish", venueId: "kk", name: "Fish + Chips" },
      ],
    }],
  });
  assert.equal(r.data.profiles[0].favourites.length, 1);
});

test("an imported rating map is migrated to id-form keys", () => {
  const r = parsePersonalData({
    v: 1,
    profiles: [{ name: "Me", ratings: { "d:kk Roti Canai": 4, "v:kk": 5 } }],
  });
  assert.deepEqual(r.data.profiles[0].ratings, { "d:kk roti-canai": 4, "v:kk": 5 });
});

test("re-importing an older file adds no duplicate rating the next read discards", () => {
  const store = device();
  // This device already keys by id; the file still keys by name.
  store.setItem(
    scopeKey("default", RAT_KEY),
    JSON.stringify({ "v:gold-lining-cafe": 2, "d:kk-malaysian roti-canai": 4 })
  );
  const data = file();
  const decisions = { [keyFor(data, 0)]: { diet: "keep" }, [keyFor(data, 1)]: { target: "new" } };
  const report = applyPersonalData(store, data, { decisions });
  assert.deepEqual(Object.keys(read(store, scopeKey("default", RAT_KEY))).sort(), [
    "d:kk-malaysian roti-canai",
    "v:gold-lining-cafe",
  ]);
  assert.equal(report.ratingsAdded, 0); // ours already covered it — and says so
});

// --- unknown stores ------------------------------------------------------

test("merge restores an unknown store only where there is nothing to lose", () => {
  const store = device();
  store.setItem("faves.pantry.v1", '["mine"]');
  const data = file({ other: { "faves.pantry.v1": '["theirs"]', "faves.tags.v1": '["theirs"]' } });
  const decisions = { [keyFor(data, 0)]: { diet: "keep" }, [keyFor(data, 1)]: { target: "new" } };
  applyPersonalData(store, data, { decisions });
  assert.equal(store.getItem("faves.pantry.v1"), '["mine"]'); // never clobbered
  assert.equal(store.getItem("faves.tags.v1"), '["theirs"]');
});

// --- degraded storage ----------------------------------------------------

test("a storage backend that silently drops writes is reported, not claimed as saved", () => {
  const blocked = {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  };
  const r = applyPersonalData(blocked, file(), { mode: "replace" });
  assert.equal(r.ok, true);
  assert.equal(r.persisted, false);
});

test("a storage backend that throws on write never throws out of apply", () => {
  const hostile = {
    getItem: () => null,
    setItem: () => {
      throw new Error("QuotaExceededError");
    },
    removeItem: () => {},
  };
  const r = applyPersonalData(hostile, file(), { mode: "replace" });
  assert.equal(r.ok, true);
  assert.equal(r.persisted, false);
});

test("a re-import that changed nothing says so, rather than claiming an update", () => {
  const store = device();
  const data = file();
  const decisions = { [keyFor(data, 0)]: { diet: "keep" }, [keyFor(data, 1)]: { target: "pZ" } };
  applyPersonalData(store, data, { decisions });
  const again = applyPersonalData(store, data, { decisions });
  assert.deepEqual(again.merged, []);
  assert.deepEqual(again.unchanged, ["Me", "Sam"]);
  assert.equal(again.settingsUpdated, 0);
});

// =========================================================================
// COOK-MODE TICKS ARE NOT PART OF A BACKUP (ROADMAP 36g)
// =========================================================================
// Owner's ruling: "if it isn't restored, it shouldn't be exported." Half-cooked
// progress has a twelve-hour life (ADR 0067) and is keyed to the exporting
// device's profile ids, so restoring it is at best a no-op and at worst puts
// somebody else's ticks under a profile that merely happens to share an id.
//
// THE TRAP THESE TESTS EXIST TO HOLD: `faves.checklist.v1` is never the key in
// storage. `checklist.js` reads through `profileScopedStorage()`, so the real
// keys are `faves.p.<id>.checklist.v1` — one per profile. An exclusion matched
// on the bare key would exclude precisely nothing, and would look right.

/** A tick record as `checklist.js` writes it, fresh enough not to have expired. */
const ticks = (line) => JSON.stringify({ "kk-malaysian roti-canai": { at: Date.now(), t: [line] } });

test("a cook-mode tick never reaches the export — for any profile", () => {
  const storage = seeded();
  storage.setItem(scopeKey("default", CHECKLIST_KEY), ticks("i:tick-of-me"));
  storage.setItem(scopeKey("p2", CHECKLIST_KEY), ticks("s:tick-of-sam"));
  const data = collectPersonalData(storage, { exportedAt: AT });
  const json = personalDataJson(data);
  assert.equal(json.includes("tick-of-me"), false);
  assert.equal(json.includes("tick-of-sam"), false);
  // The store is named once, in the `excluded` declaration, and nowhere as a
  // carrier: no scoped key, no field, no empty husk of one.
  assert.equal(json.includes("faves.p.default.checklist.v1"), false);
  assert.equal(json.includes("faves.p.p2.checklist.v1"), false);
  assert.equal("other" in data, false);
  assert.equal(data.profiles.some((p) => "checklist" in p), false);
});

test("ticks left behind by a profile that no longer exists are excluded too", () => {
  // The sweep enumerates real storage, not the registry, so an orphan is the
  // case a registry-driven exclusion would miss.
  const storage = seeded();
  storage.setItem(scopeKey("p-long-gone", CHECKLIST_KEY), ticks("i:orphan-tick"));
  const data = collectPersonalData(storage, { exportedAt: AT });
  assert.equal(personalDataJson(data).includes("orphan-tick"), false);
  assert.equal("other" in data, false);
});

test("the export declares the ticks it left out, in words and without profile ids", () => {
  const storage = seeded();
  storage.setItem(scopeKey("default", CHECKLIST_KEY), ticks("i:tick-of-me"));
  const data = collectPersonalData(storage, { exportedAt: AT });
  const note = data.excluded[CHECKLIST_KEY];
  assert.equal(typeof note, "string");
  assert.match(note, /tick/i);
  // One line naming the store, not one line per profile: the ids are noise to
  // the person reading their own backup.
  assert.equal(Object.keys(data.excluded).some((k) => k.startsWith("faves.p.")), false);
  assert.match(data.excluded["faves.origin.v1"], /Near me/); // the old one survives
});

test("an older backup's ticks are not read back in", () => {
  // Files exported before this rule landed carry the scoped keys in `other`.
  // "Not exported" has to mean "not imported either", or the round trip
  // resurrects what we just decided not to keep.
  const r = parsePersonalData(
    file({ other: { [scopeKey("default", CHECKLIST_KEY)]: ticks("i:stale"), "faves.pantry.v1": "[]" } })
  );
  assert.equal(r.ok, true);
  assert.deepEqual(Object.keys(r.data.other), ["faves.pantry.v1"]);
});

test("a replace still wipes the ticks it refuses to restore", () => {
  // Refusing to export them is not a promise to preserve them: `replace` makes
  // the device look like the file, and the file has no ticks. Leaving them
  // would hand the restored `default` profile the previous occupant's cooking.
  const store = device();
  store.setItem(scopeKey("default", CHECKLIST_KEY), ticks("i:previous-occupant"));
  applyPersonalData(store, file(), { mode: "replace" });
  assert.equal(store.getItem(scopeKey("default", CHECKLIST_KEY)), null);
});

// =========================================================================
// THE SYNC PAIRING IS NOT PART OF A BACKUP (cold review, 2026-08-17)
// =========================================================================
// `faves.sync.v1` holds the sync CODE — a bearer credential to the group's
// blob. Sync landed after the export sweep was written, so the catch-all put
// the code into the plaintext backup file, and an import wrote it back:
// the importing device was silently paired to the exporter's group. A
// credential is turned on in Settings, never restored from a file.

const PAIRING = JSON.stringify({ code: "ABCD-EFGH-JKLM-NP", etag: "\"1\"", lastSyncedAt: AT });

test("personal-data names sync's keys by the same literals sync.js exports", () => {
  // The two are literals here because sync.js imports this module; this is
  // what stops a renamed key in sync.js quietly re-opening the leak.
  const data = collectPersonalData(seeded(), { exportedAt: AT });
  assert.ok(SYNC_KEY in data.excluded, `${SYNC_KEY} is not in the excluded table`);
  assert.ok(SYNC_BASE_KEY in data.excluded, `${SYNC_BASE_KEY} is not in the excluded table`);
});

test("the sync code never reaches the export", () => {
  const storage = seeded();
  storage.setItem(SYNC_KEY, PAIRING);
  storage.setItem(SYNC_BASE_KEY, JSON.stringify({ profiles: [] }));
  const data = collectPersonalData(storage, { exportedAt: AT });
  const json = personalDataJson(data);
  assert.equal(json.includes("ABCD-EFGH"), false, "the sync code is in the file");
  assert.equal("other" in data, false);
  assert.match(data.excluded[SYNC_KEY], /sync code/i);
});

// `file()` collides with `device()` on both profiles, so an apply with no
// answers is REFUSED before it writes anything. Every "the import did not write
// X" test below has to answer first, or it asserts an absence produced by the
// refusal rather than by the exclusion. This one did not, from the day it was
// written until 2026-09-08, and was found by the positive control in the
// consent tests further down (roadmap 490/020).
const answers = (data) => ({ [keyFor(data, 0)]: { diet: "keep" }, [keyFor(data, 1)]: { target: "new" } });

test("an older backup carrying a sync code does not pair the device on import", () => {
  const r = parsePersonalData(file({ other: { [SYNC_KEY]: PAIRING, "faves.pantry.v1": "[]" } }));
  assert.equal(r.ok, true);
  assert.deepEqual(Object.keys(r.data.other), ["faves.pantry.v1"]);
  const store = device();
  const report = applyPersonalData(store, r.data, { mode: "merge", decisions: answers(r.data) });
  assert.equal(report.ok, true, report.error);
  assert.equal(store.getItem(SYNC_KEY), null, "import wrote the exporter's sync code");
  assert.equal(store.getItem("faves.pantry.v1"), "[]", "the import wrote nothing at all");
});

test("a replace import leaves this device's own sync pairing alone", () => {
  // The pairing is a fact about the device, not content: after a replace,
  // the restored content is simply what this device syncs out next.
  const store = device();
  store.setItem(SYNC_KEY, PAIRING);
  const r = parsePersonalData(file());
  applyPersonalData(store, r.data, { mode: "replace", decisions: {} });
  assert.equal(store.getItem(SYNC_KEY), PAIRING);
});

// =========================================================================
// "DON'T ASK ME AGAIN" IS ABOUT THIS DEVICE (Theme 38 cold review, 490/020)
// =========================================================================
// ARCHITECTURE and geo-consent.js's own header both said `faves.geo.consent.v1`
// was "deliberately outside the backup export". Neither was the code: the key
// was missing from EXCLUDED, so the catch-all sweep carried it into the file
// and a merge import wrote it onto the receiving device. The flag shadows a
// browser permission that is per-origin-per-device, so it cannot be right on a
// phone that did not set it — in EITHER direction. Reproduced in Node against
// the real module before these tests were written; each asserts an ABSENCE, so
// each also demands the export/import carried something ELSE, or a module that
// collected nothing at all would satisfy the lot.

const SUPPRESSED = JSON.stringify({ suppressed: true, declined: true });

test("personal-data excludes the consent key geo-consent.js exports", () => {
  // Imported, not re-typed: geo-consent.js imports nothing, so unlike the sync
  // keys above there is no circularity to force a literal — and a rename
  // therefore cannot quietly reopen this hole.
  const data = collectPersonalData(seeded(), { exportedAt: AT });
  assert.ok(CONSENT_KEY in data.excluded, `${CONSENT_KEY} is not in the excluded table`);
  assert.match(data.excluded[CONSENT_KEY], /location/i);
});

test("the “don’t ask again” promise never reaches the export", () => {
  const storage = seeded();
  storage.setItem(CONSENT_KEY, SUPPRESSED);
  storage.setItem("faves.pantry.v1", "[]");
  const data = collectPersonalData(storage, { exportedAt: AT });
  // The sibling store proves the sweep ran: without it, a collector that
  // gathered nothing would pass the assertion below unnoticed.
  assert.deepEqual(Object.keys(data.other), ["faves.pantry.v1"]);
  assert.equal(personalDataJson(data).includes("suppressed"), false, "the consent flag is in the file");
});

test("the consent flag is excluded for a scoped key too", () => {
  // It is a device-level store today, so this is a guard rather than a fix:
  // were it ever moved behind a profile, the suffix match keeps the promise
  // instead of the exclusion silently matching nothing (see `excludedEntry`).
  const storage = seeded();
  storage.setItem(scopeKey("default", CONSENT_KEY), SUPPRESSED);
  assert.equal("other" in collectPersonalData(storage, { exportedAt: AT }), false);
});

test("a backup carrying the consent flag does not silence the ask on import", () => {
  const r = parsePersonalData(file({ other: { [CONSENT_KEY]: SUPPRESSED, "faves.pantry.v1": "[]" } }));
  assert.equal(r.ok, true);
  assert.deepEqual(Object.keys(r.data.other), ["faves.pantry.v1"]);
  const store = device();
  const report = applyPersonalData(store, r.data, { mode: "merge", decisions: answers(r.data) });
  assert.equal(report.ok, true, report.error);
  assert.equal(store.getItem(CONSENT_KEY), null, "import silenced an ask this device never declined");
  assert.equal(store.getItem("faves.pantry.v1"), "[]", "the import wrote nothing at all");
});

test("a replace import leaves this device's own consent flag alone", () => {
  // `spare`, unlike the cook-mode ticks: "make this device look like the file"
  // cannot mean re-arming a prompt the person holding the phone switched off,
  // and there is nothing here that expires on its own.
  const store = device();
  store.setItem(CONSENT_KEY, SUPPRESSED);
  const r = parsePersonalData(file());
  applyPersonalData(store, r.data, { mode: "replace", decisions: {} });
  assert.equal(store.getItem(CONSENT_KEY), SUPPRESSED);
});

test("the sealed sync blob carries no `other` stores at all", () => {
  // The review filed this as "sync seals collectPersonalData()", which is only
  // half true: sync.js seals `mergePersonal`'s output, and that builds a fresh
  // object of format/v/profiles/order — `other` never reaches sealBlob. Pinned
  // here because the EXCLUDED entry above is then the ONLY thing keeping the
  // consent flag off the wire, and a future merge that carried `other` through
  // would be a second, uncovered path.
  const storage = seeded();
  storage.setItem("faves.pantry.v1", "[]");
  const mine = collectPersonalData(storage, { exportedAt: AT });
  assert.deepEqual(Object.keys(mine.other), ["faves.pantry.v1"]); // it IS collected
  const { merged } = mergePersonal(null, mine, mine);
  // `stores` joined 2026-09-30 (roadmap 510/010): the schema numbers ride on
  // the copy. `other` must still be absent — carryUnknown names it as known
  // precisely so a local bag never rides along with a newer build's stores.
  assert.deepEqual(Object.keys(merged).sort(), ["format", "order", "profiles", "stores", "v"]);
});

test("an add-on option's id survives the backup round trip, and an old backup still merges (ADR 0126)", () => {
  // The option id is what the order line KEYS on. This whitelist is exhaustive,
  // so a field it does not name is shed on export — which here would leave a
  // restored line keyed on its NAME, stranded the day the venue renames it.
  // (A restore never folds into an order already on the device — planImport's
  // rule — so the merge under test is between the two backup lines below.)
  const store = device();
  const data = file({
    order: [
      // A backup written today: the renamed option, carrying its id.
      { venueId: "fixture-venue", venueName: "Fixture Venue", name: "Doner", dishId: "doner", price: 26.5, qty: 1,
        options: [{ group: "size", id: "large", name: "Lg", price: 10 }] },
      // A backup written BEFORE ids existed, under the option's old name.
      { venueId: "fixture-venue", venueName: "Fixture Venue", name: "Doner", dishId: "doner", price: 26.5, qty: 2,
        options: [{ group: "size", name: "Large", price: 10 }] },
      // A crafted id is reduced to a slug, never carried raw into a key.
      { venueId: "fixture-venue", venueName: "Fixture Venue", name: "Doner", dishId: "doner", price: 16.5, qty: 1,
        options: [{ group: "sauces", id: "Sa\u001fTAY", name: "Satay", price: 0 }] },
    ],
  });
  const r = parsePersonalData(personalDataJson(data));
  assert.equal(r.ok, true);
  assert.equal(r.data.order[0].options[0].id, "large");
  assert.equal("id" in r.data.order[1].options[0], false);
  assert.equal(r.data.order[2].options[0].id, "sa-tay");
  const decisions = { [keyFor(data, 0)]: { diet: "keep" }, [keyFor(data, 1)]: { target: "new" } };
  applyPersonalData(store, r.data, { decisions });
  const lines = read(store, ORDER_KEY);
  const large = lines.filter((l) => l.options?.[0]?.group === "size");
  assert.equal(large.length, 1, JSON.stringify(lines));
  assert.equal(large[0].qty, 3);
});

// --- Halal / Kosher / Meatarian (ADR 0140) ---------------------------------

test("import MERGES foodPrefs with this device's — a file never switches Halal off", () => {
  const store = device();
  const cur = read(store, scopeKey("default", SET_KEY));
  store.setItem(scopeKey("default", SET_KEY), JSON.stringify({ ...cur, foodPrefs: ["halal"] }));
  const data = file();
  data.profiles[0].settings.foodPrefs = ["meatarian"];
  data.profiles[0].settings.diet = { dietary: [], avoid: ["contains-shellfish"] }; // no diet question
  applyPersonalData(store, data, { decisions: { [keyFor(data, 1)]: { target: "new" } } });
  assert.deepEqual(read(store, scopeKey("default", SET_KEY)).foodPrefs, ["halal", "meatarian"]);
});

test("export carries foodPrefs, so a backup restores Halal/Kosher/Meatarian", () => {
  const store = device();
  const cur = read(store, scopeKey("default", SET_KEY));
  store.setItem(scopeKey("default", SET_KEY), JSON.stringify({ ...cur, foodPrefs: ["kosher", "meatarian"] }));
  const out = collectPersonalData(store, { now: AT });
  const me = out.profiles.find((p) => p.id === "default");
  assert.deepEqual(me.settings.foodPrefs, ["kosher", "meatarian"]);
  const round = parsePersonalData(JSON.stringify(out));
  assert.ok(round.ok, round.error);
  assert.deepEqual(round.data.profiles.find((p) => p.id === "default").settings.foodPrefs, ["kosher", "meatarian"]);
});

// --- the upgrade chain (roadmap 510/010, ADR 0146) --------------------------

test("an older backup is upgraded and imported, not refused", () => {
  const r = parsePersonalData({ v: 0, profiles: [{ id: "a", name: "Me", favourites: [{ type: "venue", venueId: "kk" }] }] });
  assert.equal(r.ok, true, r.error);
  assert.equal(r.data.v, USER_SCHEMA);
  assert.equal(r.data.profiles[0].favourites.length, 1);
});

// KEEP THIS FIXTURE FOREVER. It is a format-1 backup exactly as a build before
// 2026-09-30 wrote it (no `stores` map). Every later format must still read it,
// through the chain, with its allergen list intact.
test("the format-1 fixture still imports, allergens and all", () => {
  const raw = readFileSync(new URL("./fixtures/personal-data-v1.json", import.meta.url), "utf8");
  const r = parsePersonalData(raw);
  assert.equal(r.ok, true, r.error);
  assert.equal(r.data.v, USER_SCHEMA);
  assert.deepEqual(r.data.profiles.map((p) => p.name), ["Me", "Sam"]);
  assert.deepEqual(r.data.profiles[0].settings.diet.avoid, ["contains-nuts", "contains-peanuts"]);
  assert.equal(r.data.profiles[0].favourites.length, 2);
  assert.deepEqual(r.data.profiles[1].notes, { "cook-at-home gingernut": "less sugar" });
  const plan = planImport(fakeStorage(), raw);
  assert.equal(plan.ok, true);
  assert.equal(plan.totals.favourites, 3);
});

// "Every version below the current one has a step" moved to
// tests/user-schema.test.js with the chain itself (roadmap 510/040).

test("the chain never strips a field it does not understand", () => {
  // The sync copy and the base run through here too (sync.js), so an upgrade
  // that rebuilt the object field by field would drop a newer build's store.
  const up = upgradePersonalData({ v: 0, profiles: [{ id: "a", name: "Me", pantry: [1] }], shelf: { x: 1 } });
  assert.equal(up.ok, true);
  assert.deepEqual(up.data.shelf, { x: 1 });
  assert.deepEqual(up.data.profiles[0].pantry, [1]);
  // A copy already at or above this build's version is returned as it is.
  const newer = { v: USER_SCHEMA + 1, profiles: [] };
  assert.equal(upgradePersonalData(newer).data, newer);
  assert.equal(upgradePersonalData({ profiles: [] }).ok, false, "no version is not upgradable");
});

test("a snapshot carries each store's schema number", () => {
  const data = collectPersonalData(seeded(), { exportedAt: AT });
  assert.deepEqual(data.stores, { ...STORE_SCHEMA });
  assert.ok(Object.isFrozen(STORE_SCHEMA));
});

// --- personal recipes in the backup (roadmap 510/050) ----------------------

const RECIPES = "faves.recipes.v1";
const GINGER = {
  dishId: "u:ginger-crunch",
  name: "Ginger Crunch",
  section: "Baking & sweets",
  ingredients: ["125g butter", { component: "Icing", items: ["1 cup icing sugar"] }],
  steps: ["Mix.", "Bake."],
  tags: ["v", "contains-gluten"],
  tagNotes: { "contains-gluten": "From the ingredients: flour." },
  serves: 12,
  movedFrom: "cook-at-home ginger-crunch",
};

// Per person since roadmap 510/120 (owner-ruled "Per person"): each profile's
// own cookbook, at its own scoped key, inside its own entry in the file.
const MY_BOOK = "faves.p.default.recipes.v1";
const withRecipes = (recipesByProfile, overrides = {}) => {
  const f = file(overrides);
  for (const p of f.profiles) if (recipesByProfile[p.id]) p.recipes = recipesByProfile[p.id];
  return f;
};
const MERGE_DECISIONS = {
  [decisionKey({ id: "p-other-device", name: "Sam" }, 1)]: { target: "new" },
  [decisionKey({ id: "default", name: "Me" }, 0)]: { diet: "keep" },
};

// (c) — the break-probed claim: a backup round trip keeps a recipe, field
// for field, onto a device that never had it — and it stays that person's.
test("a backup round trip keeps a person's recipe, field for field, as theirs", () => {
  const from = device();
  from.setItem(MY_BOOK, JSON.stringify({ [GINGER.dishId]: GINGER }));
  const data = collectPersonalData(from, { exportedAt: AT });
  assert.equal("recipes" in data, false, "the cookbook is per person, not the device's");
  assert.deepEqual(data.profiles.find((p) => p.id === "default").recipes, { [GINGER.dishId]: GINGER });
  assert.equal(summarisePersonalData(data).recipes, 1);

  const to = fakeStorage();
  const plan = planImport(to, personalDataJson(data), { mode: "replace" });
  assert.equal(plan.totals.recipes, 1);
  const r = applyPersonalData(to, personalDataJson(data), { mode: "replace" });
  assert.equal(r.ok, true);
  assert.equal(r.recipesAdded, 1);
  assert.deepEqual(JSON.parse(to.getItem(MY_BOOK)), { [GINGER.dishId]: GINGER });
  assert.equal(to.getItem(RECIPES), null, "nothing is written to the bare, device-wide key");
  // And through a MERGE onto a device with none.
  const merged = device();
  const m = applyPersonalData(merged, personalDataJson(data), { mode: "merge", decisions: {} });
  assert.equal(m.ok, true, JSON.stringify(m));
  assert.deepEqual(JSON.parse(merged.getItem(MY_BOOK)), { [GINGER.dishId]: GINGER });
});

test("two people on one phone keep two cookbooks, through a backup and back", () => {
  const store = device(); // "Me" (default) and "Sam" (pZ) share this phone
  const scones = { dishId: "u:scones", name: "Scones", steps: ["Bake."] };
  store.setItem(MY_BOOK, JSON.stringify({ [GINGER.dishId]: GINGER }));
  store.setItem("faves.p.pZ.recipes.v1", JSON.stringify({ [scones.dishId]: scones }));
  const data = collectPersonalData(store, { exportedAt: AT });
  const byId = Object.fromEntries(data.profiles.map((p) => [p.id, Object.keys(p.recipes)]));
  assert.deepEqual(byId, { default: [GINGER.dishId], pZ: [scones.dishId] });
  const to = fakeStorage();
  assert.equal(applyPersonalData(to, data, { mode: "replace" }).ok, true);
  assert.deepEqual(Object.keys(JSON.parse(to.getItem(MY_BOOK))), [GINGER.dishId]);
  assert.deepEqual(Object.keys(JSON.parse(to.getItem("faves.p.pZ.recipes.v1"))), [scones.dishId]);
});

test("a merge import keeps your own copy of a recipe, and adds the ones you lack", () => {
  const store = device();
  const mine = { ...GINGER, name: "Ginger Crunch (mine)" };
  store.setItem(MY_BOOK, JSON.stringify({ [GINGER.dishId]: mine }));
  const other = { dishId: "u:scones", name: "Scones", steps: ["Bake."] };
  const r = applyPersonalData(store, withRecipes({ default: { [GINGER.dishId]: GINGER, [other.dishId]: other } }), {
    mode: "merge",
    decisions: MERGE_DECISIONS,
  });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.recipesAdded, 1);
  const now = JSON.parse(store.getItem(MY_BOOK));
  assert.equal(now[GINGER.dishId].name, "Ginger Crunch (mine)");
  assert.equal(now["u:scones"].name, "Scones");
});

test("a backup from before recipes existed removes none on a merge, and a replace makes the device match it", () => {
  const store = device();
  store.setItem(MY_BOOK, JSON.stringify({ [GINGER.dishId]: GINGER }));
  const old = { ...file() };
  const r = applyPersonalData(store, old, { mode: "merge", decisions: MERGE_DECISIONS });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.deepEqual(Object.keys(JSON.parse(store.getItem(MY_BOOK))), [GINGER.dishId]);
  const rep = applyPersonalData(store, old, { mode: "replace" });
  assert.equal(rep.ok, true);
  assert.equal(store.getItem(MY_BOOK), null);
});

test("a file from the day the cookbook was per device gives it to whoever was active there", () => {
  // Roadmap 510/050 wrote a top-level `recipes`; 510/120 moved it into the
  // profiles. Such a file is read, never refused, and its cookbook lands with
  // the profile that was active on the device that wrote it.
  const f = file({ recipes: { [GINGER.dishId]: GINGER } });
  f.profiles[0].active = false;
  f.profiles[1].active = true;
  const parsed = parsePersonalData(f);
  assert.equal(parsed.ok, true);
  assert.deepEqual(Object.keys(parsed.data.profiles[1].recipes), [GINGER.dishId]);
  assert.deepEqual(parsed.data.profiles[0].recipes, {});
  assert.equal("recipes" in parsed.data, false);
});

test("an imported recipe is cleaned: a script link is dropped, and a raw copy in `other` cannot bypass it", () => {
  const evil = { ...GINGER, attributionUrl: "javascript:alert(1)" };
  const raw = JSON.stringify({ [GINGER.dishId]: evil });
  const parsed = parsePersonalData(withRecipes({ default: { [GINGER.dishId]: evil } }, { other: { [RECIPES]: raw, [MY_BOOK]: raw } }));
  assert.equal(parsed.ok, true);
  assert.equal("attributionUrl" in parsed.data.profiles[0].recipes[GINGER.dishId], false);
  assert.equal(RECIPES in parsed.data.other, false);
  assert.equal(MY_BOOK in parsed.data.other, false, "a person's cookbook key in `other` bypasses the cleaning");
  assert.equal(parsePersonalData(withRecipes({ default: { "cook-at-home": GINGER } })).data.profiles[0].recipes[GINGER.dishId].name, "Ginger Crunch");
});
