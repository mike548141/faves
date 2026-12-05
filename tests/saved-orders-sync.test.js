// Saved orders travel between a person's own devices (Theme 26b, ADR 0177,
// owner-ruled "YES, SYNC IT" 2026-10-18). Three questions, each with a test that
// FAILS when the answer is wrong (every one was break-probed, see the ADR):
//
//   1. THE MERGE — two devices that edit, add and delete usuals end up holding
//      the same list, the same bytes, whichever one pulls first, and an edit is
//      never lost to a delete nor swapped back and forth (mergeSet's rule for an
//      immutable heart is wrong for an entry that is edited in place).
//   2. THE SCHEMA — a build from before this one must PAUSE on a copy that holds
//      saved orders, never merge around a store it cannot see, and a copy from a
//      build that cannot name the store is "no opinion", never "no orders".
//   3. DELETE EVERYTHING — the deletion reaches saved orders on every device,
//      including the one this device's other copy added since the last agreement,
//      and an order saved after the deletion survives (ADR 0167's epoch).
//
// Real client, real Worker for the two-device stories (tests/stale-sync-harness.js).
// Run: `node --test tests/saved-orders-sync.test.js`.

import { test } from "node:test";
import assert from "node:assert/strict";

import { EdgeKV, CACHE_TTL_MS, ORIGIN, device, venue, phone, storeFor } from "./stale-sync-harness.js";
import currentWorker from "../worker/sync-worker.js";
import { SYNC_BASE_KEY, PAUSED, writeSnapshot, sameSnapshot, recordingStorage } from "../site/js/sync.js";
import {
  mergePersonal,
  mergeSavedOrders,
  baselessPeople,
  keepTheirsFor,
  KNOWN_PROFILE_FIELDS,
  CONFLICT_SAVED_ORDER,
} from "../site/js/sync-merge.js";
import { collectPersonalData, STORE_SCHEMA, storesAhead, parsePersonalData } from "../site/js/personal-data.js";
import { MAX_SAVED } from "../site/js/saved-orders.js";
import { SAVED_ORDERS_BASE_KEY, scopeKey } from "../site/js/profiles.js";
import { deriveSyncKeys, sealBlob } from "../site/js/sync-crypto.js";
import { normaliseSyncCode } from "../site/js/sync-code.js";

const KEY = scopeKey("default", SAVED_ORDERS_BASE_KEY);
const order = (id, name = "Usual", qty = 1, venueId = "kk") => ({
  id,
  venueId,
  venueName: venueId.toUpperCase(),
  name,
  lines: [{ dishId: "pie", name: "Pie", qty, price: 5, currency: "NZD" }],
});
const put = (st, list) => st.setItem(KEY, JSON.stringify(list));
const held = (st) => JSON.parse(st.getItem(KEY) || "[]");
const ids = (list) => list.map((o) => o.id);
const gap = (kv) => {
  kv.clock += 3 * CACHE_TTL_MS;
};

// --- 1. the merge, pure -------------------------------------------------------

test("MERGE: an order added on either side reaches both; the answer is the same whoever asks", () => {
  const a = [order("s1"), order("s2", "Lunch")];
  const b = [order("s1"), order("s3", "Dinner")];
  const ab = mergeSavedOrders([order("s1")], a, b);
  const ba = mergeSavedOrders([order("s1")], b, a);
  assert.deepEqual(ids(ab.items), ["s1", "s2", "s3"]);
  assert.deepEqual(ab.items, ba.items, "not symmetric: the pair would swap forever");
});

test("MERGE: a delete propagates when the other side has not touched it since the last agreement", () => {
  const base = [order("s1"), order("s2", "Lunch")];
  assert.deepEqual(ids(mergeSavedOrders(base, [order("s1")], base).items), ["s1"]);
  assert.deepEqual(ids(mergeSavedOrders(base, base, [order("s1")]).items), ["s1"], "and the other way round");
});

test("MERGE: an edit propagates one way and does not swap back (the reason mergeSet is not used)", () => {
  const base = [order("s1", "Usual", 1)];
  const edited = [order("s1", "Usual", 3)];
  // A edited, B did not: both ends say the edit, whichever is asking.
  assert.equal(mergeSavedOrders(base, edited, base).items[0].lines[0].qty, 3);
  assert.equal(mergeSavedOrders(base, base, edited).items[0].lines[0].qty, 3);
});

