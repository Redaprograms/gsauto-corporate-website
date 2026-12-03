/**
 * Auction lots (Bid), parts & accessories (Mall) and news articles, as the
 * website shows them. They are entered on the admin page (/admin) and written
 * to src/data/content.generated.ts by the import.
 *
 * Buyers have no accounts: a bid or a parts order is sent as an inquiry and
 * confirmed by the GSAUTO team. All amounts are whole US dollars.
 */

/** A text in English (always) and the other languages entered. */
export type Localized = { en: string } & Partial<Record<"zh" | "fr" | "ar" | "ru", string>>;

export interface WebImage {
  src: string;
  alt: string;
  width?: number;
  height?: number;
}

export interface AuctionLot {
  /** Stable lot number shown to buyers, e.g. "L-2026-014". */
  id: string;
  title: Localized;
  /** Link to the car's page when the lot is a car listed on the website. */
  vehicleSlug?: string;
  condition: "new" | "used";
  year?: number;
  mileageKm?: number;
  /** Where the vehicle can be inspected, e.g. "Guangzhou". */
  location: Localized;
  images: WebImage[];
  /** Lowest bid accepted, in USD. */
  startingBid: number;
  /** ISO date-times. Bids are accepted until `closesAt`. */
  opensAt: string;
  closesAt: string;
  notes?: Localized;
  sample?: boolean;
}

export const MALL_CATEGORIES = ["ev-charging", "spare-parts", "maintenance", "tyres-wheels", "body-lighting", "interior", "electronics"] as const;
export type MallCategory = (typeof MALL_CATEGORIES)[number];

export interface MallProduct {
  /** Product number, also its web address: /mall/<sku>. */
  sku: string;
  name: Localized;
  description?: Localized;
  category: MallCategory;
  images: WebImage[];
  /** Unit price in USD; omit for "Price on request". */
  price?: number | null;
  /** Minimum order quantity. */
  moq?: number;
  /** Models or brands it fits, e.g. "BYD Han, BYD Seal". */
  fits?: string;
  /** The manufacturer's part number (OE number). */
  partNumber?: string;
  brand?: string;
  sample?: boolean;
}

export const NEWS_CATEGORIES = ["company", "industry", "guides"] as const;
export type NewsCategory = (typeof NEWS_CATEGORIES)[number];

export interface NewsPost {
  /** Web address: /news/<slug>. */
  slug: string;
  category: NewsCategory;
  /** Publication date, YYYY-MM-DD. */
  date: string;
  title: Localized;
  summary?: Localized;
  /** Paragraphs separated by an empty line. */
  body: Localized;
  /** The first is the cover. */
  images: WebImage[];
}
