/**
 * Data access for auction lots (Bid) and parts (Mall). Pages read only from
 * here, so the source can later move to a CMS or database.
 */
import { lots } from "@/data/auctions";
import { categories, products } from "@/data/mall";
import { sampleLots, sampleProducts } from "@/data/samples";
import { showSampleData } from "@/lib/site";
import type { AuctionLot, MallCategory, MallProduct } from "@/types/commerce";

function allLots(): AuctionLot[] {
  return showSampleData ? [...lots, ...sampleLots] : lots;
}

/** Lots still open for bids at `now`, closing soonest first. */
export function getOpenLots(now = Date.now()): AuctionLot[] {
  return allLots()
    .filter((lot) => Date.parse(lot.closesAt) > now && Date.parse(lot.opensAt) <= now)
    .sort((a, b) => Date.parse(a.closesAt) - Date.parse(b.closesAt));
}

export function getLot(id: string): AuctionLot | undefined {
  return allLots().find((lot) => lot.id === id);
}

export function getMallCategories(): MallCategory[] {
  return categories;
}

export function getProducts(category?: MallCategory): MallProduct[] {
  const all = showSampleData ? [...products, ...sampleProducts] : products;
  return category ? all.filter((p) => p.category === category) : all;
}
