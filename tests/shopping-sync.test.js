// The shopping list follows its person across devices (roadmap 250/120, ADR
// 0178; the owner's pick 2026-12-05: "Yes, sync it"). Built the way 26b built
// saved orders (tests/saved-orders-sync.test.js), so the questions are the same
// four, plus the one 26b did not have — the list used to live on the DEVICE:
//
//   1. THE MERGE — two devices that add, tick, re-scale and take off lines end
//      up holding the same list, in the RECIPE's order, whichever pulls first;
//      a change is never lost to a removal, nor swapped back and forth.
//   2. THE SCHEMA — a build from before this one must PAUSE on a copy this
//      build writes, and a copy that carries no list is "no opinion".
//   3. THE MOVE — schema 1 → 2 moves the device's list to whoever was active,
//      in storage and in a backup, with nothing lost and the sync base untouched.
//   4. DELETE EVERYTHING and deleting a person both reach it.
//
// Real client, real Worker for the two-device stories (tests/stale-sync-harness.js).
// Run: `node --test tests/shopping-sync.test.js`.

import { test } from "node:test";
import assert from "node:assert/strict";

import { EdgeKV, CACHE_TTL_MS, ORIGIN, device, phone, storeFor } from "./stale-sync-harness.js";
import currentWorker from "../worker/sync-worker.js";
import { SYNC_BASE_KEY, PAUSED, writeSnapshot, sameSnapshot, recordingStorage } from "../site/js/sync.js";
import {
  mergePersonal,
  mergeShopping,
  baselessPeople,
  keepTheirsFor,
  KNOWN_PROFILE_FIELDS,
  CONFLICT_SHOPPING,
} from "../site/js/sync-merge.js";
import {
  applyPersonalData,
  collectPersonalData,
  STORE_SCHEMA,
  storesAhead,
  parsePersonalData,
} from "../site/js/personal-data.js";
import { MAX_SHOPPING_LINES, SHOPPING_KEY, sanitiseShopping } from "../site/js/shopping-record.js";
import { SHOPPING_BASE_KEY, PURGED_BASE_KEYS, SCOPED_BASE_KEYS, createProfiles, scopeKey } from "../site/js/profiles.js";
import { UPGRADE_STEPS, USER_SCHEMA, SCHEMA_KEY, upgradeStorage, upgradePersonalData } from "../site/js/user-schema.js";
import { moveStorageKeys, moveSnapshot } from "../site/js/recipe-move.js";
import { MY_RECIPES } from "../site/js/recipe-record.js";
import { deriveSyncKeys, sealBlob } from "../site/js/sync-crypto.js";
import { normaliseSyncCode } from "../site/js/sync-code.js";

const KEY = scopeKey("default", SHOPPING_BASE_KEY);
const R1 = "cook-at-home ginger-crunch";
const R2 = "cook-at-home pikelets";
/** A shopping line exactly as `createOrder().add` writes one (cart.js). */
const line = (dishId, name = dishId, { rid = R1, collected = false } = {}) => ({
  venueId: rid,
  venueName: rid === R1 ? "Ginger Crunch" : "Pikelets",
  currency: "NZD",
  phone: null,
  name,
  price: null,
  options: [],
  qty: 1,
  collected,
  dishId,
});
const put = (st, list, key = KEY) => st.setItem(key, JSON.stringify(list));
const held = (st, key = KEY) => JSON.parse(st.getItem(key) || "[]");
const keys = (list) => list.map((l) => l.dishId);
const gap = (kv) => {
  kv.clock += 3 * CACHE_TTL_MS;
};
const profile = (extra) => ({ id: "default", name: "Me", favourites: [], ratings: {}, notes: {}, settings: {}, ...extra });
const snap = (p) => ({ v: USER_SCHEMA, profiles: [p] });

// --- 1. the merge, pure -------------------------------------------------------

test("MERGE: a line added on either side reaches both; the answer is the same whoever asks", () => {
  const base = [line("flour")];
  const a = [line("flour"), line("butter")];
  const b = [line("flour"), line("sugar")];
  const ab = mergeShopping(base, a, b);
  const ba = mergeShopping(base, b, a);
  assert.deepEqual(keys(ab.items).sort(), ["butter", "flour", "sugar"]);
  assert.deepEqual(ab.items, ba.items, "the two phones computed different lists");
  assert.equal(ab.added, 1);
});

