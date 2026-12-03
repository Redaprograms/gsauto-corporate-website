/**
 * News articles, auction lots and mall products edited on the admin page:
 * data/news.json, data/lots.json and data/products.json. Like the cars and
 * stores, each change keeps a copy of the previous file in data/history,
 * checks what was typed, and asks the server to publish.
 */
import { z } from "zod";
import { type ContentKind, type LotRecord, type NewsRecord, type ProductRecord, type RecordOf } from "@/lib/content/records";
import { slugify, STOCK_ID } from "@/lib/stock/records";
import { MALL_CATEGORIES, NEWS_CATEGORIES } from "@/types/commerce";
import { AdminError, ownerDir, readJson, toTrash, type Owner } from "./data";
import { paths } from "./paths";
import { amount, check, localized, locked, optionalText, readCars, writeWithBackup } from "./records";

const FILES: Record<ContentKind, string> = { news: paths.news, lots: paths.lots, products: paths.products };

/** The photo owner of an item (for the photo functions in ./data). */
export const ownerOf = (kind: ContentKind, id: string): Owner => (kind === "news" ? { news: id } : kind === "lots" ? { lot: id } : { product: id });

export async function readItems<K extends ContentKind>(kind: K): Promise<RecordOf<K>[]> {
  return (await readJson<{ items: RecordOf<K>[] }>(FILES[kind]))?.items ?? [];
}

const saveItems = (kind: ContentKind, items: unknown[]) => writeWithBackup(FILES[kind], { items });

// ------------------------------------------------------------- checking

const hidden = z.boolean().default(false);
/** China time, as the admin page sends it: 2026-12-10T18:00:00+08:00 */
const chinaTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+08:00$/).refine((v) => !Number.isNaN(Date.parse(v)));
const whole = (min: number, max: number) => z.number().int().min(min).max(max).nullish().transform((v) => v ?? null);

const schemas = {
  news: z.object({
    category: z.enum(NEWS_CATEGORIES),
    date: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/),
    title: localized(160),
    summary: localized(400),
    body: localized(20000),
    hidden,
  }),
  lots: z.object({
    title: localized(120),
    condition: z.enum(["new", "used"]),
    year: whole(1990, 2040),
    mileageKm: amount(5_000_000).transform((v) => (v == null ? null : Math.round(v))),
    location: localized(80),
    startingBid: z.number().int().min(1).max(1_000_000_000),
    opensAt: chinaTime,
    closesAt: chinaTime,
    notes: localized(1000),
    car: z.string().trim().regex(STOCK_ID).nullish().or(z.literal("").transform(() => null)).transform((v) => v || null),
    hidden,
  }),
  products: z.object({
    name: localized(120),
    description: localized(5000),
    category: z.enum(MALL_CATEGORIES),
    partNumber: optionalText(60),
    brand: optionalText(40),
    fits: optionalText(200),
    price: amount(10_000_000).transform((v) => (v == null ? null : Math.round(v))),
    moq: whole(1, 1_000_000),
    hidden,
  }),
};

/** The text the item is known by (zh or en required). */
const NAME_FIELD = { news: "title", lots: "title", products: "name" } as const;
const NAME_MISSING: Record<ContentKind, string> = {
  news: "请填写标题（中文或英文）· Enter the title (Chinese or English)",
  lots: "请填写拍品名称（中文或英文）· Enter the lot's name (Chinese or English)",
  products: "请填写商品名称（中文或英文）· Enter the product's name (Chinese or English)",
};

// ------------------------------------------------------------------ IDs

const sameId = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** A new ID: news from the English title, lots L-<year>-001, products P-0001. */
function newId(kind: ContentKind, item: Record<string, unknown>, items: { id: string }[]): string {
  const taken = (id: string) => items.some((i) => sameId(i.id, id));
  if (kind === "news") {
    const title = (item.title as Record<string, string>).en ?? "";
    const base = slugify(title).slice(0, 50).replace(/-+$/, "") || `news-${item.date as string}`;
    let id = base;
    for (let n = 2; taken(id); n++) id = `${base}-${n}`;
    return id;
  }
  const prefix = kind === "lots" ? `L-${new Date().getFullYear()}-` : "P-";
  const width = kind === "lots" ? 3 : 4;
  let n = 1 + Math.max(0, ...items.map((i) => (i.id.startsWith(prefix) ? Number(i.id.slice(prefix.length)) || 0 : 0)));
  while (taken(`${prefix}${String(n).padStart(width, "0")}`)) n++;
  return `${prefix}${String(n).padStart(width, "0")}`;
}

// --------------------------------------------------------------- saving

/** Adds an item (originalId null) or saves changes to one; returns the saved item. */
export function saveItem<K extends ContentKind>(kind: K, input: unknown, originalId: string | null): Promise<RecordOf<K>> {
  return locked(async () => {
    const data = check(schemas[kind] as z.ZodType<Record<string, unknown>>, input);
    const name = data[NAME_FIELD[kind]] as Record<string, string>;
    if (!name.zh && !name.en) throw new AdminError(NAME_MISSING[kind]);
    if (kind === "lots") {
      if (Date.parse(data.closesAt as string) <= Date.parse(data.opensAt as string)) throw new AdminError("截止时间必须晚于开始时间 · The closing time must be after the opening time");
      if (data.car) {
        const car = (await readCars()).find((c) => sameId(c.id, data.car as string));
        if (!car) throw new AdminError(`找不到库存车辆 ${data.car as string} · No stock car ${data.car as string}`);
        data.car = car.id;
      }
    }
    const items = (await readItems(kind)) as RecordOf<K>[];
    const now = new Date().toISOString();
    if (originalId == null) {
      const item = { id: newId(kind, data, items), ...data, addedAt: now, updatedAt: now } as RecordOf<K>;
      items.unshift(item);
      await saveItems(kind, items);
      return item;
    }
    const index = items.findIndex((i) => i.id === originalId);
    if (index < 0) throw new AdminError("找不到这一项（已被删除？）· Not found (deleted meanwhile?)");
    const item = { id: originalId, ...data, addedAt: items[index]!.addedAt ?? now, updatedAt: now } as RecordOf<K>;
    items[index] = item;
    await saveItems(kind, items);
    return item;
  });
}

/** Deletes an item; its photos go to the trash (kept 90 days). */
export function deleteItem(kind: ContentKind, id: string): Promise<void> {
  return locked(async () => {
    const items = await readItems(kind);
    const index = items.findIndex((i) => i.id === id);
    if (index < 0) throw new AdminError("找不到这一项 · Not found");
    items.splice(index, 1);
    await saveItems(kind, items);
    await toTrash(ownerDir(ownerOf(kind, id)), `${kind}-${id}`);
  });
}

export type { LotRecord, NewsRecord, ProductRecord };
