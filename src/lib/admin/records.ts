/**
 * The cars and stores edited on the admin page: data/cars.json and
 * data/stores.json. Each change keeps a copy of the previous file in
 * data/history, checks what was typed, and asks the server to publish.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { readSheet } from "read-excel-file/node";
import { z } from "zod";
import { CAR_STATUSES, chineseName, recordsFromSheet, SHEET_FIELDS, slugify, STOCK_ID, STORE_SLUG, textIn, type CarRecord, type Note, type StoreRecord } from "@/lib/stock/records";
import type { CompanySettings } from "@/lib/company/settings";
import { BODY_TYPES, DRIVES, POWERTRAINS, TRANSMISSIONS } from "@/types/vehicle";
import { AdminError, readJson, renamePhotoFolder, toTrash } from "./data";
import { paths } from "./paths";

const KEEP_HISTORY = 300;
const MAX_SHEET_BYTES = 20 * 1024 * 1024;

// ---------------------------------------------------------------- files

/** One change at a time (two people saving at once never lose a change). */
let queue: Promise<unknown> = Promise.resolve();
export function locked<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task, task);
  queue = next.catch(() => {});
  return next;
}

export async function writeWithBackup(file: string, data: unknown) {
  await fs.mkdir(paths.history, { recursive: true });
  const kind = path.basename(file, ".json");
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 23);
  await fs.copyFile(file, path.join(paths.history, `${kind}-${stamp}.json`)).catch(() => {});
  const tmp = `${file}.saving`;
  await fs.writeFile(tmp, `${JSON.stringify(data, null, 1)}\n`);
  await fs.rename(tmp, file);
  const old = (await fs.readdir(paths.history)).filter((f) => f.startsWith(`${kind}-`)).sort().reverse().slice(KEEP_HISTORY);
  await Promise.all(old.map((f) => fs.unlink(path.join(paths.history, f))));
}

export async function readCars(): Promise<CarRecord[]> {
  return (await readJson<{ cars: CarRecord[] }>(paths.cars))?.cars ?? [];
}

export async function readStores(): Promise<StoreRecord[]> {
  return (await readJson<{ stores: StoreRecord[] }>(paths.stores))?.stores ?? [];
}

const saveCars = (cars: CarRecord[]) => writeWithBackup(paths.cars, { cars });
const saveStores = (stores: StoreRecord[]) => writeWithBackup(paths.stores, { stores });

// ------------------------------------------------------------- checking

export const LABELS: Record<string, string> = {
  id: "车辆编号 · Stock ID",
  status: "状态 · Status",
  brand: "品牌 · Brand",
  series: "车型 · Model",
  year: "年款 · Model year",
  trim: "配置 · Trim",
  brandEn: "英文品牌 · Brand in English",
  modelEn: "英文车型 · Model in English",
  trimEn: "英文配置 · Trim in English",
  seats: "座位数 · Seats",
  registered: "上牌日期 · Registered",
  manufactured: "出厂日期 · Manufactured",
  mileageKm: "里程 · Mileage",
  engine: "排量 · Engine",
  emission: "排放标准 · Emission",
  priceCny: "价格 · Price",
  msrpCny: "新车指导价 · New price",
  origin: "车源地 · Location",
  originEn: "英文车源地 · Location in English",
  store: "门店 · Store",
  photosFrom: "使用其他车辆的照片 · Photos of another car",
  name: "名称 · Name",
  description: "介绍 · Description",
  city: "城市 · City",
  since: "成立年份 · Since",
  slug: "网址 · Web address",
  contact: "联系方式 · Contact",
  phone: "电话 · Phone",
  whatsapp: "WhatsApp",
  email: "邮箱 · Email",
  wechatId: "微信号 · WeChat ID",
  title: "标题 · Title",
  summary: "摘要 · Summary",
  body: "正文 · Text",
  date: "日期 · Date",
  category: "分类 · Category",
  condition: "车况 · Condition",
  location: "所在地 · Location",
  startingBid: "起拍价 · Starting bid",
  opensAt: "开始时间 · Opens",
  closesAt: "截止时间 · Closes",
  notes: "说明 · Notes",
  car: "库存车辆 · Stock car",
  partNumber: "配件编号 · Part number",
  fits: "适用车型 · Fits",
  price: "价格 · Price",
  moq: "起订量 · Minimum order",
  monthlyExportVolume: "每月出口量 · Monthly exports",
  parkingAreaSqm: "停车场面积 · Yard area",
  plateServiceStations: "上牌服务站 · Plate service stations",
  customer: "客户 · Customer",
  cars: "货物 · Cars shipped",
  vessel: "船名 · Ship name",
  imo: "IMO 编号 · IMO number",
  container: "集装箱号 · Container number",
  billOfLading: "提单号 · B/L number",
  from: "起运港 · From",
  to: "目的港 · To",
  departure: "开船日期 · Departure",
  eta: "预计到港 · Estimated arrival",
  note: "给客户的说明 · Note for the buyer",
  internalNote: "内部备注 · Internal note",
};