test("MERGE: a line taken off propagates when the other side has not touched it", () => {
  const base = [line("flour"), line("salt")];
  const out = mergeShopping(base, [line("flour")], base);
  assert.deepEqual(keys(out.items), ["flour"]);
  assert.equal(out.removed, 0, "it was already gone here");
  assert.equal(mergeShopping(base, base, [line("flour")]).removed, 1);
});

test("MERGE: a tick and a new amount each travel one way and do not swap back", () => {
  const base = [line("butter", "125g butter")];
  const ticked = [line("butter", "125g butter", { collected: true })];
  assert.equal(mergeShopping(base, base, ticked).items[0].collected, true, "the tick did not arrive");
  assert.equal(mergeShopping(base, ticked, base).items[0].collected, true, "the tick swapped back");
  const doubled = [line("butter", "250g butter")];
  assert.equal(mergeShopping(base, base, doubled).items[0].name, "250g butter", "the new amount did not arrive");
  assert.equal(mergeShopping(base, doubled, base).items[0].name, "250g butter");
});

test("MERGE: a change beats a removal, so a ticked line is never what a tie-break throws away", () => {
  const base = [line("butter")];
  const ticked = [line("butter", "butter", { collected: true })];
  for (const [m, t] of [[ticked, []], [[], ticked]]) {
    const out = mergeShopping(base, m, t);
    assert.deepEqual(keys(out.items), ["butter"]);
    assert.equal(out.items[0].collected, true);
  }
});

test("MERGE: two different edits of one line settle on one answer both ways, and are reported", () => {
  const base = [line("butter", "125g butter")];
  const a = [line("butter", "125g butter", { collected: true })];
  const b = [line("butter", "250g butter")];
  const ab = mergeShopping(base, a, b);
  const ba = mergeShopping(base, b, a);
  assert.deepEqual(ab.items, ba.items);
  assert.equal(ab.conflicts.length, 1);
  assert.equal(ab.conflicts[0].kind, CONFLICT_SHOPPING);
});

test("MERGE: new lines keep the RECIPE's order, not key order — and every term is symmetric", () => {
  // The recipe says flour, butter, eggs. Sorting by key would print butter first.
  const a = [line("flour"), line("butter"), line("eggs")];
  const out = mergeShopping(null, a, []);
  assert.deepEqual(keys(out.items), ["flour", "butter", "eggs"], "a recipe added on one phone arrived scrambled");
  // A recipe added on each phone: grouped, each in its own order, the same both ways.
  const b = [line("milk", "milk", { rid: R2 }), line("egg", "egg", { rid: R2 })];
  const ab = mergeShopping(null, a, b);
  assert.deepEqual(ab.items, mergeShopping(null, b, a).items);
  assert.deepEqual(keys(ab.items.filter((l) => l.venueId === R2)), ["milk", "egg"]);
  assert.deepEqual(keys(ab.items.filter((l) => l.venueId === R1)), ["flour", "butter", "eggs"]);
  // What base held keeps base's order, ahead of anything new.
  const base = [line("salt"), line("flour")];
  assert.deepEqual(keys(mergeShopping(base, [line("flour"), line("salt"), line("zest")], base).items), ["salt", "flour", "zest"]);
});

test("MERGE: the cap is applied the same way on both ends", () => {
  const many = Array.from({ length: MAX_SHOPPING_LINES + 5 }, (_, i) => line(`l${String(i).padStart(4, "0")}`));
  const ab = mergeShopping(null, many.slice(0, 300), many.slice(300));
  const ba = mergeShopping(null, many.slice(300), many.slice(0, 300));
  assert.equal(ab.items.length, MAX_SHOPPING_LINES);
  assert.deepEqual(ab.items, ba.items);
});

