import assert from "node:assert/strict";
import test from "node:test";
import { filterVehicles, parseCatalogQuery, priceInUsd, sortVehicles } from "../src/lib/catalog.ts";
import { convertAmount, REFERENCE_CNY_PER_USD } from "../src/lib/currency.ts";
import { stockCars } from "../src/data/stock/cars.generated.ts";
import type { StockInfo, Vehicle } from "../src/types/vehicle.ts";

const stockInfo = (id: string, mileageKm: number | null): StockInfo => ({
  id,
  condition: "used",
  mileageKm,
  registered: "2022-05",
  manufactured: null,
  engine: null,
  emission: null,
  transmission: null,
  drive: null,
  trim: "",
  originalName: id,
  reserved: false,
  msrpCny: null,
});
const base: Omit<Vehicle, "slug"> = { brand: "Test", model: "Car", bodyType: "suv", keySpecs: [], specGroups: [], images: [], availability: "in-stock", source: { origin: "inventory" } };
const lowKm: Vehicle = { ...base, slug: "low", stock: stockInfo("A1", 8000), price: { amount: 71_000, currency: "CNY", basis: "EXW", updatedAt: "2026-11-23" } };
const highKm: Vehicle = { ...base, slug: "high", stock: stockInfo("A2", 120_000) };
const model: Vehicle = { ...base, slug: "model", availability: "on-request" };

test("condition filter treats catalog models as new", () => {
  assert.deepEqual(filterVehicles([lowKm, highKm, model], parseCatalogQuery({ cond: "used" })).map((v) => v.slug), ["low", "high"]);
  assert.deepEqual(filterVehicles([lowKm, highKm, model], parseCatalogQuery({ cond: "new" })).map((v) => v.slug), ["model"]);
});

test("mileage filter and sort", () => {
  assert.deepEqual(filterVehicles([lowKm, highKm], parseCatalogQuery({ km: "50000" })).map((v) => v.slug), ["low"]);
  assert.deepEqual(sortVehicles([highKm, lowKm, model], "mileage-asc").map((v) => v.slug), ["model", "low", "high"]);
});

test("yuan prices are filtered in approximate dollars", () => {
  assert.equal(priceInUsd(lowKm), Math.round(71_000 / REFERENCE_CNY_PER_USD));
  assert.deepEqual(filterVehicles([lowKm], parseCatalogQuery({ max: "15000" })).length, 1);
  assert.deepEqual(filterVehicles([lowKm], parseCatalogQuery({ max: "5000" })).length, 0);
});

test("currency conversion between any two currencies", () => {
  const rates = { rates: { CNY: 7, EUR: 0.9 }, updatedAt: "" };
  assert.equal(convertAmount(70_000, "CNY", "USD", rates), 10_000);
  assert.equal(convertAmount(70_000, "CNY", "EUR", rates), 9_000);
  assert.equal(convertAmount(70_000, "CNY", "CNY", null), 70_000);
  assert.equal(convertAmount(70_000, "CNY", "USD", null), null);
});

test("imported stock never exposes private fields", () => {
  const text = JSON.stringify(stockCars);
  // Staff names and private columns from the stock list.
  for (const forbidden of ["底价", "议价", "评估师", "叶颂凌", "陈建锋", "罗才林", "收购"]) assert.equal(text.includes(forbidden), false, forbidden);
  const keys = new Set<string>();
  JSON.parse(text, (key, value) => (keys.add(key.toLowerCase()), value));
  for (const forbidden of ["vin", "plate", "minprice", "purchasedate", "appraiser", "daysinstock"]) assert.equal(keys.has(forbidden), false, forbidden);
  const slugs = new Set(stockCars.map((c) => c.slug));
  assert.equal(slugs.size, stockCars.length, "slugs are unique");
});

test("default order: pinned models, then the newest stock list rows first", () => {
  const pinned: Vehicle = { ...model, slug: "pinned", featured: true, featuredRank: 1 };
  const older: Vehicle = { ...base, slug: "older", stock: { ...stockInfo("A3", 1000), row: 5 } };
  const newer: Vehicle = { ...base, slug: "newer", stock: { ...stockInfo("A4", 1000), row: 90 } };
  assert.deepEqual(sortVehicles([older, model, newer, pinned], "featured").map((v) => v.slug), ["pinned", "newer", "older", "model"]);
});
