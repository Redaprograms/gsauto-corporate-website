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
  "ev-van",
  "pickup",
  "truck",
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

/** Currencies a price can be stored in. */
export const PRICE_CURRENCIES = ["USD", "CNY"] as const;
export type PriceCurrency = (typeof PRICE_CURRENCIES)[number];

/**
 * Vehicle price. Catalog models are priced in US dollars; cars from the yard
 * stock list are priced in Chinese yuan. The currency switcher shows an
 * approximate conversion. Only publish prices confirmed by the sales team.
 */
export interface VehiclePrice {
  /** Whole units of `currency`. */
  amount: number;
  currency: PriceCurrency;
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
  origin: "legacy-website" | "company" | "inventory" | "cms";
  url?: string;
  /** ISO date when the data was captured. */
  retrievedAt?: string;
  /** Name exactly as it appeared on the legacy website (for traceability). */
  legacyName?: string;
}

export const CONDITIONS = ["new", "used"] as const;
export type Condition = (typeof CONDITIONS)[number];

export const TRANSMISSIONS = ["automatic", "manual", "dct", "cvt", "single-speed"] as const;
export type Transmission = (typeof TRANSMISSIONS)[number];

export const DRIVES = ["2wd", "4wd"] as const;
export type Drive = (typeof DRIVES)[number];

export const EMISSION_STANDARDS = ["china-4", "china-5", "china-6", "euro-4"] as const;
export type EmissionStandard = (typeof EMISSION_STANDARDS)[number];

/**
 * A specific car in the GSAUTO yard, imported from `Car-inventory.xlsx` by
 * `npm run cars:import`. Catalog models (factory orders) have no stock info.
 */
export interface StockInfo {
  /** Stock number from the inventory file, e.g. "A0080". */
  id: string;
  condition: Condition;
  mileageKm: number | null;
  /** First registration, "YYYY-MM". */
  registered: string | null;
  /** Production date, "YYYY-MM". */
  manufactured: string | null;
  /** Engine as written in the inventory, e.g. "1.5T". */
  engine: string | null;
  emission: EmissionStandard | null;
  transmission: Transmission | null;
  drive: Drive | null;
  /** Trim in English (shown in every language except Chinese). */
  trim: string;
  /** Model and trim exactly as written in the inventory (shown in Chinese). */
  originalName: string;
  reserved: boolean;
  /** Manufacturer's price in China when new, in CNY. */
  msrpCny: number | null;
  /** Where the car is (from the 车源地 column); null = our Guangzhou yard. */
  location?: { zh: string; en: string } | null;
  /** Web address (slug) of the store selling the car (see src/data/stores.ts). */
  store?: string | null;
  /** Position in the car list. Higher = added later = shown first. */
  row?: number;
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
  /**
   * Optional translations keyed by locale: description, and the brand and
   * model names where the language writes them differently (e.g. Chinese
   * 比亚迪 汉EV for BYD Han EV). Without them the English names are shown.
   */
  translations?: Partial<Record<string, { description?: string; brand?: string; model?: string }>>;

  keySpecs: KeySpec[];
  specGroups: SpecGroup[];

  images: VehicleImage[];

  availability: Availability;
  /** Export price; leave out (or null) to show "Price on request". */
  price?: VehiclePrice | null;
  /**
   * Manufacturer's guide price in China (指导价) of the version shown, in CNY.
   * Shown as "New price in China" next to the export price; never the export price.
   */
  msrpCny?: number | null;
  /** Short reference shown to buyers, e.g. "GS-RC-EC75-C". Defaults to one built from the slug. */
  reference?: string;
  featured?: boolean;
  /** Display order for "featured" listings (lower first). */
  featuredRank?: number;

  /** Present for specific cars from the yard stock list. */
  stock?: StockInfo;

  source: VehicleSource;
  /** Internal data-quality notes. Never rendered publicly. */
  internalNotes?: string[];
}