test("MERGE: a list the other side never wrote is NO OPINION, not 'none' — an older build cannot empty it", () => {
  const base = snap(profile({ shopping: [line("flour")] }));
  const mine = snap(profile({ shopping: [line("flour")] }));
  const fromOldBuild = snap(profile({})); // no shopping field at all
  assert.deepEqual(keys(mergePersonal(base, mine, fromOldBuild).merged.profiles[0].shopping), ["flour"]);
  assert.deepEqual(keys(mergePersonal(base, fromOldBuild, mine).merged.profiles[0].shopping), ["flour"]);
  // A real empty list IS an opinion: the shopper cleared it.
  assert.deepEqual(mergePersonal(base, mine, snap(profile({ shopping: [] }))).merged.profiles[0].shopping, []);
});

test("MERGE: the field is NAMED to the merge, and its changes are counted", () => {
  assert.ok(KNOWN_PROFILE_FIELDS.includes("shopping"));
  const out = mergePersonal(null, snap(profile({ shopping: [line("a")] })), snap(profile({ shopping: [line("b")] })));
  assert.equal(out.changes.shoppingAdded, 1);
});

test("MERGE: a hostile or newer-shaped server copy is cleaned on the way in", () => {
  const out = mergeShopping(null, [], [line("ok"), { name: "no recipe" }, { venueId: R1 }, "junk", null, line("ok")]);
  assert.deepEqual(keys(out.items), ["ok"]);
  // A line keeps the fields it carries: a newer build's extra field is not shed.
  assert.equal(sanitiseShopping([{ ...line("ok"), aisle: 4 }])[0].aisle, 4);
});

test("NO-BASE QUESTION: a line only this device holds, or holds ticked, is one of the extras sync asks about", () => {
  const mine = { profiles: [profile({ shopping: [line("flour", "flour", { collected: true }), line("salt")] })] };
  const theirs = { profiles: [profile({ shopping: [line("flour")] })] };
  const [p] = baselessPeople(null, mine, theirs);
  assert.equal(p.shopping, 2, "a new line and a different tick are both this device's own");
  assert.deepEqual(baselessPeople(null, theirs, theirs), []);
  assert.deepEqual(baselessPeople(null, mine, { profiles: [profile({})] }), [], "a server copy with no list asks nothing");
  assert.deepEqual(keys(keepTheirsFor(mine, theirs, ["default"]).profiles[0].shopping), ["flour"]);
  assert.deepEqual(keys(keepTheirsFor(mine, { profiles: [profile({})] }, ["default"]).profiles[0].shopping), ["flour", "salt"]);
});

// --- 2. what is collected, written, compared ---------------------------------

test("COLLECT: each person's list rides in their profile as a named field, never in the `other` bag", () => {
  const st = device();
  put(st, [line("flour"), { junk: true }]);
  const data = collectPersonalData(st, { exportedAt: "x" });
  assert.deepEqual(keys(data.profiles[0].shopping), ["flour"]);
  assert.equal(Object.keys(data.other ?? {}).some((k) => k.includes("shopping")), false);
  assert.equal(data.stores.shopping, STORE_SCHEMA.shopping);
});

test("COMPARE: two snapshots that differ only in a shopping line are NOT the same", () => {
  const a = collectPersonalData(device(), { exportedAt: "x" });
  const st = device();
  put(st, [line("flour")]);
  assert.equal(sameSnapshot(a, collectPersonalData(st, { exportedAt: "x" })), false, "a new line would never be sent");
  const ticked = device();
  put(ticked, [line("flour", "flour", { collected: true })]);
  assert.equal(
    sameSnapshot(collectPersonalData(st, { exportedAt: "x" }), collectPersonalData(ticked, { exportedAt: "x" })),
    false,
    "a tick would never be sent"
  );
  assert.equal(sameSnapshot(a, { profiles: [profile({ settings: null })] }), true, "no list equals an empty one");
});

test("WRITE: the merged list replaces the stored one; a clean device is given no empty key; no list leaves it alone", () => {
  const st = device();
  put(st, [line("flour")]);
  writeSnapshot(st, { profiles: [profile({ shopping: [line("sugar")] })] });
  assert.deepEqual(keys(held(st)), ["sugar"]);
  writeSnapshot(st, { profiles: [profile({})] });
  assert.deepEqual(keys(held(st)), ["sugar"], "a copy with no list emptied the person's");
  const clean = device();
  writeSnapshot(clean, { profiles: [profile({ shopping: [] })] });
  assert.equal(clean.getItem(KEY), null);
});