test("MERGE: an edit beats a delete — the person's newer work is never the thing lost", () => {
  const base = [order("s1", "Usual", 1)];
  const edited = [order("s1", "Usual", 3)];
  assert.equal(mergeSavedOrders(base, edited, []).items[0].lines[0].qty, 3);
  assert.equal(mergeSavedOrders(base, [], edited).items[0].lines[0].qty, 3);
});

test("MERGE: two edits of one order settle on one answer, the same both ways, and are reported", () => {
  const base = [order("s1", "Usual", 1)];
  const a = [order("s1", "Usual", 2)];
  const b = [order("s1", "Usual", 4)];
  const ab = mergeSavedOrders(base, a, b);
  const ba = mergeSavedOrders(base, b, a);
  assert.deepEqual(ab.items, ba.items);
  assert.equal(ab.conflicts.length, 1);
  assert.equal(ab.conflicts[0].kind, CONFLICT_SAVED_ORDER);
});

test("MERGE: the same name made on two phones before they met keeps BOTH — nothing is dropped by a tie-break", () => {
  const out = mergeSavedOrders(null, [order("sa", "My Subway", 1)], [order("sb", "My Subway", 2)]);
  assert.deepEqual(ids(out.items), ["sa", "sb"]);
});

test("MERGE: the order is a function of the inputs — base's order first, then new ones by id", () => {
  const base = [order("s9"), order("s1")];
  const out = mergeSavedOrders(base, [...base, order("s5"), order("s3")], base);
  assert.deepEqual(ids(out.items), ["s9", "s1", "s3", "s5"]);
});

test("MERGE: the cap is applied the same way on both ends, so they do not disagree about the 61st", () => {
  const many = Array.from({ length: MAX_SAVED }, (_, i) => order(`s${String(i).padStart(3, "0")}`));
  const extra = [order("s999")];
  const ab = mergeSavedOrders(many, [...many, ...extra], many);
  const ba = mergeSavedOrders(many, many, [...many, ...extra]);
  assert.equal(ab.items.length, MAX_SAVED);
  assert.deepEqual(ab.items, ba.items);
});

test("MERGE: a list the other side never wrote is NO OPINION, not 'none' — an older build cannot delete them", () => {
  const profile = (extra) => ({ id: "default", name: "Me", favourites: [], ratings: {}, notes: {}, settings: {}, ...extra });
  const snap = (p) => ({ v: 1, profiles: [p] });
  const base = snap(profile({ savedOrders: [order("s1")] }));
  const mine = snap(profile({ savedOrders: [order("s1")] }));
  const fromOldBuild = snap(profile({})); // no savedOrders field at all
  const out = mergePersonal(base, mine, fromOldBuild);
  assert.deepEqual(ids(out.merged.profiles[0].savedOrders), ["s1"], "an old build's silence deleted the orders");
  // …and the mirror: the NEW side is the one without a list (a profile an old build made).
  const out2 = mergePersonal(base, fromOldBuild, mine);
  assert.deepEqual(ids(out2.merged.profiles[0].savedOrders), ["s1"]);
  // A real empty list IS an opinion: the person deleted them all.
  const emptied = snap(profile({ savedOrders: [] }));
  assert.deepEqual(mergePersonal(base, mine, emptied).merged.profiles[0].savedOrders, []);
});

test("MERGE: the field is NAMED to the merge (not an unknown one that is carried), and `stores` keeps the higher number", () => {
  assert.ok(KNOWN_PROFILE_FIELDS.includes("savedOrders"));
  const profile = { id: "default", name: "Me", favourites: [], ratings: {}, notes: {}, settings: {}, savedOrders: [order("s1")] };
  const mine = { v: 1, stores: { savedOrders: 2 }, profiles: [profile] };
  const theirs = { v: 1, stores: { savedOrders: 1 }, profiles: [{ ...profile, savedOrders: [] }] };
  const merged = mergePersonal(null, mine, theirs).merged;
  assert.equal(merged.stores.savedOrders, 2, "an older copy's lower number overwrote the stamp");
});

test("MERGE: a hostile or newer-shaped server copy is cleaned on the way in", () => {
  const out = mergeSavedOrders(null, [], [order("s1"), { id: "x", name: "no lines" }, "junk", null]);
  assert.deepEqual(ids(out.items), ["s1"]);
});

