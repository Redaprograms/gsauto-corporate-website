/**
 * Data access for auction lots (Bid), parts (Mall) and news. Pages read only
 * from here. The real items are entered on the admin page.
 */
import { generatedNews } from "@/data/content.generated";
import { lots } from "@/data/auctions";
import { categories, products } from "@/data/mall";
import { sampleLots, sampleProducts } from "@/data/samples";
import { showSampleData } from "@/lib/site";
import type { AuctionLot, Localized, MallCategory, MallProduct, NewsCategory, NewsPost } from "@/types/commerce";

function allLots(): AuctionLot[] {
  return showSampleData ? [...lots, ...sampleLots] : lots;
}

/** Lots still open for bids at `now`, closing soonest first. */
export function getOpenLots(now = Date.now()): AuctionLot[] {
  return allLots()
    .filter((lot) => Date.parse(lot.closesAt) > now && Date.parse(lot.opensAt) <= now)
    .sort((a, b) => Date.parse(a.closesAt) - Date.parse(b.closesAt));
}

/** Every lot with a page (open, upcoming and closed). */
export function getLots(): AuctionLot[] {
  return allLots();
}

export function getLot(id: string): AuctionLot | undefined {
  return allLots().find((lot) => lot.id === id);
}

function allProducts(): MallProduct[] {
  return showSampleData ? [...products, ...sampleProducts] : products;
}

/** The categories to list: those with products (all of them while there are none). */
export function getMallCategories(): MallCategory[] {
  const all = allProducts();
  const used = categories.filter((c) => all.some((p) => p.category === c));
  return used.length ? used : [...categories];
}

export function getProducts(category?: MallCategory): MallProduct[] {
  const all = allProducts();
  return category ? all.filter((p) => p.category === category) : all;
}

export function getProduct(sku: string): MallProduct | undefined {
  return allProducts().find((p) => p.sku === sku);
}

/** News, newest first. */
export function getNews(category?: NewsCategory): NewsPost[] {
  return category ? generatedNews.filter((n) => n.category === category) : generatedNews;
}

export function getNewsPost(slug: string): NewsPost | undefined {
  return generatedNews.find((n) => n.slug === slug);
}

/** A text in the visitor's language, English when missing. */
export function inLocale(text: Localized | undefined, locale: string): string {
  if (!text) return "";
  return text[locale as keyof Localized] ?? text.en;
}

/** Paragraphs of a text (separated by empty lines; single line breaks kept). */
export function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