test("MID-FLIGHT: a line added while a cycle is in the air is noticed", () => {
  const st = device();
  put(st, [line("flour")]);
  const { view, unchanged } = recordingStorage(st);
  const mine = collectPersonalData(view, { exportedAt: "x" });
  assert.equal(unchanged(mine.profiles), true);
  put(st, [line("flour"), line("added-during-the-round-trip")]);
  assert.equal(unchanged(mine.profiles), false);
});

test("BACKUP: a merge import adds the lines a person lacks and keeps their own; a replace restores the list", () => {
  const st = device();
  put(st, [line("flour", "flour", { collected: true })]);
  const file = collectPersonalData(st, { exportedAt: "x" });
  file.profiles[0].shopping = [line("flour"), line("sugar")];
  const res = applyPersonalData(st, file, { mode: "merge" });
  assert.equal(res.ok, true, res.error);
  assert.equal(res.shoppingAdded, 1);
  assert.deepEqual(keys(held(st)), ["flour", "sugar"]);
  assert.equal(held(st)[0].collected, true, "the import overwrote the line this person had ticked");
  const fresh = device();
  assert.equal(applyPersonalData(fresh, file, { mode: "replace" }).ok, true);
  assert.deepEqual(keys(held(fresh)), ["flour", "sugar"]);
  // A raw scoped copy in a file's bag would bypass the cleaning: refused.
  const sneaky = { ...file, other: { [KEY]: "[1,2,3]" } };
  assert.equal(KEY in parsePersonalData(JSON.stringify(sneaky)).data.other, false);
});

// --- 3. the schema: an older build pauses ------------------------------------

