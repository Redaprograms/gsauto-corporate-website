import assert from "node:assert/strict";
import test from "node:test";
import { parseCatalogQuery, paginate, filterVehicles } from "../src/lib/catalog.ts";
import type { Vehicle } from "../src/types/vehicle.ts";

const vehicle: Vehicle = {
  slug: "test-suv",
  brand: "Test Brand",
  model: "Explorer",
  bodyType: "suv",
  powertrain: "bev",
  keySpecs: [],
  specGroups: [],
  images: [],
  availability: "on-request",
  source: { origin: "cms" },
};

test("catalog query sanitizes unknown filters", () => {
  const q = parseCatalogQuery({ type: "unknown", brand: "TEST BRAND", page: "-2" });
  assert.deepEqual(q.type, []);
  assert.equal(q.brand[0], "test-brand");
  assert.equal(q.page, 1);
});

test("catalog search and pagination work", () => {
  assert.equal(filterVehicles([vehicle], parseCatalogQuery({ q: "test explorer" })).length, 1);
  assert.equal(paginate([vehicle], 1, 12).total, 1);
});