test("NO-BASE QUESTION: a usual only this device holds is one of the extras sync asks about", () => {
  const profile = (savedOrders) => ({ id: "default", name: "Me", favourites: [], ratings: {}, notes: {}, settings: {}, savedOrders });
  const mine = { profiles: [profile([order("s1"), order("s2", "Lunch")])] };
  const theirs = { profiles: [profile([order("s1")])] };
  const [p] = baselessPeople(null, mine, theirs);
  assert.equal(p.savedOrders, 1);
  // Nothing extra, nothing to ask.
  assert.deepEqual(baselessPeople(null, theirs, mine), []);
  // A server copy with no list at all (a build before 26b) has no opinion: no question.
  assert.deepEqual(baselessPeople(null, mine, { profiles: [{ id: "default", name: "Me", favourites: [], ratings: {}, notes: {} }] }), []);
  // "Keep what sync has" drops the extras here, as it does for hearts.
  const kept = keepTheirsFor(mine, theirs, ["default"]);
  assert.deepEqual(ids(kept.profiles[0].savedOrders), ["s1"]);
  // …but leaves a person's orders alone when the server's copy has no list.
  const bare = { profiles: [{ id: "default", name: "Me", favourites: [], ratings: {}, notes: {} }] };
  assert.deepEqual(ids(keepTheirsFor(mine, bare, ["default"]).profiles[0].savedOrders), ["s1", "s2"]);
});

// --- 2. what is collected, written, compared ---------------------------------

test("COLLECT: the snapshot sync builds carries each person's saved orders, cleaned", () => {
  const st = device();
  put(st, [order("s1"), { id: "bad" }]);
  const data = collectPersonalData(st, { exportedAt: "x" });
  assert.deepEqual(ids(data.profiles[0].savedOrders), ["s1"]);
  assert.equal(data.stores.savedOrders, STORE_SCHEMA.savedOrders);
});

test("COMPARE: two snapshots that differ only in a saved order are NOT the same (a write is owed)", () => {
  const a = collectPersonalData(device(), { exportedAt: "x" });
  const withOrder = device();
  put(withOrder, [order("s1")]);
  const b = collectPersonalData(withOrder, { exportedAt: "x" });
  assert.equal(sameSnapshot(a, a), true);
  assert.equal(sameSnapshot(a, b), false, "sameSnapshot ignored saved orders: a new usual would never be sent");
  // A copy with no list is the same as one with an empty list (the absence every store has).
  const bare = { profiles: [{ id: "default", name: "Me", favourites: [], ratings: {}, notes: {}, settings: null }] };
  assert.equal(sameSnapshot(a, bare), true);
});

test("WRITE: the merged list replaces the stored one; a clean device is given no empty key", () => {
  const st = device();
  put(st, [order("s1")]);
  writeSnapshot(st, { profiles: [{ id: "default", name: "Me", favourites: [], ratings: {}, notes: {}, savedOrders: [order("s2")] }] });
  assert.deepEqual(ids(held(st)), ["s2"], "replace, not add: the merge has already decided what is gone");
  const clean = device();
  writeSnapshot(clean, { profiles: [{ id: "default", name: "Me", favourites: [], ratings: {}, notes: {}, savedOrders: [] }] });
  assert.equal(clean.getItem(KEY), null);
});

test("MID-FLIGHT: a saved order saved while a cycle is in the air is noticed, so the merge does not write over it", () => {
  const st = device();
  put(st, [order("s1")]);
  const { view, unchanged } = recordingStorage(st);
  const mine = collectPersonalData(view, { exportedAt: "x" });
  assert.equal(unchanged(mine.profiles), true);
  put(st, [order("s1"), order("s2", "Saved during the round trip")]);
  assert.equal(unchanged(mine.profiles), false, "the tap would be overwritten by the pull and then sent as a deletion");
});

// --- 3. the schema: an older build pauses ------------------------------------

test("SCHEMA: the store number is 2, and a reader still at 1 pauses on what this build writes", () => {
  assert.equal(STORE_SCHEMA.savedOrders, 2);
  const snap = collectPersonalData(device(), { exportedAt: "x" });
  assert.deepEqual(storesAhead(snap, { ...STORE_SCHEMA, savedOrders: 1 }), ["savedOrders"], "a 26a build would NOT pause: it would sync around the store");
  assert.deepEqual(storesAhead(snap), [], "this build reads its own snapshot");
  // The backup door is the same test (parsePersonalData): an older build refuses the file.
  assert.equal(parsePersonalData(JSON.stringify(snap)).ok, true);
  const newer = { ...snap, stores: { ...snap.stores, savedOrders: STORE_SCHEMA.savedOrders + 1 } };
  assert.equal(parsePersonalData(JSON.stringify(newer)).ok, false);
});