test("SCHEMA: a build from before 250/120 pauses on what this one writes — on `profiles`, the number it knows", () => {
  assert.equal(STORE_SCHEMA.profiles, 2);
  assert.equal(STORE_SCHEMA.shopping, 2);
  const data = collectPersonalData(device(), { exportedAt: "x" });
  // What a 26b build's table said: it knew no `shopping` at all.
  const { shopping: _none, ...before } = { ...STORE_SCHEMA, profiles: 1 };
  assert.deepEqual(storesAhead(data, before), ["profiles"], "a 26b build would sync around the list");
  assert.deepEqual(storesAhead(data, { ...before, profiles: 2 }), [], "the proof: without the profiles bump it would NOT pause");
  assert.deepEqual(storesAhead(data), []);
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

test("SCHEMA: the real engine PAUSES on a shopping store numbered past its own, and keeps the list", async () => {
  const kv = new EdgeKV();
  const code = (await phone(device(), kv).sync.enable()).code;
  const newer = collectPersonalData(device(), { exportedAt: null });
  newer.stores = { ...STORE_SCHEMA, shopping: STORE_SCHEMA.shopping + 1 };
  gap(kv);
  await seedCore(kv, code, newer);
  const st = device();
  put(st, [line("mine")]);
  const d = phone(st, kv);
  const before = st.getItem(KEY);
  const res = await d.sync.join(code);
  assert.equal(res.error, "update-needed");
  assert.deepEqual(res.stores, ["shopping"]);
  assert.equal(d.sync.status().state, PAUSED);
  assert.equal(st.getItem(KEY), before);
});

// --- 4. the move: schema 1 → 2 -------------------------------------------------

const OLD = "faves.shopping.v1";
const v1device = (extra = {}) => {
  const m = new Map(
    Object.entries({
      [SCHEMA_KEY]: "1",
      "faves.profiles.v1": JSON.stringify({ v: 1, activeId: "p2", profiles: [{ id: "default", name: "Me" }, { id: "p2", name: "Sam" }] }),
      [OLD]: JSON.stringify([line("flour")]),
      "faves.sync.base.v1": '{"v":1,"profiles":[]}',
      ...extra,
    })
  );
  const s = {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    key: (i) => [...m.keys()][i] ?? null,
    _map: m,
  };
  Object.defineProperty(s, "length", { get: () => m.size });
  return s;
};

test("MOVE: a device's list goes to whoever was ACTIVE, bytes unchanged, and the base is not touched", () => {
  const st = v1device();
  const list = st.getItem(OLD);
  const base = st.getItem("faves.sync.base.v1");
  assert.equal(upgradeStorage(st).status, "upgraded");
  assert.equal(st.getItem(OLD), null, "the device-level key is still there");
  assert.equal(st.getItem(scopeKey("p2", SHOPPING_KEY)), list, "Sam was active, and Sam does not have the list");
  assert.equal(st.getItem(scopeKey("default", SHOPPING_KEY)), null);
  assert.equal(st.getItem("faves.sync.base.v1"), base);
});

test("MOVE: who is active is profiles.js's answer — a stale activeId, or no registry at all", () => {
  const stale = v1device({
    "faves.profiles.v1": JSON.stringify({ v: 1, activeId: "gone", profiles: [{ id: "p9", name: "Kim" }] }),
  });
  upgradeStorage(stale);
  assert.notEqual(stale.getItem(scopeKey("p9", SHOPPING_KEY)), null, "a phantom id got the list");
  const bare = v1device();
  bare.removeItem("faves.profiles.v1");
  upgradeStorage(bare);
  assert.notEqual(bare.getItem(scopeKey("default", SHOPPING_KEY)), null);
});

test("MOVE: a person who already has a list keeps it, and the old one is not destroyed", () => {
  const st = v1device({ [scopeKey("p2", SHOPPING_KEY)]: JSON.stringify([line("theirs")]) });
  upgradeStorage(st);
  assert.deepEqual(keys(held(st, scopeKey("p2", SHOPPING_KEY))), ["theirs"]);
  assert.deepEqual(keys(JSON.parse(st.getItem(OLD))), ["flour"]);
});

test("MOVE: a schema-1 backup's list leaves the `other` bag for the active person", () => {
  const file = {
    format: "faves-personal-data",
    v: 1,
    profiles: [
      { id: "default", name: "Me", active: false, favourites: [] },
      { id: "p2", name: "Sam", active: true, favourites: [] },
    ],
    other: { [OLD]: JSON.stringify([line("flour")]), "faves.someday.v1": "1" },
  };
  const up = upgradePersonalData(file);
  assert.equal(up.ok, true);
  assert.deepEqual(keys(up.data.profiles[1].shopping), ["flour"]);
  assert.equal(up.data.profiles[0].shopping, undefined);
  assert.deepEqual(up.data.other, { "faves.someday.v1": "1" }, "the bag lost a store it should carry");
  // A sync copy at schema 1 holds no list: the step must NOT invent an empty one.
  const copy = upgradePersonalData({ v: 1, profiles: [{ id: "default", name: "Me", favourites: [] }] });
  assert.equal("shopping" in copy.data.profiles[0], false, "an empty list was invented, which a merge would read as 'cleared'");
  assert.deepEqual(UPGRADE_STEPS[1].reshapes, { profiles: 2, shopping: 2 });
});

test("MOVE: a recipe move follows a line on a person's list, and the old device-level key too", () => {
  const moves = [{ from: { venueId: "cook-at-home", dishId: "ginger-crunch" }, to: "u:ginger-crunch" }];
  const scoped = scopeKey("p2", SHOPPING_KEY);
  const out = moveStorageKeys({ "faves.profiles.v1": '{"activeId":"p2"}', [scoped]: JSON.stringify([line("flour")]) }, moves);
  assert.equal(JSON.parse(out[scoped])[0].venueId, `${MY_RECIPES} u:ginger-crunch`, "the line still points at the published recipe");
  const s = moveSnapshot({ profiles: [profile({ shopping: [line("flour")] })] }, moves);
  assert.equal(s.profiles[0].shopping[0].venueId, `${MY_RECIPES} u:ginger-crunch`);
});

// --- 5. two real devices -------------------------------------------------------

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

test("TWO DEVICES: a recipe added on one phone arrives on the other in its order; a tick and a removal follow", async () => {
  const { kv, a, b } = await pair();
  put(a.storage, [line("flour"), line("butter"), line("eggs")]);
  await settle(kv, a, b);
  assert.deepEqual(keys(held(b.storage)), ["flour", "butter", "eggs"], "the list never reached the second phone");
  put(b.storage, [line("flour", "flour", { collected: true }), line("butter")]); // ticked flour, took eggs off
  await settle(kv, b, a);
  assert.deepEqual(keys(held(a.storage)), ["flour", "butter"]);
  assert.equal(held(a.storage)[0].collected, true, "the tick did not reach A");
  const bytes = [a.storage.getItem(KEY), b.storage.getItem(KEY)];
  await settle(kv, a, b);
  assert.deepEqual([a.storage.getItem(KEY), b.storage.getItem(KEY)], bytes, "the pair is still rewriting the list");
});

test("PER PERSON: a second person on the device is a separate list, and it travels as theirs", async () => {
  const sam = (st) => {
    st.setItem("faves.profiles.v1", JSON.stringify({ v: 1, activeId: "default", profiles: [{ id: "default", name: "Me" }, { id: "sam", name: "Sam" }] }));
    return st;
  };
  const { kv, a, b } = await pair({ a: sam(device()), b: sam(device()) });
  put(a.storage, [line("mine")]);
  put(a.storage, [line("sams")], scopeKey("sam", SHOPPING_KEY));
  await settle(kv, a, b);
  assert.deepEqual(keys(held(b.storage)), ["mine"]);
  assert.deepEqual(keys(held(b.storage, scopeKey("sam", SHOPPING_KEY))), ["sams"]);
});

test("OLD WRITER: a copy an older device wrote with no list does not empty it here or on the other phone", async () => {
  const { kv, a, b, code } = await pair();
  put(a.storage, [line("flour")]);
  await settle(kv, a, b);
  const s = collectPersonalData(a.storage, { exportedAt: null });
  for (const p of s.profiles) delete p.shopping;
  gap(kv);
  await seedCore(kv, code, s);
  gap(kv);
  await settle(kv, a, b);
  assert.deepEqual(keys(held(a.storage)), ["flour"]);
  assert.deepEqual(keys(held(b.storage)), ["flour"]);
});

// --- 6. deleting ---------------------------------------------------------------

test("DELETE EVERYTHING: reaches the list on the other phone, including a line added there since", async () => {
  const { kv, a, b } = await pair();
  put(a.storage, [line("flour")]);
  await settle(kv, a, b);
  put(b.storage, [line("flour"), line("added-on-b")]);
  assert.equal((await a.sync.eraseEverywhere()).ok, true);
  assert.deepEqual(held(a.storage), []);
  gap(kv);
  assert.equal((await b.sync.syncNow()).ok, true);
  assert.deepEqual(held(b.storage), [], "the deletion did not reach B's list");
  await settle(kv, a, b);
  assert.deepEqual([held(a.storage), held(b.storage)], [[], []]);
});

test("DELETING A PERSON takes their list with them and leaves another person's alone", () => {
  assert.ok(PURGED_BASE_KEYS.includes(SHOPPING_BASE_KEY));
  assert.equal(SCOPED_BASE_KEYS.includes(SHOPPING_BASE_KEY), false, "the generic walk would carry the raw string");
  const st = device();
  const reg = createProfiles(st);
  const alex = reg.create("Alex");
  put(st, [line("alexs")], scopeKey(alex, SHOPPING_KEY));
  put(st, [line("mine")]);
  assert.equal(reg.remove(alex), true);
  assert.equal(st.getItem(scopeKey(alex, SHOPPING_KEY)), null);
  assert.deepEqual(keys(held(st)), ["mine"]);
});

// --- 7. the tables -------------------------------------------------------------

test("TABLES: sync-start schedules a sync when the list changes, and re-points it after a pull", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../site/js/sync-start.js", import.meta.url), "utf8");
  assert.match(src, /stores:\s*\[[^\]]*shopping[^\]]*\]/, "a line added or ticked would never schedule a sync");
  assert.match(src, /shopping\.reload\(\)/, "a pull would land on disk and not on screen");
  const shop = readFileSync(new URL("../site/js/shopping.js", import.meta.url), "utf8");
  assert.match(shop, /createOrder\(profileScopedStorage\(\), SHOPPING_KEY\)/, "the list is not read per person");
  assert.match(shop, /profiles\.subscribe\(\(\) => shopping\.reload\(\)\)/, "a switch of person would show the last person's list");
});