export function check<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const issue = result.error.issues[0]!;
  // The most precise field named (e.g. contact → phone).
  const field = [...issue.path].reverse().map(String).find((p) => LABELS[p]) ?? String(issue.path[0] ?? "");
  throw new AdminError(`${LABELS[field] ?? field}：请检查填写的内容 · please check this field`);
}

export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || null);
const month = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
  .nullish()
  .or(z.literal("").transform(() => null))
  .transform((v) => v || null);
export const amount = (max: number) => z.number().min(0).max(max).nullish().transform((v) => v ?? null);
const choice = <T extends readonly [string, ...string[]]>(values: T) => z.enum(values).nullish().transform((v) => v ?? null);

const carSchema = z.object({
  id: z.string().trim().regex(STOCK_ID),
  status: z.enum(CAR_STATUSES),
  brand: z.string().trim().min(1).max(30),
  series: z.string().trim().min(1).max(60),
  year: z.number().int().min(1990).max(2040),
  trim: z.string().trim().max(100).default(""),
  brandEn: optionalText(40),
  modelEn: optionalText(60),
  trimEn: optionalText(100),
  bodyType: choice(BODY_TYPES),
  powertrain: choice(POWERTRAINS),
  transmission: choice(TRANSMISSIONS),
  drive: choice(DRIVES),
  seats: z.number().int().min(1).max(60).nullish().transform((v) => v ?? null),
  registered: month,
  manufactured: month,
  mileageKm: amount(5_000_000).transform((v) => (v == null ? null : Math.round(v))),
  engine: optionalText(20),
  emission: optionalText(30),
  priceCny: amount(1_000_000_000),
  msrpCny: amount(1_000_000_000),
  origin: optionalText(40),
  originEn: optionalText(60),
  store: z.string().regex(STORE_SLUG).nullish().or(z.literal("").transform(() => null)).transform((v) => v || null),
  photosFrom: z.string().trim().regex(STOCK_ID).nullish().or(z.literal("").transform(() => null)).transform((v) => v || null),
});

const phoneNumber = z
  .string()
  .trim()
  .regex(/^\+?[\d\s()-]{5,30}$/)
  .nullish()
  .or(z.literal("").transform(() => null))
  .transform((v) => v || null);

export const localized = (max: number) =>
  z
    .object({ zh: z.string(), en: z.string(), fr: z.string(), ar: z.string(), ru: z.string() })
    .partial()
    .transform((t) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, (v ?? "").trim().slice(0, max)]).filter(([, v]) => v)));

const storeSchema = z.object({
  name: localized(80),
  description: localized(3000),
  city: localized(60).nullish().transform((v) => (v && Object.keys(v).length ? v : null)),
  since: z.number().int().min(1900).max(2100).nullish().transform((v) => v ?? null),
  verified: z.boolean().default(false),
  hidden: z.boolean().default(false),
  contact: z
    .object({
      phone: phoneNumber,
      whatsapp: phoneNumber,
      email: z.email().max(120).nullish().or(z.literal("").transform(() => null)).transform((v) => v || null),
      wechatId: optionalText(40),
    })
    .nullish()
    .transform((c) => (c && Object.values(c).some(Boolean) ? c : null)),
});

// --------------------------------------------------------------- company

const figure = z.number().int().min(0).max(100_000_000).nullish().transform((v) => v ?? null);

const companySchema = z.object({
  whatsapp: phoneNumber,
  phone: phoneNumber,
  email: z.email().max(120).nullish().or(z.literal("").transform(() => null)).transform((v) => v || null),
  wechatId: optionalText(40),
  monthlyExportVolume: figure,
  parkingAreaSqm: figure,
  plateServiceStations: figure,
});

export async function readCompany(): Promise<CompanySettings | null> {
  return readJson<CompanySettings>(paths.company);
}

/** Saves the company's contacts and figures (what is left empty keeps the website's original value). */
export function saveCompany(input: unknown): Promise<CompanySettings> {
  return locked(async () => {
    const settings: CompanySettings = { ...check(companySchema, input), updatedAt: new Date().toISOString() };
    await writeWithBackup(paths.company, settings);
    return settings;
  });
}

// ------------------------------------------------------------------ cars

