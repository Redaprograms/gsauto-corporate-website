import assert from "node:assert/strict";
import test from "node:test";
import { filterVehicles, parseCatalogQuery, sortVehicles } from "../src/lib/catalog.ts";
import { convertFromUsd, formatMoney, parseProviderRates } from "../src/lib/currency.ts";
import type { Vehicle } from "../src/types/vehicle.ts";

const base: Omit<Vehicle, "slug"> = {
  brand: "Test",
  model: "Car",
  bodyType: "suv",
  keySpecs: [],
  specGroups: [],
  images: [],
  availability: "on-request",
  source: { origin: "cms" },
};
const price = (amount: number) => ({ amount, currency: "USD" as const, basis: "FOB" as const, updatedAt: "2026-11-23" });
const cheap: Vehicle = { ...base, slug: "cheap", model: "A", price: price(9000) };
const dear: Vehicle = { ...base, slug: "dear", model: "B", price: price(30000) };
const onRequest: Vehicle = { ...base, slug: "on-request", model: "C" };

test("price range filter excludes vehicles without a price only when a bound is set", () => {
  assert.equal(filterVehicles([cheap, dear, onRequest], parseCatalogQuery({})).length, 3);
  const ranged = filterVehicles([cheap, dear, onRequest], parseCatalogQuery({ min: "10000" }));
  assert.deepEqual(ranged.map((v) => v.slug), ["dear"]);
});

test("swapped min and max are corrected", () => {
  const q = parseCatalogQuery({ min: "30 000", max: "5000" });
  assert.equal(q.min, 5000);
  assert.equal(q.max, 30000);
});

test("price sorting keeps price-on-request vehicles last", () => {
  assert.deepEqual(sortVehicles([onRequest, dear, cheap], "price-asc").map((v) => v.slug), ["cheap", "dear", "on-request"]);
  assert.deepEqual(sortVehicles([onRequest, cheap, dear], "price-desc").map((v) => v.slug), ["dear", "cheap", "on-request"]);
});

test("conversion falls back to null without a rate and rounds indications", () => {
  assert.equal(convertFromUsd(24800, "USD", null), 24800);
  assert.equal(convertFromUsd(24800, "EUR", null), null);
  assert.equal(convertFromUsd(24800, "CNY", { rates: { CNY: 7.1234 }, updatedAt: "" }), 177000);
});

test("provider payload is validated", () => {
  assert.equal(parseProviderRates({ result: "error" }), null);
  const parsed = parseProviderRates({ result: "success", base_code: "USD", rates: { EUR: 0.9, XYZ: 2 }, time_last_update_unix: 0 });
  assert.deepEqual(parsed?.rates, { EUR: 0.9 });
});

test("money is formatted per locale with Western digits in Arabic", () => {
  assert.equal(formatMoney("en", 24800, "USD"), "$24,800");
  assert.match(formatMoney("ar", 24800, "USD"), /24/);
});
