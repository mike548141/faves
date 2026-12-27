// A venue whose branches serve different menus (ADR 0180, roadmap 530/070 slice 1).
//
// No venue has one yet, so the case is built from the record that needs it: the real
// Rock Yard truck folded into the real restaurant, here and only here. Slice 4 does it
// to the data; until then this is what says the shape can hold it.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { load } from "../site/js/data.js";
import { menuReading } from "../site/js/temporal.js";
import { findDish } from "../site/js/dish-id.js";
import { priceBand } from "../site/js/price.js";

const DIR = new URL("../site/data/restaurants/", import.meta.url);
const read = (id) => JSON.parse(readFileSync(new URL(`${id}.json`, DIR), "utf8"));
const RESTAURANT = read("rock-yard-restaurant");
const TRUCK = read("rock-yard-food-truck");

const branch = ({ address, lat, lng, phone, hours, detailsVerified, detailsVerifiedBy }, id, label) =>
  ({ id, label, address, lat, lng, phone, hours, detailsVerified, detailsVerifiedBy });

/** The truck as the restaurant's branch, with its own menu. Its three dish ids that
 *  the restaurant already uses are renamed, as slice 4 will have to. */
function folded() {
  const taken = new Set(RESTAURANT.menu.flatMap((s) => s.items.map((i) => i.dishId)));
  const { address, lat, lng, phone, hours, ...rest } = structuredClone(RESTAURANT);
  return {
    ...rest,
    locations: [branch(RESTAURANT, "allen-street", "Allen Street"), branch(TRUCK, "food-truck", "Food truck")],
    menus: [
      { id: "restaurant", name: "Restaurant", branches: ["allen-street"] },
      { id: "food-truck", name: "Food truck", branches: ["food-truck"], verified: TRUCK.verified, verifiedBy: TRUCK.verifiedBy },
    ],
    menu: [
      ...rest.menu.map((s) => ({ ...s, menu: "restaurant" })),
      ...structuredClone(TRUCK.menu).map((s) => ({
        ...s,
        menu: "food-truck",
        items: s.items.map((i) => (taken.has(i.dishId) ? { ...i, dishId: `truck-${i.dishId}` } : i)),
      })),
    ],
  };
}

test("the premise: one name and one id at both, and not the same dish", () => {
  // Why a second menu holds its own rows and never points at the first's. If a menu
  // refresh makes the two agree, read ADR 0180 §2 again before believing this test.
  const at = (r) => r.menu.flatMap((s) => s.items).find((i) => i.dishId === "vermicelli-noodles");
  const choices = (r) => at(r).addOns.flatMap((id) => r.addOnGroups.find((g) => g.id === id).options).flatMap((o) => o.tags);
  assert.equal(at(RESTAURANT).name, at(TRUCK).name);
  assert.notEqual(at(RESTAURANT).price, at(TRUCK).price);
  assert.ok(choices(RESTAURANT).includes("contains-pork"));
  assert.ok(!choices(TRUCK).includes("contains-pork") && !at(TRUCK).tags.includes("contains-pork"));
});

test("every reader of `menu` sees both menus, and each section still says whose it is", () => {
  const r = load(folded());
  const names = (m) => r.menu.filter((s) => s.menu === m).flatMap((s) => s.items.map((i) => i.name));
  assert.equal(names("food-truck").length, 7);
  assert.equal(names("restaurant").length, load(RESTAURANT).menu.flatMap((s) => s.items).length);
  assert.ok(names("food-truck").includes("Saigon Fried Rice"));
  // A stored heart, a search hit and a shared link all resolve through findDish.
  assert.equal(findDish(r, "saigon-fried-rice").item.name, "Saigon Fried Rice");
  assert.equal(findDish(r, "truck-vermicelli-noodles").item.price, 14);
  assert.equal(findDish(r, "vermicelli-noodles").item.price, 29);
});

test("a price with no date of its own is dated by ITS menu, never by the venue", () => {
  const r = folded();
  const [first, truck] = [r.menu[0], r.menu.at(-1)];
  assert.deepEqual([menuReading(r, first).verified, menuReading(r, first).verifiedBy], ["2026-08-16", "official-site"]);
  assert.deepEqual([menuReading(r, truck).verified, menuReading(r, truck).verifiedBy], ["2026-11-14", "in-store"]);
  // Not known stays not known: the venue's date is not borrowed.
  r.menus[1].verified = null;
  assert.equal(menuReading(r, truck).verified, null);
});

test("a dated price on the second menu carries the second menu's reading", () => {
  const r = folded();
  const dish = r.menu.at(-1).items.find((i) => i.dishId === "saigon-fried-rice");
  dish.price = [{ value: 14, recorded: "2026-10-01" }, { value: 15, recorded: "2026-11-14" }];
  const series = findDish(load(r), "saigon-fried-rice").item.priceSeries;
  assert.deepEqual(series.map((p) => p.method), ["in-store", "in-store"], "not the restaurant's official-site");
});

test("a venue with one menu, which is all of them, loads exactly as it did", () => {
  let checked = 0;
  for (const f of readdirSync(DIR).filter((n) => n.endsWith(".json"))) {
    const raw = JSON.parse(readFileSync(new URL(f, DIR), "utf8"));
    if (raw.menus) continue;
    checked++;
    for (const s of raw.menu || []) assert.equal(menuReading(raw, s), raw, f);
    assert.ok(!("menus" in load(raw)));
  }
  assert.ok(checked >= 60, `only ${checked} venues read`);
});

test("the price band still answers for the whole venue", () => {
  assert.ok(priceBand(load(folded())), "slice 3 decides whether a truck should move it");
});