const sameId = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Adds a car (originalId null) or saves changes to one; returns the saved car. */
export function saveCar(input: unknown, originalId: string | null): Promise<CarRecord> {
  return locked(async () => {
    const car = check(carSchema, input) as CarRecord;
    const [cars, stores] = await Promise.all([readCars(), readStores()]);
    if (car.store && !stores.some((s) => s.slug === car.store)) throw new AdminError("门店不存在 · This store no longer exists");
    if (car.photosFrom && sameId(car.photosFrom, car.id)) car.photosFrom = null;
    const now = new Date().toISOString();
    const index = originalId == null ? -1 : cars.findIndex((c) => c.id === originalId);
    if (originalId != null && index < 0) throw new AdminError("找不到这辆车 · Car not found (deleted meanwhile?)");
    if (cars.some((c, i) => i !== index && sameId(c.id, car.id))) throw new AdminError(`车辆编号 ${car.id} 已被使用 · Stock ID ${car.id} is already used`);

    if (index < 0) {
      cars.push({ ...car, addedAt: now, updatedAt: now });
    } else {
      const old = cars[index]!;
      if (old.id !== car.id) {
        await renamePhotoFolder(old.id, car.id);
        for (const other of cars) if (other.photosFrom && sameId(other.photosFrom, old.id)) other.photosFrom = car.id;
      }
      cars[index] = { ...car, addedAt: old.addedAt ?? now, updatedAt: now };
    }
    await saveCars(cars);
    return cars[index < 0 ? cars.length - 1 : index]!;
  });
}

/** Deletes a car; its photos go to the trash. */
export function deleteCar(id: string): Promise<void> {
  return locked(async () => {
    const cars = await readCars();
    const index = cars.findIndex((c) => c.id === id);
    if (index < 0) throw new AdminError("找不到这辆车 · Car not found");
    cars.splice(index, 1);
    for (const other of cars) if (other.photosFrom && sameId(other.photosFrom, id)) other.photosFrom = null;
    await saveCars(cars);
    if (STOCK_ID.test(id)) await toTrash(path.join(paths.photos, id), `car-${id}`);
  });
}

/** The next free stock ID after the highest one like "A0217" → "A0218". */
export function nextStockId(cars: CarRecord[]): string {
  let best: { prefix: string; n: number; width: number } | null = null;
  for (const car of cars) {
    const m = car.id.match(/^([A-Za-z]*)(\d+)$/);
    if (m && (!best || Number(m[2]) > best.n)) best = { prefix: m[1]!, n: Number(m[2]), width: m[2]!.length };
  }
  if (!best) return "A0001";
  for (let n = best.n + 1; ; n++) {
    const id = `${best.prefix}${String(n).padStart(best.width, "0")}`;
    if (!cars.some((c) => sameId(c.id, id))) return id;
  }
}

// ------------------------------------------------------------- Excel

/**
 * Reads a stock list exported to Excel: cars already listed (same stock ID)
 * get the list's values, new stock IDs are added. Cars missing from the file
 * are not changed (delete them on the admin page).
 */
