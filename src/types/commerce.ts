/**
 * Auction lots (Bid) and parts & accessories (Mall).
 *
 * Buyers have no accounts: a bid or a parts order is sent as an inquiry and
 * confirmed by the GSAUTO team. All amounts are whole US dollars.
 */

export interface AuctionLot {
  /** Stable lot number shown to buyers, e.g. "L-2026-014". */
  id: string;
  title: string;
  /** Link to the catalog page when the model is listed there. */
  vehicleSlug?: string;
  condition: "new" | "used";
  year?: number;
  mileageKm?: number;
  /** Where the vehicle can be inspected, e.g. "Guangzhou yard". */
  location: string;
  images: { src: string; alt: string }[];
  /** Lowest bid accepted, in USD. */
  startingBid: number;
  /** ISO date-times. Bids are accepted until `closesAt`. */
  opensAt: string;
  closesAt: string;
  notes?: string;
  sample?: boolean;
}

export const MALL_CATEGORIES = ["ev-charging", "tyres-wheels", "maintenance", "body-lighting", "interior", "electronics"] as const;
export type MallCategory = (typeof MALL_CATEGORIES)[number];

export interface MallProduct {
  sku: string;
  name: string;
  category: MallCategory;
  image?: { src: string; alt: string };
  /** Unit price in USD; omit for "Price on request". */
  price?: number | null;
  /** Minimum order quantity. */
  moq?: number;
  /** Models or brands it fits, e.g. "BYD Han, BYD Seal". */
  fits?: string;
  sample?: boolean;
}