/** Put `snapshot` on the server under `code`, as a build we are not running would. */
async function seedCore(kv, code, snapshot) {
  const { blobId, key } = await deriveSyncKeys(normaliseSyncCode(code));
  const env = { SYNC_BLOBS: kv.at("L9"), SYNC_STORE: storeFor(kv), ALLOWED_ORIGINS: ORIGIN };
  const url = `https://w.test/v1/blob/${blobId}`;
  const got = await currentWorker.fetch(new Request(url, { method: "GET", headers: { Origin: ORIGIN } }), env);
  const headers = { Origin: ORIGIN, ...(got.status === 200 ? { "If-Match": got.headers.get("etag") } : {}) };
  const res = await currentWorker.fetch(new Request(url, { method: "PUT", headers, body: await sealBlob(key, snapshot) }), env);
  assert.equal(res.status, 204);
}

test("SCHEMA: the real engine PAUSES on a saved-orders store numbered past its own, writes nothing, and keeps the orders", async () => {
  const kv = new EdgeKV();
  const code = (await phone(device(), kv).sync.enable()).code; // any code with a blob under it
  const st = device([venue("kk")]);
  put(st, [order("s1")]);
  const newer = collectPersonalData(st, { exportedAt: null });
  newer.stores = { ...STORE_SCHEMA, savedOrders: STORE_SCHEMA.savedOrders + 1 };
  gap(kv);
  await seedCore(kv, code, newer);

  const old = device([venue("zz")]);
  put(old, [order("mine")]);
  const d = phone(old, kv);
  const before = old.getItem(KEY);
  const res = await d.sync.join(code);
  assert.equal(res.ok, false);
  assert.equal(res.error, "update-needed");
  assert.deepEqual(res.stores, ["savedOrders"]);
  assert.equal(d.sync.status().state, PAUSED);
  assert.equal(old.getItem(KEY), before, "a paused device's saved orders were touched");
  assert.equal(old.getItem(SYNC_BASE_KEY), null, "no base was recorded for an agreement that never happened");
});

// --- 4. two real devices -------------------------------------------------------

async function pair({ a: sa = device(), b: sb = device() } = {}) {
  const kv = new EdgeKV();
  const a = phone(sa, kv, { loc: "L1" });
  const b = phone(sb, kv, { loc: "L2" });
  const { code } = await a.sync.enable();
  gap(kv);
  const joined = await b.sync.join(code);
  if (joined.needsDecision) await b.sync.resolve({ noBase: "add" });
  gap(kv);
  return { kv, a, b, code };
}
async function settle(kv, ...ds) {
  kv.clock += 3 * CACHE_TTL_MS;
  for (let i = 0; i < 3; i += 1) for (const d of ds) assert.equal((await d.sync.syncNow()).ok, true);
}

test("TWO DEVICES: a usual saved on one phone arrives on the other, and an edit and a delete follow", async () => {
  const { kv, a, b } = await pair();
  put(a.storage, [order("s1", "My Subway", 1), order("s2", "Lunch")]);
  await settle(kv, a, b);
  assert.deepEqual(ids(held(b.storage)), ["s1", "s2"], "the usual never reached the second device");

  // B edits "My Subway" (the same id, new lines) and deletes "Lunch".
  put(b.storage, [order("s1", "My Subway", 3)]);
  await settle(kv, b, a);
  assert.equal(held(a.storage).length, 1);
  assert.equal(held(a.storage)[0].lines[0].qty, 3, "the edit did not reach A");
  assert.deepEqual(held(a.storage), held(b.storage));
  // And it is stable: another round changes no bytes (no ping-pong).
  const bytes = [a.storage.getItem(KEY), b.storage.getItem(KEY)];
  await settle(kv, a, b);
  assert.deepEqual([a.storage.getItem(KEY), b.storage.getItem(KEY)], bytes);
});

