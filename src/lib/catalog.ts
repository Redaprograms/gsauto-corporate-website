/**
 * Pure catalog query logic: parse URL search params → filter → sort → paginate.
 *
 * Kept free of Next.js / React imports so it is unit-testable with Node's
 * built-in test runner and reusable if the data later comes from a CMS/API.
 */
import { BRAND_NAMES } from "../data/brands.ts";
import { REFERENCE_CNY_PER_USD } from "./currency.ts";
import { BODY_TYPES, CONDITIONS, POWERTRAINS, type BodyType, type Condition, type Powertrain, type Vehicle } from "../types/vehicle.ts";

export const SORT_KEYS = ["featured", "price-asc", "price-desc", "newest", "mileage-asc", "name-asc", "name-desc", "brand"] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export const PAGE_SIZE = 12;

export interface CatalogQuery {
  q: string;
  type: BodyType[];
  brand: string[]; // brand slugs, lowercase
  power: Powertrain[];
  cond: Condition[];
  /** Maximum mileage in km; null = no bound. */
  km: number | null;
  /** Price range in whole USD; null = no bound. */
  min: number | null;
  max: number | null;
  sort: SortKey;
  page: number;
}

export const EMPTY_QUERY: CatalogQuery = { q: "", type: [], brand: [], power: [], cond: [], km: null, min: null, max: null, sort: "featured", page: 1 };

/** Mileage options offered in the filter (km). */
export const MILEAGE_STEPS = [10_000, 30_000, 50_000, 100_000, 150_000];

/** Condition of a vehicle: catalog models are new cars sourced to order. */
export function conditionOf(v: Vehicle): Condition {
  return v.stock?.condition ?? "new";
}

type RawParams = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string {
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

function list(v: string | string[] | undefined): string[] {
  const values = Array.isArray(v) ? v : v ? [v] : [];
  return values
    .flatMap((s) => s.split(","))
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function brandKey(brand: string): string {
  const key = brand
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  // Names without Latin letters (e.g. a brand written only in Chinese) still
  // need a web-safe key.
  return key || `b${Array.from(brand, (c) => c.codePointAt(0)!.toString(36)).join("")}`;
}

/** Parse and sanitize search params. Unknown values are dropped. */
export function parseCatalogQuery(params: RawParams): CatalogQuery {
  const type = unique(list(params.type).filter((t): t is BodyType => (BODY_TYPES as readonly string[]).includes(t)));
  const power = unique(list(params.power).filter((p): p is Powertrain => (POWERTRAINS as readonly string[]).includes(p)));
  const cond = unique(list(params.cond).filter((c): c is Condition => (CONDITIONS as readonly string[]).includes(c)));
  const brand = unique(list(params.brand).map(brandKey).filter(Boolean)).slice(0, 40);
  const km = amount(first(params.km));
  const sortRaw = first(params.sort);
  const sort = (SORT_KEYS as readonly string[]).includes(sortRaw) ? (sortRaw as SortKey) : "featured";
  const pageNum = Number.parseInt(first(params.page), 10);
  const page = Number.isFinite(pageNum) && pageNum > 0 ? Math.min(pageNum, 1000) : 1;
  const q = first(params.q).trim().slice(0, 80);
  let min = amount(first(params.min));
  let max = amount(first(params.max));
  if (min != null && max != null && min > max) [min, max] = [max, min];
  return { q, type, brand, power, cond, km, min, max, sort, page };
}

/** Serialize a query back to a search string (without "?"). Defaults are omitted. */
export function toSearchString(query: Partial<CatalogQuery>): string {
  const sp = new URLSearchParams();
  if (query.q) sp.set("q", query.q);
  if (query.type?.length) sp.set("type", query.type.join(","));
  if (query.brand?.length) sp.set("brand", query.brand.join(","));
  if (query.power?.length) sp.set("power", query.power.join(","));
  if (query.cond?.length) sp.set("cond", query.cond.join(","));
  if (query.km != null) sp.set("km", String(query.km));
  if (query.min != null) sp.set("min", String(query.min));
  if (query.max != null) sp.set("max", String(query.max));
  if (query.sort && query.sort !== "featured") sp.set("sort", query.sort);
  if (query.page && query.page > 1) sp.set("page", String(query.page));
  return sp.toString();
}

export function hasActiveFilters(q: CatalogQuery): boolean {
  return Boolean(q.q || q.type.length || q.brand.length || q.power.length || q.cond.length || q.km != null || q.min != null || q.max != null);
}

/** Lowercase alphanumeric "fingerprint" so "song plus dmi" matches "Song PLUS DM-i". */
function compact(s: string): string {
  return s
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9一-鿿؀-ۿ]+/g, "");
}

export function matchesSearch(v: Vehicle, q: string): boolean {
  if (!q) return true;
  const haystack = compact(
    [v.brand, v.model, v.variant ?? "", v.source.legacyName ?? "", v.bodyType, v.stock?.id ?? "", v.stock?.originalName ?? "", v.modelYear ?? "", ...Object.values(BRAND_NAMES[v.brand] ?? {}), ...Object.values(v.translations ?? {}).flatMap((t) => [t?.brand ?? "", t?.model ?? ""])].join(" "),
  );
  return q
    .split(/\s+/)
    .map(compact)
    .filter(Boolean)
    .every((token) => haystack.includes(token));
}

