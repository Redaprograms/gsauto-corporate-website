/**
 * Stores and their cars. Pages read stores only from here.
 */
import { STORES, type Store } from "@/data/stores";
import { sortVehicles } from "@/lib/catalog";
import { showSampleData } from "@/lib/site";
import { getAllVehicles } from "@/lib/vehicles";
import type { Vehicle } from "@/types/vehicle";

export type { Store };

/** Stores shown on this copy of the site: example stores only on preview copies. */
export function getStores(): Store[] {
  return STORES.filter((s) => !s.exampleBrands || showSampleData);
}

export function getStore(slug: string): Store | undefined {
  return getStores().find((s) => s.slug === slug);
}

/** The store selling a car (stock cars only). */
export function storeOf(v: Vehicle): Store | undefined {
  if (!v.stock) return undefined;
  const stores = getStores();
  return stores.find((s) => s.exampleBrands?.includes(v.brand)) ?? stores.find((s) => s.stockListName && s.stockListName === v.stock?.store);
}

/** A store's cars, in the catalog's default order. */
export function storeVehicles(store: Store): Vehicle[] {
  return sortVehicles(
    getAllVehicles().filter((v) => storeOf(v)?.slug === store.slug),
    "featured",
  );
}

/** A store text in the visitor's language, English when missing. */
export function localized(text: Store["name"], locale: string): string {
  return text[locale as keyof typeof text] ?? text.en;
}

/** Up to three letters for a store without a logo: "Example Store 1" → "ES1". */
export function storeInitials(store: Store): string {
  return store.name.en
    .split(/\s+/)
    .map((w) => (/^\d+$/.test(w) ? w : w[0]))
    .join("")
    .toUpperCase()
    .slice(0, 3);
}