test("TWO DEVICES: orders made apart on the two phones are both kept once they sync", async () => {
  const { kv, a, b } = await pair();
  put(a.storage, [order("sa", "Mine A")]);
  put(b.storage, [order("sb", "Mine B")]);
  await settle(kv, a, b);
  assert.deepEqual(ids(held(a.storage)), ["sa", "sb"]);
  assert.deepEqual(held(a.storage), held(b.storage));
});

test("PER PERSON: another sync code never sees them — the unit is the group of devices that share a code", async () => {
  const mine = await pair();
  put(mine.a.storage, [order("s1")]);
  await settle(mine.kv, mine.a, mine.b);
  // A stranger's pair on the same Worker.
  const stranger = await pair({ a: device(), b: device() });
  await settle(stranger.kv, stranger.a, stranger.b);
  assert.deepEqual(held(stranger.a.storage), []);
  assert.deepEqual(held(stranger.b.storage), []);
  assert.notEqual(mine.code, stranger.code);
});

test("PER PERSON: only that person's profile carries them — a second person on a device is a separate list", async () => {
  const sam = (st) => {
    st.setItem("faves.profiles.v1", JSON.stringify({ v: 1, activeId: "default", profiles: [{ id: "default", name: "Me" }, { id: "sam", name: "Sam" }] }));
    return st;
  };
  const { kv, a, b } = await pair({ a: sam(device()), b: sam(device()) });
  put(a.storage, [order("mine")]);
  a.storage.setItem(scopeKey("sam", SAVED_ORDERS_BASE_KEY), JSON.stringify([order("sams")]));
  await settle(kv, a, b);
  assert.deepEqual(ids(held(b.storage)), ["mine"]);
  assert.deepEqual(ids(JSON.parse(b.storage.getItem(scopeKey("sam", SAVED_ORDERS_BASE_KEY)))), ["sams"]);
});

test("OLD WRITER: a copy another (older) device wrote with no list does not erase the orders here or on the server", async () => {
  const { kv, a, b, code } = await pair();
  put(a.storage, [order("s1")]);
  await settle(kv, a, b);
  // The server copy as a build from before 26b would write it back: no `savedOrders` anywhere.
  const snap = collectPersonalData(a.storage, { exportedAt: null });
  for (const p of snap.profiles) delete p.savedOrders;
  gap(kv);
  await seedCore(kv, code, snap);
  gap(kv);
  await settle(kv, a, b);
  assert.deepEqual(ids(held(a.storage)), ["s1"], "an older build's silence deleted A's usual");
  assert.deepEqual(ids(held(b.storage)), ["s1"], "…and B's");
});

// --- 5. delete everything ------------------------------------------------------

test("DELETE EVERYTHING: reaches saved orders on the other device, including one made there since the last agreement", async () => {
  const { kv, a, b } = await pair();
  put(a.storage, [order("s1")]);
  await settle(kv, a, b);
  assert.deepEqual(ids(held(b.storage)), ["s1"]);
  put(b.storage, [order("s1"), order("added-on-b", "New on B")]); // B's, not yet synced

  const res = await a.sync.eraseEverywhere();
  assert.equal(res.ok, true);
  assert.deepEqual(held(a.storage), []);
  gap(kv);
  assert.equal((await b.sync.syncNow()).ok, true);
  assert.deepEqual(held(b.storage), [], "the deletion did not reach B's saved orders");
  await settle(kv, a, b);
  assert.deepEqual([held(a.storage), held(b.storage)], [[], []], "a saved order came back after the deletion");
});

test("DELETE EVERYTHING: an order saved on the deleting device AFTER it deleted survives, and reaches the other", async () => {
  const { kv, a, b } = await pair();
  put(a.storage, [order("old")]);
  await settle(kv, a, b);
  await a.sync.eraseEverywhere();
  put(a.storage, [order("after", "After")]);
  gap(kv);
  await settle(kv, a, b);
  assert.deepEqual(ids(held(a.storage)), ["after"]);
  assert.deepEqual(ids(held(b.storage)), ["after"], "the older order survived, or the newer one did not arrive");
});

// --- 6. the tables ----------------------------------------------------------

test("TABLES: sync-start schedules a sync when a saved order changes, and re-points the store after a pull", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../site/js/sync-start.js", import.meta.url), "utf8");
  assert.match(src, /stores:\s*\[[^\]]*savedOrders[^\]]*\]/, "a saved order saved or deleted would never schedule a sync");
  assert.match(src, /savedOrders\.reload\(\)/, "a pull would land on disk and not on screen");
});
