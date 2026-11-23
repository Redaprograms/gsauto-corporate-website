/**
 * Vehicle data model.
 *
 * The catalog is stored as structured data in `src/data/vehicles/` and is
 * completely independent from the presentation layer. Swap the loader in
 * `src/lib/vehicles.ts` to move to a CMS or database without touching pages.
 *
 * Rules (see docs/CONTENT-GUIDE.md):
 * - Never invent prices, stock quantities, availability or specifications.
 * - Leave optional fields out (or `null`) when the information is not verified.
 */

export const BODY_TYPES = [
  "sedan",
  "suv",
  "mpv",
  "van",
  "pickup",
  "hatchback",
  "sports",
] as const;
export type BodyType = (typeof BODY_TYPES)[number];

export const POWERTRAINS = ["bev", "phev", "erev", "hev", "gasoline", "diesel"] as const;
/**
 * - `bev`      Battery electric
 * - `phev`     Plug-in hybrid
 * - `erev`     Extended-range electric
 * - `hev`      Hybrid (self-charging)
 * - `gasoline` Internal combustion, petrol
 * - `diesel`   Internal combustion, diesel
 */
export type Powertrain = (typeof POWERTRAINS)[number];

/**
 * How the powertrain value was determined.
 * - `stated`            The source specification sheet states it explicitly.
 * - `model-designation` Derived from the official model designation (e.g. "EV", "DM-i").
 */
export type PowertrainBasis = "stated" | "model-designation";

/**
 * Availability is "on-request" by default. Only change it when the sales team
 * confirms the status — the website must not imply stock that does not exist.
 */
export const AVAILABILITY = ["on-request", "in-stock", "pre-order", "unavailable"] as const;
export type Availability = (typeof AVAILABILITY)[number];

export const KEY_SPEC_KEYS = [
  "dimensions",
  "wheelbase",
  "seats",
  "range",
  "battery",
  "power",
  "torque",
  "acceleration",
  "topSpeed",
  "engine",
  "transmission",
  "drive",
  "fuelConsumption",
  "charging",
  "curbWeight",
] as const;
export type KeySpecKey = (typeof KEY_SPEC_KEYS)[number];

export interface KeySpec {
  key: KeySpecKey;
  /** Value copied from the verified specification sheet (units included). */
  value: string;
}

export interface SpecItem {
  label: string;
  value: string;
}

export interface SpecGroup {
  title: string;
  items: SpecItem[];
}

export interface ImageCredit {
  author: string;
  license: string;
  licenseUrl?: string;
  /** Page where the original file and its license can be verified. */
  sourceUrl: string;
}

export interface VehicleImage {
  /** Public path, e.g. `/images/vehicles/byd-han-ev/1.jpg`. */
  src: string;
  alt: string;
  width: number;
  height: number;
  /**
   * - `official`        Supplied/approved by GSAUTO (photos of real stock, showroom, etc.)
   * - `representative`  Licensed photo of the same model, used until official photos are supplied
   */
  kind: "official" | "representative";
  /** Required for every non-official image. */
  credit?: ImageCredit;
}

/**
 * Incoterm the price refers to.
 * - `FOB` free on board at the Chinese port of loading
 * - `CIF` cost, insurance and freight to the destination port
 * - `EXW` ex works (collected from our yard)
 */
export const PRICE_BASES = ["FOB", "CIF", "EXW"] as const;
export type PriceBasis = (typeof PRICE_BASES)[number];

/**
 * Export price. Always stored in US dollars; the currency switcher shows an
 * approximate conversion. Only publish prices confirmed by the sales team.
 */
export interface VehiclePrice {
  /** Whole US dollars. */
  amount: number;
  currency: "USD";
  basis: PriceBasis;
  /** Show as "From …" (price of the entry trim). */
  from?: boolean;
  /** ISO date the price was confirmed. */
  updatedAt: string;
  /** Preview-only placeholder (see src/data/samples). Never shown in production. */
  sample?: boolean;
}

export interface VehicleSource {
  /** Where the data was migrated from. */
  origin: "legacy-website" | "company" | "cms";
  url?: string;
  /** ISO date when the data was captured. */
  retrievedAt?: string;
  /** Name exactly as it appeared on the legacy website (for traceability). */
  legacyName?: string;
}

export interface Vehicle {
  /** URL slug — stable, lowercase, kebab-case. */
  slug: string;
  /** Product id used by the legacy website (used for 301 redirects). */
  legacyId?: string;
  /** Legacy path, e.g. `/BYD-Han-EV-PG11001785` (used for 301 redirects). */
  legacyPath?: string;

  brand: string;
  model: string;
  variant?: string | null;

  bodyType: BodyType;
  powertrain?: Powertrain | null;
  powertrainBasis?: PowertrainBasis | null;

  /** Model year, only when stated by the source. */
  modelYear?: number | null;
  /** Launch date exactly as stated by the source (e.g. "February 2025"). */
  launchDate?: string | null;
  seats?: number | null;

  /** Short marketing description (English). Translations live in `translations`. */
  description?: string | null;
  /** Optional localized descriptions keyed by locale. */
  translations?: Partial<Record<string, { description?: string }>>;

  keySpecs: KeySpec[];
  specGroups: SpecGroup[];

  images: VehicleImage[];

  availability: Availability;
  /** Export price; leave out (or null) to show "Price on request". */
  price?: VehiclePrice | null;
  featured?: boolean;
  /** Display order for "featured" listings (lower first). */
  featuredRank?: number;

  source: VehicleSource;
  /** Internal data-quality notes. Never rendered publicly. */
  internalNotes?: string[];
}