export function filterVehicles(vehicles: Vehicle[], q: CatalogQuery): Vehicle[] {
  return vehicles.filter(
    (v) =>
      (q.type.length === 0 || q.type.includes(v.bodyType)) &&
      (q.brand.length === 0 || q.brand.includes(brandKey(v.brand))) &&
      (q.power.length === 0 || (v.powertrain != null && q.power.includes(v.powertrain))) &&
      (q.cond.length === 0 || q.cond.includes(conditionOf(v))) &&
      (q.km == null || (v.stock?.mileageKm != null && v.stock.mileageKm <= q.km) || conditionOf(v) === "new") &&
      inPriceRange(v, q.min, q.max) &&
      matchesSearch(v, q.q),
  );
}

const byName = (a: Vehicle, b: Vehicle) =>
  `${a.brand} ${a.model} ${a.variant ?? ""}`.localeCompare(`${b.brand} ${b.model} ${b.variant ?? ""}`, "en", {
    sensitivity: "base",
    numeric: true,
  });

export function sortVehicles(vehicles: Vehicle[], sort: SortKey): Vehicle[] {
  const list = [...vehicles];
  switch (sort) {
    case "price-asc":
      return list.sort((a, b) => byPrice(a, b, 1) || byName(a, b));
    case "price-desc":
      return list.sort((a, b) => byPrice(a, b, -1) || byName(a, b));
    case "name-asc":
      return list.sort(byName);
    case "name-desc":
      return list.sort((a, b) => byName(b, a));
    case "brand":
      return list.sort((a, b) => a.brand.localeCompare(b.brand, "en", { sensitivity: "base" }) || byName(a, b));
    case "newest":
      return list.sort((a, b) => (b.modelYear ?? 0) - (a.modelYear ?? 0) || byName(a, b));
    case "mileage-asc":
      return list.sort((a, b) => mileage(a) - mileage(b) || byName(a, b));
    case "featured":
    default:
      return list.sort((a, b) => {
        // Pinned catalog models first (featuredRank), then the yard stock with
        // the newest cars first: the lower a car's row in the stock list
        // (added later), the higher it is shown. Other models come last.
        const fa = a.featured ? (a.featuredRank ?? 50) : 1000;
        const fb = b.featured ? (b.featuredRank ?? 50) : 1000;
        return fa - fb || (b.stock?.row ?? -1) - (a.stock?.row ?? -1);
      });
  }
}

export interface Page<T> {
  items: T[];
  page: number;
  pageCount: number;
  total: number;
  from: number;
  to: number;
}

export function paginate<T>(items: T[], page: number, size = PAGE_SIZE): Page<T> {
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / size));
  const current = Math.min(Math.max(1, page), pageCount);
  const start = (current - 1) * size;
  const slice = items.slice(start, start + size);
  return { items: slice, page: current, pageCount, total, from: total ? start + 1 : 0, to: start + slice.length };
}

export function runCatalogQuery(vehicles: Vehicle[], q: CatalogQuery, size = PAGE_SIZE): Page<Vehicle> {
  return paginate(sortVehicles(filterVehicles(vehicles, q), q.sort), q.page, size);
}

/** Facet counts given the other active filters (so counts reflect what a click would yield). */
export function facetCounts(vehicles: Vehicle[], q: CatalogQuery) {
  const cond: Partial<Record<Condition, number>> = {};
  for (const v of filterVehicles(vehicles, { ...q, cond: [] })) cond[conditionOf(v)] = (cond[conditionOf(v)] ?? 0) + 1;
  const type: Partial<Record<BodyType, number>> = {};
  const power: Partial<Record<Powertrain, number>> = {};
  const brand: Record<string, number> = {};
  for (const v of filterVehicles(vehicles, { ...q, type: [] })) type[v.bodyType] = (type[v.bodyType] ?? 0) + 1;
  for (const v of filterVehicles(vehicles, { ...q, power: [] }))
    if (v.powertrain) power[v.powertrain] = (power[v.powertrain] ?? 0) + 1;
  for (const v of filterVehicles(vehicles, { ...q, brand: [] })) brand[brandKey(v.brand)] = (brand[brandKey(v.brand)] ?? 0) + 1;
  return { type, power, brand, cond };
}

/** Price in (approximate) US dollars, for filtering and sorting only. */
export function priceInUsd(v: Vehicle): number | null {
  if (!v.price) return null;
  return v.price.currency === "CNY" ? Math.round(v.price.amount / REFERENCE_CNY_PER_USD) : v.price.amount;
}

/** New cars count as 0 km; unknown mileage sorts last. */
function mileage(v: Vehicle): number {
  if (conditionOf(v) === "new") return 0;
  return v.stock?.mileageKm ?? Number.MAX_SAFE_INTEGER;
}

/** Vehicles without a price only match when no price bound is set. */
function inPriceRange(v: Vehicle, min: number | null, max: number | null): boolean {
  if (min == null && max == null) return true;
  const price = priceInUsd(v);
  if (price == null) return false;
  return (min == null || price >= min) && (max == null || price <= max);
}

/** Priced vehicles first (in the given direction), then "price on request". */
function byPrice(a: Vehicle, b: Vehicle, direction: 1 | -1): number {
  const pa = priceInUsd(a);
  const pb = priceInUsd(b);
  if (pa == null && pb == null) return 0;
  if (pa == null) return 1;
  if (pb == null) return -1;
  return (pa - pb) * direction;
}

function amount(raw: string): number | null {
  const n = Number.parseInt(raw.replace(/[^\d]/g, ""), 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 10_000_000) : null;
}

function unique<T>(arr: T[]): T[] {
  return [...new Set(arr)];
}
