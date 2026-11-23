/**
 * Vehicle data access.
 *
 * This module is the ONLY place pages read vehicle data from. Today it reads
 * the local records in `src/data/vehicles/index.ts`. To move to a CMS or a
 * database later, re-implement these functions (they can become async) and the
 * pages keep working unchanged.
 */
import { samplePrices } from "@/data/samples";
import { vehicles } from "@/data/vehicles";
import { brandKey } from "@/lib/catalog";
import { showSampleData } from "@/lib/site";
import type { BodyType, Vehicle } from "@/types/vehicle";

// Preview deployments may fill missing prices with labelled sample prices.
const allVehicles: Vehicle[] = showSampleData
  ? vehicles.map((v) => (v.price || !samplePrices[v.slug] ? v : { ...v, price: samplePrices[v.slug] }))
  : vehicles;

export function getAllVehicles(): Vehicle[] {
  return allVehicles;
}

export function getVehicle(slug: string): Vehicle | undefined {
  return allVehicles.find((v) => v.slug === slug);
}

export function getFeaturedVehicles(limit = 8): Vehicle[] {
  const featured = allVehicles
    .filter((v) => v.featured)
    .sort((a, b) => (a.featuredRank ?? 50) - (b.featuredRank ?? 50));
  if (featured.length >= limit) return featured.slice(0, limit);
  // Top up with vehicles that have photography, so the homepage never looks sparse.
  const rest = allVehicles.filter((v) => !v.featured && v.images.length > 0);
  return [...featured, ...rest].slice(0, limit);
}

/** Same body type first, then same brand, preferring vehicles with photos. */
export function getRelatedVehicles(vehicle: Vehicle, limit = 4): Vehicle[] {
  const score = (v: Vehicle) =>
    (v.bodyType === vehicle.bodyType ? 4 : 0) +
    (v.brand === vehicle.brand ? 2 : 0) +
    (v.powertrain && v.powertrain === vehicle.powertrain ? 1 : 0) +
    (v.images.length ? 1 : 0);
  return allVehicles
    .filter((v) => v.slug !== vehicle.slug)
    .map((v) => ({ v, s: score(v) }))
    .sort((a, b) => b.s - a.s || a.v.slug.localeCompare(b.v.slug))
    .slice(0, limit)
    .map(({ v }) => v);
}

export interface BrandSummary {
  name: string;
  key: string;
  count: number;
}

export function getBrands(): BrandSummary[] {
  const map = new Map<string, BrandSummary>();
  for (const v of allVehicles) {
    const key = brandKey(v.brand);
    const entry = map.get(key) ?? { name: v.brand, key, count: 0 };
    entry.count += 1;
    map.set(key, entry);
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
}

export function getBodyTypeCounts(): Record<BodyType, number> {
  const counts = { sedan: 0, suv: 0, mpv: 0, van: 0, pickup: 0, hatchback: 0, sports: 0 } satisfies Record<BodyType, number>;
  for (const v of allVehicles) counts[v.bodyType] += 1;
  return counts;
}

/** Localized description with English fallback. */
export function vehicleDescription(v: Vehicle, locale: string): string | null {
  return v.translations?.[locale]?.description ?? v.description ?? null;
}
