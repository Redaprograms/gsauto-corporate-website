import assert from "node:assert/strict";
import test from "node:test";
import { stockCars } from "../src/data/stock/cars.generated.ts";
import { STORES } from "../src/data/stores.ts";

test("store web addresses are unique and well formed", () => {
  const slugs = STORES.map((s) => s.slug);
  assert.equal(new Set(slugs).size, slugs.length, "two stores share a slug");
  for (const slug of slugs) assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `bad slug "${slug}"`);
});

test("every real store has an English name and description", () => {
  for (const store of STORES.filter((s) => !s.exampleBrands)) {
    assert.ok(store.name.en && store.description.en, `${store.slug}: English name and description are required`);
  }
});

test("every car's store exists", () => {
  const known = new Set(STORES.map((s) => s.slug));
  for (const car of stockCars) {
    if (car.stock?.store) assert.ok(known.has(car.stock.store), `${car.stock.id}: store "${car.stock.store}" does not exist`);
  }
});