export function importSheet(data: Buffer, fileName: string): Promise<{ added: number; updated: number; unchanged: number; notes: Note[] }> {
  return locked(async () => {
    if (data.length > MAX_SHEET_BYTES) throw new AdminError("文件太大 · File too large (max 20 MB)");
    // .xlsx files are ZIP archives: they start with "PK".
    if (data.length < 4 || data[0] !== 0x50 || data[1] !== 0x4b) throw new AdminError("不是 Excel (.xlsx) 文件 · Not an Excel (.xlsx) file");
    const [cars, stores] = await Promise.all([readCars(), readStores()]);
    let rows;
    try {
      rows = await readSheet(data, 1);
    } catch {
      throw new AdminError("无法读取这个 Excel 文件 · Could not read this Excel file");
    }
    const sheet = recordsFromSheet(rows as Parameters<typeof recordsFromSheet>[0], stores);
    if (!sheet.ok) throw new AdminError(`${sheet.notes.at(-1)?.zh} · ${sheet.notes.at(-1)?.en}`);

    // Keep the file as received (private: it may contain floor prices).
    await fs.mkdir(paths.stockUploads, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    await fs.writeFile(path.join(paths.stockUploads, `${stamp}_${fileName.replace(/[^\w.一-鿿-]+/g, "_").slice(-80)}`), data);

    const now = new Date().toISOString();
    let added = 0;
    let updated = 0;
    let unchanged = 0;
    for (const row of sheet.cars) {
      const car = cars.find((c) => sameId(c.id, row.id));
      if (!car) {
        cars.push({ ...Object.fromEntries(Object.entries(row).filter(([, v]) => v !== undefined)), addedAt: now, updatedAt: now } as CarRecord);
        added++;
        continue;
      }
      let changed = false;
      for (const field of SHEET_FIELDS) {
        const value = row[field];
        if (value !== undefined && JSON.stringify(value ?? null) !== JSON.stringify(car[field] ?? null)) {
          (car as unknown as Record<string, unknown>)[field] = value;
          changed = true;
        }
      }
      if (changed) {
        car.updatedAt = now;
        updated++;
      } else unchanged++;
    }
    if (added || updated) await saveCars(cars);
    return { added, updated, unchanged, notes: sheet.notes };
  });
}

/** All cars as a spreadsheet (CSV, opens in Excel), public fields only. */
export async function carsCsv(): Promise<string> {
  const [cars, stores] = await Promise.all([readCars(), readStores()]);
  const status = { available: "在售", reserved: "已订", sold: "已售" } as const;
  const head = ["车辆编号 Stock ID", "库存状态 Status", "品牌 Brand", "车型/配置 Model & trim", "年款 Model year", "上牌日期 Registered", "出厂日期 Manufactured", "表显里程(万公里) Mileage (10k km)", "排量 Engine", "排放标准 Emission", "网络标价(万元) Online price", "新车指导价(万元) New MSRP", "车源地 Origin", "门店 Store", "英文名称 English name"];
  const tenK = (n: number | null | undefined) => (n == null ? "" : String(Math.round(n / 100) / 100));
  const lines = cars.map((c) =>
    [
      c.id,
      status[c.status],
      c.brand,
      chineseName({ ...c, brand: "" }),
      c.year,
      c.registered ?? "",
      c.manufactured ?? "",
      tenK(c.mileageKm),
      c.engine ?? "",
      c.emission ?? "",
      tenK(c.priceCny),
      tenK(c.msrpCny),
      c.origin ?? "",
      textIn(stores.find((s) => s.slug === c.store)?.name, "zh"),
      [c.brandEn, c.modelEn, c.trimEn].filter(Boolean).join(" "),
    ]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(","),
  );
  // The BOM tells Excel the file is UTF-8 (Chinese text).
  return `﻿${[head.join(","), ...lines].join("\r\n")}\r\n`;
}

// ---------------------------------------------------------------- stores

/** Adds a store (originalSlug null) or saves changes to one. */
export function saveStore(input: unknown, originalSlug: string | null): Promise<StoreRecord> {
  return locked(async () => {
    const data = check(storeSchema, input);
    if (!data.name.zh && !data.name.en) throw new AdminError("请填写门店名称（中文或英文）· Enter the store's name (Chinese or English)");
    const stores = await readStores();
    if (originalSlug == null) {
      // Web address from the English name (fixed once created).
      let slug = slugify(data.name.en ?? "") || `store-${stores.length + 1}`;
      for (let n = 2; stores.some((s) => s.slug === slug); n++) slug = `${slugify(data.name.en ?? "") || "store"}-${n}`;
      const store: StoreRecord = { slug, ...data };
      stores.push(store);
      await saveStores(stores);
      return store;
    }
    const index = stores.findIndex((s) => s.slug === originalSlug);
    if (index < 0) throw new AdminError("找不到这个门店 · Store not found");
    stores[index] = { slug: originalSlug, ...data };
    await saveStores(stores);
    return stores[index]!;
  });
}

/** Moves a store up or down in the list (the website shows them in this order). */
export function moveStore(slug: string, by: -1 | 1): Promise<void> {
  return locked(async () => {
    const stores = await readStores();
    const i = stores.findIndex((s) => s.slug === slug);
    const j = i + by;
    if (i < 0 || j < 0 || j >= stores.length) return;
    [stores[i], stores[j]] = [stores[j]!, stores[i]!];
    await saveStores(stores);
  });
}

/** Deletes a store: its cars stay on the website without a store; its photos go to the trash. */
export function deleteStore(slug: string): Promise<number> {
  return locked(async () => {
    const [stores, cars] = await Promise.all([readStores(), readCars()]);
    const index = stores.findIndex((s) => s.slug === slug);
    if (index < 0) throw new AdminError("找不到这个门店 · Store not found");
    stores.splice(index, 1);
    let freed = 0;
    for (const car of cars) {
      if (car.store === slug) {
        car.store = null;
        freed++;
      }
    }
    await saveStores(stores);
    if (freed) await saveCars(cars);
    if (STORE_SLUG.test(slug)) await toTrash(path.join(paths.storePhotos, slug), `store-${slug}`);
    return freed;
  });
}
