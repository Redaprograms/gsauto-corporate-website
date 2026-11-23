/**
 * Pure catalog query logic: parse URL search params → filter → sort → paginate.
 *
 * Kept free of Next.js / React imports so it is unit-testable with Node's
 * built-in test runner and reusable if the data later comes from a CMS/API.
 */
import { BODY_TYPES, POWERTRAINS, type BodyType, type Powertrain, type Vehicle } from "../types/vehicle.ts";

export const SORT_KEYS = ["featured", "name-asc", "name-desc", "brand", "newest"] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export const PAGE_SIZE = 12;

export interface CatalogQuery {
  q: string;
  type: BodyType[];
  brand: string[]; // brand slugs, lowercase
  power: Powertrain[];
  sort: SortKey;
  page: number;
}

export const EMPTY_QUERY: CatalogQuery = { q: "", type: [], brand: [], power: [], sort: "featured", page: 1 };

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
  return brand
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Parse and sanitize search params. Unknown values are dropped. */
export function parseCatalogQuery(params: RawParams): CatalogQuery {
  const type = unique(list(params.type).filter((t): t is BodyType => (BODY_TYPES as readonly string[]).includes(t)));
  const power = unique(list(params.power).filter((p): p is Powertrain => (POWERTRAINS as readonly string[]).includes(p)));
  const brand = unique(list(params.brand).map(brandKey).filter(Boolean)).slice(0, 20);
  const sortRaw = first(params.sort);
  const sort = (SORT_KEYS as readonly string[]).includes(sortRaw) ? (sortRaw as SortKey) : "featured";
  const pageNum = Number.parseInt(first(params.page), 10);
  const page = Number.isFinite(pageNum) && pageNum > 0 ? Math.min(pageNum, 1000) : 1;
  const q = first(params.q).trim().slice(0, 80);
  return { q, type, brand, power, sort, page };
}

/** Serialize a query back to a search string (without "?"). Defaults are omitted. */
export function toSearchString(query: Partial<CatalogQuery>): string {
  const sp = new URLSearchParams();
  if (query.q) sp.set("q", query.q);
  if (query.type?.length) sp.set("type", query.type.join(","));
  if (query.brand?.length) sp.set("brand", query.brand.join(","));
  if (query.power?.length) sp.set("power", query.power.join(","));
  if (query.sort && query.sort !== "featured") sp.set("sort", query.sort);
  if (query.page && query.page > 1) sp.set("page", String(query.page));
  return sp.toString();
}

export function hasActiveFilters(q: CatalogQuery): boolean {
  return Boolean(q.q || q.type.length || q.brand.length || q.power.length);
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
  const haystack = compact([v.brand, v.model, v.variant ?? "", v.source.legacyName ?? "", v.bodyType].join(" "));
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
    case "name-asc":
      return list.sort(byName);
    case "name-desc":
      return list.sort((a, b) => byName(b, a));
    case "brand":
      return list.sort((a, b) => a.brand.localeCompare(b.brand, "en", { sensitivity: "base" }) || byName(a, b));
    case "newest":
      return list.sort((a, b) => (b.modelYear ?? 0) - (a.modelYear ?? 0) || byName(a, b));
    case "featured":
    default:
      return list.sort((a, b) => {
        const fa = a.featured ? (a.featuredRank ?? 50) : 1000;
        const fb = b.featured ? (b.featuredRank ?? 50) : 1000;
        // Vehicles with photography first, then those with full specifications.
        const pa = (a.images.length ? 0 : 2) + (a.specGroups.length ? 0 : 1);
        const pb = (b.images.length ? 0 : 2) + (b.specGroups.length ? 0 : 1);
        return fa - fb || pa - pb || byName(a, b);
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
  const type: Partial<Record<BodyType, number>> = {};
  const power: Partial<Record<Powertrain, number>> = {};
  const brand: Record<string, number> = {};
  for (const v of filterVehicles(vehicles, { ...q, type: [] })) type[v.bodyType] = (type[v.bodyType] ?? 0) + 1;
  for (const v of filterVehicles(vehicles, { ...q, power: [] }))
    if (v.powertrain) power[v.powertrain] = (power[v.powertrain] ?? 0) + 1;
  for (const v of filterVehicles(vehicles, { ...q, brand: [] })) brand[brandKey(v.brand)] = (brand[brandKey(v.brand)] ?? 0) + 1;
  return { type, power, brand };
}

function unique<T>(arr: T[]): T[] {
  return [...new Set(arr)];
}
