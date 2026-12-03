import { generatedLots } from "@/data/content.generated";
import type { AuctionLot } from "@/types/commerce";

/**
 * Auction lots, entered on the admin page (/admin, "竞拍"). The website lists
 * a lot from its opening time until it closes.
 */
export const lots: AuctionLot[] = generatedLots;
