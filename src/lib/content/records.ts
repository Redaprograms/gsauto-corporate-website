/**
 * News articles, auction lots and mall products as the admin page saves them
 * (data/news.json, data/lots.json, data/products.json on the server). The
 * import (scripts/import-cars.ts) turns them into what the website shows.
 *
 * No Node or React imports: used by the admin page, the server and the
 * import script alike.
 */
import type { MallCategory, NewsCategory } from "../../types/commerce.ts";
import type { LocalizedText } from "../stock/records.ts";

/** A news article's, lot's or product's ID: also its web address and photo folder. */
export const CONTENT_ID = /^(?=.{1,60}$)[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/;

export const CONTENT_KINDS = ["news", "lots", "products"] as const;
export type ContentKind = (typeof CONTENT_KINDS)[number];

interface Stamped {
  id: string;
  /** Not shown on the website while true. */
  hidden?: boolean;
  addedAt?: string;
  updatedAt?: string;
}

export interface NewsRecord extends Stamped {
  category: NewsCategory;
  /** YYYY-MM-DD */
  date: string;
  title: LocalizedText;
  summary: LocalizedText;
  body: LocalizedText;
}

export interface LotRecord extends Stamped {
  title: LocalizedText;
  condition: "new" | "used";
  year: number | null;
  mileageKm: number | null;
  location: LocalizedText;
  /** USD */
  startingBid: number;
  /** China time, e.g. 2026-12-10T18:00:00+08:00 */
  opensAt: string;
  closesAt: string;
  notes: LocalizedText;
  /** A car of the stock (its stock ID): the lot links to it and uses its photos when it has none. */
  car: string | null;
}

export interface ProductRecord extends Stamped {
  name: LocalizedText;
  description: LocalizedText;
  category: MallCategory;
  partNumber: string | null;
  brand: string | null;
  fits: string | null;
  /** USD; null = price on request. */
  price: number | null;
  moq: number | null;
}

export type ContentRecord = NewsRecord | LotRecord | ProductRecord;
export type RecordOf<K extends ContentKind> = K extends "news" ? NewsRecord : K extends "lots" ? LotRecord : ProductRecord;

/** Where each kind's photos are, in the data folder: <folder>/<id>/. */
export const PHOTO_FOLDERS: Record<ContentKind, string> = { news: "news-photos", lots: "lot-photos", products: "product-photos" };

/** "Closed", "open" or "not yet open" at `now`. */
export function lotState(lot: Pick<LotRecord, "opensAt" | "closesAt">, now = Date.now()): "upcoming" | "open" | "closed" {
  if (Date.parse(lot.closesAt) <= now) return "closed";
  return Date.parse(lot.opensAt) > now ? "upcoming" : "open";
}
