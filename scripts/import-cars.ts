/**
 * Puts the cars and stores on the website.
 *
 *   npm run cars:import
 *
 * Reads the cars (data/cars.json, edited on the admin page: GSAUTO_CARS_FILE)
 * or, when there is none, a stock list exported to Excel (the file given on
 * the command line, GSAUTO_STOCK_FILE, or the newest .xlsx in the project
 * folder whose name contains 车辆库存 or "inventory"), and the photos in
 * `<photos>/<Stock ID>/`. Writes:
 *
 * - `src/data/stock/cars.generated.ts`  the cars shown on the website
 * - `public/images/stock/<id>/NN-<hash>.webp`  resized photos (location data removed;
 *    the hash changes with the photo, so browsers never show an old copy)
 * - with GSAUTO_STORES_FILE: `src/data/stores.generated.ts` and the store
 *   photos in `public/images/stores/<slug>/`
 * - with GSAUTO_CONTENT_DIR (the admin page's data folder): the news, auction
 *   lots and mall products in `src/data/content.generated.ts`, their photos in
 *   `public/images/{news,lots,products}/<id>/`, and the company's contacts and
 *   figures in `src/data/company.generated.ts` (its WeChat QR code in
 *   `public/images/company/`)
 *
 * Only public information is copied. Floor prices, negotiation room,
 * purchase dates, appraisers, plates and VINs are never read.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { readSheet } from "read-excel-file/node";
import sharp from "sharp";
import { BRAND_NAMES } from "../src/data/brands.ts";
import { generatedStores } from "../src/data/stores.generated.ts";
import { brandKey } from "../src/lib/catalog.ts";
import { chineseName, dictionaryWith, internationalPhone, LANGS, recordsFromSheet, resolve, STOCK_ID, STORE_SLUG, textIn, type CarRecord, type LocalizedText, type Note, type StoreRecord } from "../src/lib/stock/records.ts";
import type { Store, StoreContactInfo } from "../src/data/stores.ts";
import { CONTENT_ID, PHOTO_FOLDERS, type ContentKind, type LotRecord, type NewsRecord, type ProductRecord } from "../src/lib/content/records.ts";
import type { CompanyOverrides, CompanySettings } from "../src/lib/company/settings.ts";
import type { AuctionLot, MallProduct, NewsPost, WebImage } from "../src/types/commerce.ts";
import type { Vehicle, VehicleImage } from "../src/types/vehicle.ts";

const root = process.cwd();
const env = (name: string) => (process.env[name] ? path.resolve(root, process.env[name]!) : null);

/** The cars saved by the admin page (on the server). */
const CARS_FILE = env("GSAUTO_CARS_FILE");
/** The stores saved by the admin page, and their photos (on the server). */
const STORES_FILE = env("GSAUTO_STORES_FILE");
const STORE_PHOTOS_DIR = env("GSAUTO_STORE_PHOTOS_DIR") ?? path.join(root, "inventory", "store-photos");
/** The admin page's data folder: news.json, lots.json, products.json and their photos (on the server). */
const CONTENT_DIR = env("GSAUTO_CONTENT_DIR");

/** A stock list in Excel: the file given on the command line, GSAUTO_STOCK_FILE, or the newest in the project folder. */
function findInventory(): string | null {
  if (process.argv[2]) return path.resolve(root, process.argv[2]);
  if (process.env.GSAUTO_STOCK_FILE) return path.resolve(root, process.env.GSAUTO_STOCK_FILE);
  const candidates = fs
    .readdirSync(root)
    .filter((f) => /\.xlsx$/i.test(f) && !f.startsWith("~$") && /车辆库存|inventory/i.test(f))
    .map((f) => ({ file: path.join(root, f), mtime: fs.statSync(path.join(root, f)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);
  return candidates[0]?.file ?? null;
}
// On the server the photos live outside the website files (GSAUTO_PHOTOS_DIR).
const PHOTOS_DIR = env("GSAUTO_PHOTOS_DIR") ?? path.join(root, "inventory", "photos");
const IMAGES_DIR = path.join(root, "public", "images", "stock");
const STORE_IMAGES_DIR = path.join(root, "public", "images", "stores");
const PHOTO_CACHE = env("GSAUTO_PHOTO_CACHE") ?? path.join(root, "inventory", ".photo-cache.json");
/** Where to save the result for the admin page (JSON), when set. */
const REPORT = env("GSAUTO_IMPORT_REPORT");
const OUTPUT = path.join(root, "src", "data", "stock", "cars.generated.ts");
const STORES_OUTPUT = path.join(root, "src", "data", "stores.generated.ts");
const CONTENT_OUTPUT = path.join(root, "src", "data", "content.generated.ts");
const COMPANY_OUTPUT = path.join(root, "src", "data", "company.generated.ts");

const PHOTO_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif", ".avif", ".tif", ".tiff"]);
// Website copies: wide enough for the gallery on a large retina screen; the
// site serves smaller versions to phones. Changing any of these re-makes
// every photo on the next import (they are part of PHOTO_SETTINGS).
const MAX_PHOTO_WIDTH = 1600;
const PHOTO_QUALITY = 75;
const PHOTO_EFFORT = 6;
const PHOTO_SETTINGS = `w${MAX_PHOTO_WIDTH}q${PHOTO_QUALITY}e${PHOTO_EFFORT}`;
const ID_PATTERN = STOCK_ID;

/**
 * Notes for the person updating the cars, in English (terminal) and Chinese
 * (admin page). error = the car is not on the website; warning = something
 * to fix; info = shown, but not translated.
 */
const warnings: Note[] = [];
const warn = (en: string, zh: string, level: Note["level"] = "warning") => warnings.push({ level, en, zh });
let sourceName: string | null = null;

/** Saves the result for the admin page (only when GSAUTO_IMPORT_REPORT is set). */
function writeReport(report: Record<string, unknown>) {
  if (!REPORT) return;
  fs.mkdirSync(path.dirname(REPORT), { recursive: true });
  fs.writeFileSync(REPORT, JSON.stringify({ finishedAt: new Date().toISOString(), file: sourceName, ...report, notes: warnings }, null, 2));
}
function fail(en: string, zh: string): never {
  console.error(en);
  warn(en, zh, "error");
  writeReport({ ok: false });
  process.exit(1);
}

// --------------------------------------------------------------------------- photos

type PhotoCache = Record<string, { signature: string; images: VehicleImage[] }>;

function readCache(): PhotoCache {
  try {
    return JSON.parse(fs.readFileSync(PHOTO_CACHE, "utf8")) as PhotoCache;
  } catch {
    return {};
  }
}

function convertHeic(source: string, target: string) {
  if (process.platform === "darwin") {
    execFileSync("sips", ["-s", "format", "jpeg", source, "--out", target], { stdio: "ignore" });
    return;
  }
  for (const tool of ["heif-dec", "heif-convert"]) {
    try {
      execFileSync(tool, [source, target], { stdio: "ignore" });
      return;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  throw new Error("no HEIC converter installed (heif-dec)");
}

const isPhoto = (f: string) => !f.startsWith(".") && PHOTO_EXTENSIONS.has(path.extname(f).toLowerCase());

/**
 * Website copies (webp) of the photos `files` of folder `dir`, in that order,
 * into public/images/<urlDir>/. Unchanged folders are skipped (photo cache).
 * `label` names the car or store in notes; `width` may differ per photo.
 */
async function webCopies(key: string, dir: string, files: string[], urlDir: string, label: string, cache: PhotoCache, width: (file: string) => number = () => MAX_PHOTO_WIDTH, lossless: (file: string) => boolean = () => false): Promise<VehicleImage[]> {
  const outDir = path.join(root, "public", "images", urlDir);
  if (!files.length) {
    fs.rmSync(outDir, { recursive: true, force: true });
    delete cache[key];
    return [];
  }
  const signature = [
    PHOTO_SETTINGS,
    ...files.map((f) => {
      const stat = fs.statSync(path.join(dir, f));
      return `${f}:${stat.size}:${stat.mtimeMs}${width(f) === MAX_PHOTO_WIDTH ? "" : `:${width(f)}`}${lossless(f) ? ":lossless" : ""}`;
    }),
  ].join("|");
  const cached = cache[key];
  if (cached && cached.signature === signature && cached.images.every((img) => fs.existsSync(path.join(root, "public", img.src)))) return cached.images;

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  const images: VehicleImage[] = [];
  let failed = false;
  for (const file of files) {
    const n = String(images.length + 1).padStart(2, "0");
    let source = path.join(dir, file);
    let temporary: string | null = null;
    try {
      // iPhone HEIC photos: sharp's prebuilt binaries cannot decode them, so
      // convert a copy to JPEG first: `sips` on macOS, `heif-dec` / `heif-convert`
      // (Ubuntu package libheif-examples) on the server.
      if (/\.hei[cf]$/i.test(file)) {
        temporary = path.join(os.tmpdir(), `gsauto-${process.pid}-${n}.jpg`);
        convertHeic(source, temporary);
        source = temporary;
      }
      // rotate() applies the phone's orientation; metadata (GPS, camera) is not copied.
      const { data, info } = await sharp(source)
        .rotate()
        .resize({ width: width(file), height: width(file) < MAX_PHOTO_WIDTH ? width(file) : undefined, fit: "inside", withoutEnlargement: true })
        // QR codes stay sharp (lossless), so phones can still scan them.
        .webp(lossless(file) ? { lossless: true, effort: PHOTO_EFFORT } : { quality: PHOTO_QUALITY, effort: PHOTO_EFFORT })
        .toBuffer({ resolveWithObject: true });
      // The name carries a hash of the content, so a changed photo gets a new
      // address and browsers and image caches never show the old one.
      const name = `${n}-${createHash("sha1").update(data).digest("hex").slice(0, 8)}.webp`;
      fs.writeFileSync(path.join(outDir, name), data);
      images.push({ src: `/images/${urlDir}/${name}`, alt: file, width: info.width, height: info.height, kind: "official" });
    } catch (error) {
      failed = true;
      warn(`${label}: could not read photo "${file}" (${(error as Error).message.split("\n")[0]}). Save it as JPG and upload it again.`, `${label}：照片「${file}」无法读取。请另存为 JPG 后重新上传。`);
    } finally {
      if (temporary) fs.rmSync(temporary, { force: true });
    }
  }
  // A failed photo is retried (and reported again) on the next import.
  cache[key] = { signature: failed ? `${signature}|failed` : signature, images };
  return images;
}

/** A car's photos: "cover…" first, then in natural order (2 before 10). */
async function carPhotos(id: string, alt: string, cache: PhotoCache): Promise<VehicleImage[]> {
  const dir = path.join(PHOTOS_DIR, id);
  const files = (fs.existsSync(dir) ? fs.readdirSync(dir) : [])
    .filter(isPhoto)
    .sort((a, b) => Number(!/^cover/i.test(a)) - Number(!/^cover/i.test(b)) || a.localeCompare(b, "en", { numeric: true }));
  const images = await webCopies(id, dir, files, `stock/${id.toLowerCase()}`, id, cache);
  return images.map((img, i) => ({ ...img, alt: `${alt} – ${i + 1}` }));
}

/** A store's logo ("logo.*"), cover ("cover.*"), WeChat QR code ("wechat.*") and other photos, in data/store-photos/<slug>/. */
async function storePhotos(slug: string, name: string, cache: PhotoCache): Promise<Pick<Store, "logo" | "cover" | "photos"> & { wechatQr?: string }> {
  const dir = path.join(STORE_PHOTOS_DIR, slug);
  const all = (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter(isPhoto).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  const logo = all.find((f) => /^logo\./i.test(f));
  const cover = all.find((f) => /^cover\./i.test(f));
  const wechat = all.find((f) => /^wechat\./i.test(f));
  const photos = all.filter((f) => f !== logo && f !== cover && f !== wechat);
  const files = [logo, cover, wechat, ...photos].filter((f): f is string => Boolean(f));
  const images = await webCopies(`store:${slug}`, dir, files, `stores/${slug}`, name, cache, (f) => (f === logo ? 512 : f === wechat ? 600 : MAX_PHOTO_WIDTH), (f) => f === wechat);
  const src = (file: string | undefined) => images.find((img) => img.alt === file)?.src;
  return { logo: src(logo), cover: src(cover), wechatQr: src(wechat), photos: photos.map(src).filter((s): s is string => Boolean(s)) };
}

/** The store's own contacts for its page (phone numbers in +86… form for links), or nothing. */
function storeContact(store: StoreRecord, wechatQr: string | undefined): StoreContactInfo | undefined {
  const c = store.contact ?? {};
  const contact: StoreContactInfo = {};
  const phone = internationalPhone(c.phone);
  if (phone) Object.assign(contact, { phone, phoneDisplay: c.phone!.trim() });
  const whatsapp = internationalPhone(c.whatsapp);
  if (whatsapp) Object.assign(contact, { whatsapp, whatsappDisplay: c.whatsapp!.trim() });
  if (c.email?.trim()) contact.email = c.email.trim();
  if (c.wechatId?.trim()) contact.wechatId = c.wechatId.trim();
  if (wechatQr) contact.wechatQr = wechatQr;
  return Object.keys(contact).length ? contact : undefined;
}

// --------------------------------------------------------------------------- main

function readJson<T>(file: string): T {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch (error) {
    fail(`Could not read ${path.basename(file)}: ${(error as Error).message}`, `无法读取 ${path.basename(file)}。`);
  }
}

/** The stores: from the admin page (GSAUTO_STORES_FILE), else those already on the website. */
function loadStores(): StoreRecord[] {
  if (STORES_FILE && fs.existsSync(STORES_FILE)) return readJson<{ stores: StoreRecord[] }>(STORES_FILE).stores;
  return generatedStores as StoreRecord[];
}

/** The cars: from the admin page (GSAUTO_CARS_FILE), else from a stock list in Excel. */
async function loadCars(stores: StoreRecord[]): Promise<{ cars: CarRecord[]; updatedAt: string }> {
  if (CARS_FILE && fs.existsSync(CARS_FILE)) {
    sourceName = path.basename(CARS_FILE);
    return { cars: readJson<{ cars: CarRecord[] }>(CARS_FILE).cars, updatedAt: fs.statSync(CARS_FILE).mtime.toISOString().slice(0, 10) };
  }
  const inventory = findInventory();
  if (!inventory || !fs.existsSync(inventory)) {
    fail("No cars found: no cars file (GSAUTO_CARS_FILE) and no stock list (.xlsx) in the project folder.", "找不到车辆数据。");
  }
  sourceName = path.basename(inventory);
  const sheet = recordsFromSheet((await readSheet(inventory, 1)) as Parameters<typeof recordsFromSheet>[0], stores);
  warnings.push(...sheet.notes);
  if (!sheet.ok) fail(sheet.notes.at(-1)!.en, sheet.notes.at(-1)!.zh);
  // Cars without photos may show another car's photos: a file "same-as.txt" in
  // its photo folder with that car's stock ID (stock lists only; the admin page
  // has a field for it).
  for (const car of sheet.cars) {
    const file = path.join(PHOTOS_DIR, car.id, "same-as.txt");
    if (fs.existsSync(file)) car.photosFrom = fs.readFileSync(file, "utf8").trim().split(/\s+/)[0] || null;
  }
  return { cars: sheet.cars, updatedAt: fs.statSync(inventory).mtime.toISOString().slice(0, 10) };
}

/** Texts without empty languages, with English filled in (the website falls back to it). */
function texts(value: LocalizedText | null | undefined): (Store["name"]) | undefined {
  const en = textIn(value, "en");
  if (!en) return undefined;
  const out: Store["name"] = { en };
  for (const lang of LANGS) if (lang !== "en" && value?.[lang]?.trim()) out[lang] = value[lang]!.trim();
  return out;
}

// --------------------------------------------------------- news, lots, products

/** An item's photos (data/<kind>-photos/<id>/): "cover…" first, then in natural order. */
async function itemPhotos(kind: ContentKind, id: string, label: string, alt: string, cache: PhotoCache): Promise<WebImage[]> {
  const dir = path.join(CONTENT_DIR!, PHOTO_FOLDERS[kind], id);
  const files = (fs.existsSync(dir) ? fs.readdirSync(dir) : [])
    .filter(isPhoto)
    .sort((a, b) => Number(!/^cover/i.test(a)) - Number(!/^cover/i.test(b)) || a.localeCompare(b, "en", { numeric: true }));
  const images = await webCopies(`${kind}:${id}`, dir, files, `${kind}/${id.toLowerCase()}`, label, cache);
  return images.map((img, i) => ({ src: img.src, alt: images.length > 1 ? `${alt} – ${i + 1}` : alt, width: img.width, height: img.height }));
}

function readItems<T extends { id: string; hidden?: boolean }>(kind: ContentKind, label: string): T[] {
  const file = path.join(CONTENT_DIR!, `${kind}.json`);
  if (!fs.existsSync(file)) return [];
  return readJson<{ items: T[] }>(file).items.filter((item) => {
    if (item.hidden) return false;
    if (CONTENT_ID.test(item.id)) return true;
    warn(`${label} "${item.id}" has an invalid ID, not shown.`, `${label}「${item.id}」编号无效，未显示。`, "error");
    return false;
  });
}

/** Removes the website photos and cached copies of items no longer shown. */
function tidy(kind: ContentKind, ids: string[], cache: PhotoCache) {
  const keep = new Set(ids.map((id) => id.toLowerCase()));
  const dir = path.join(root, "public", "images", kind);
  if (fs.existsSync(dir)) for (const entry of fs.readdirSync(dir)) if (!keep.has(entry)) fs.rmSync(path.join(dir, entry), { recursive: true, force: true });
  for (const key of Object.keys(cache)) if (key.startsWith(`${kind}:`) && !keep.has(key.slice(kind.length + 1).toLowerCase())) delete cache[key];
}

/** News, auction lots and mall products from the admin page, into content.generated.ts. */
async function importContent(cars: Vehicle[], cache: PhotoCache) {
  const news: NewsPost[] = [];
  for (const item of readItems<NewsRecord>("news", "News")) {
    const title = texts(item.title);
    if (!title) continue;
    news.push({
      slug: item.id,
      category: item.category,
      date: item.date,
      title,
      ...(texts(item.summary) ? { summary: texts(item.summary) } : {}),
      body: texts(item.body) ?? { en: "" },
      images: await itemPhotos("news", item.id, title.zh ?? title.en, title.en, cache),
    });
  }
  news.sort((a, b) => b.date.localeCompare(a.date));

  const lots: AuctionLot[] = [];
  for (const item of readItems<LotRecord>("lots", "Lot")) {
    const title = texts(item.title);
    if (!title) continue;
    const car = item.car ? cars.find((c) => c.stock!.id.toUpperCase() === item.car!.toUpperCase()) : undefined;
    if (item.car && !car) warn(`Lot ${item.id}: stock car ${item.car} is not on the website (sold or deleted?): the lot shows without it.`, `拍品 ${item.id}：库存车辆 ${item.car} 不在网站上（已售或已删除？），拍品不显示该车的信息。`);
    let images = await itemPhotos("lots", item.id, `${item.id} ${title.zh ?? title.en}`, title.en, cache);
    if (!images.length && car) images = car.images.map(({ src, alt, width, height }) => ({ src, alt, width, height }));
    const year = item.year ?? car?.modelYear ?? undefined;
    const mileageKm = item.mileageKm ?? car?.stock?.mileageKm ?? undefined;
    lots.push({
      id: item.id,
      title,
      ...(car ? { vehicleSlug: car.slug } : {}),
      condition: item.condition,
      ...(year ? { year } : {}),
      ...(mileageKm != null ? { mileageKm } : {}),
      location: texts(item.location) ?? { en: "Guangzhou", zh: "广州", fr: "Canton", ar: "قوانغتشو", ru: "Гуанчжоу" },
      images,
      startingBid: item.startingBid,
      opensAt: item.opensAt,
      closesAt: item.closesAt,
      ...(texts(item.notes) ? { notes: texts(item.notes) } : {}),
    });
  }

  const products: MallProduct[] = [];
  for (const item of readItems<ProductRecord>("products", "Product")) {
    const name = texts(item.name);
    if (!name) continue;
    products.push({
      sku: item.id,
      name,
      ...(texts(item.description) ? { description: texts(item.description) } : {}),
      category: item.category,
      images: await itemPhotos("products", item.id, `${item.id} ${name.zh ?? name.en}`, name.en, cache),
      price: item.price ?? null,
      ...(item.moq ? { moq: item.moq } : {}),
      ...(item.fits ? { fits: item.fits } : {}),
      ...(item.partNumber ? { partNumber: item.partNumber } : {}),
      ...(item.brand ? { brand: item.brand } : {}),
    });
  }

  tidy("news", news.map((n) => n.slug), cache);
  tidy("lots", lots.map((l) => l.id), cache);
  tidy("products", products.map((p) => p.sku), cache);
  fs.writeFileSync(
    CONTENT_OUTPUT,
    `// Generated by \`npm run cars:import\` from the news, auction lots and products entered on the admin page. Do not edit by hand.\n` +
      `import type { AuctionLot, MallProduct, NewsPost } from "@/types/commerce";\n\n` +
      `export const generatedNews: NewsPost[] = ${JSON.stringify(news, null, 2)};\n\n` +
      `export const generatedLots: AuctionLot[] = ${JSON.stringify(lots, null, 2)};\n\n` +
      `export const generatedProducts: MallProduct[] = ${JSON.stringify(products, null, 2)};\n`,
  );
  return { news: news.length, lots: lots.length, products: products.length };
}

/** The company's contacts, figures and WeChat QR code from the admin page, into company.generated.ts. */
async function importCompany(cache: PhotoCache) {
  const file = path.join(CONTENT_DIR!, "company.json");
  const saved: Partial<CompanySettings> = fs.existsSync(file) ? readJson<CompanySettings>(file) : {};
  const contact: NonNullable<CompanyOverrides["contact"]> = {};
  const whatsapp = internationalPhone(saved.whatsapp);
  if (whatsapp) Object.assign(contact, { whatsapp, whatsappDisplay: saved.whatsapp!.trim() });
  const phone = internationalPhone(saved.phone);
  if (phone) Object.assign(contact, { phone, phoneDisplay: saved.phone!.trim() });
  if (saved.email?.trim()) contact.email = saved.email.trim();
  if (saved.wechatId?.trim()) contact.wechatId = saved.wechatId.trim();
  const dir = path.join(CONTENT_DIR!, "company-photos");
  const wechat = (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter(isPhoto).find((f) => /^wechat\./i.test(f));
  const [qr] = await webCopies("company:wechat", dir, wechat ? [wechat] : [], "company", "GSAUTO WeChat", cache, () => 600, () => true);
  if (qr) contact.wechatQr = qr.src;
  const figures: NonNullable<CompanyOverrides["figures"]> = {};
  for (const key of ["monthlyExportVolume", "parkingAreaSqm", "plateServiceStations"] as const) {
    const value = saved[key];
    if (typeof value === "number" && Number.isFinite(value)) figures[key] = value;
  }
  const overrides: CompanyOverrides = {
    ...(Object.keys(contact).length ? { contact } : {}),
    ...(Object.keys(figures).length ? { figures } : {}),
  };
  fs.writeFileSync(
    COMPANY_OUTPUT,
    `// Generated by \`npm run cars:import\` from the company details entered on the admin page. Do not edit by hand.\n` +
      `import type { CompanyOverrides } from "@/lib/company/settings";\n\n` +
      `export const generatedCompany: CompanyOverrides = ${JSON.stringify(overrides, null, 2)};\n`,
  );
}

async function main() {
  const stores = loadStores();
  const { cars: records, updatedAt } = await loadCars(stores);
  console.log(`Reading ${sourceName}`);
  const dictionary = dictionaryWith(records);
  const storeSlugs = new Set(stores.map((s) => s.slug));
  const cache = readCache();
  const cars: Vehicle[] = [];
  const photosFrom = new Map<Vehicle, string>();
  let hidden = 0;

  for (const [i, car] of records.entries()) {
    const id = car.id;
    if (!ID_PATTERN.test(id)) {
      warn(`Stock ID "${id}" may only contain letters, digits and "-", car skipped.`, `车辆编号「${id}」只能包含字母、数字和“-”，该车未显示。`, "error");
      continue;
    }
    if (car.status === "sold") {
      hidden++;
      continue;
    }
    const r = resolve(car, dictionary);
    const name = chineseName(car);
    if (!r.known.brand) warn(`${id}: brand "${car.brand}" has no English name, shown as written. Add the English name on the admin page.`, `${id}：品牌「${car.brand}」没有英文名称，英文网站按中文显示。请在管理页面填写英文名称。`, "info");
    else if (!BRAND_NAMES[r.brand]) warn(`${id}: brand "${r.brand}" has no Chinese and Arabic names in src/data/brands.ts yet; the brand lists show it in English.`, `${id}：品牌「${r.brand}」在品牌列表中暂无中文和阿拉伯文名称，列表中显示英文。`, "info");
    if (!r.known.model) warn(`${id}: model "${car.series}" has no English name, shown as written. Add the English name on the admin page.`, `${id}：车型「${car.series}」没有英文名称，英文网站按中文显示。请在管理页面填写英文名称。`, "info");
    if (!r.known.trim) warn(`${id}: trim "${car.trim}" has no English name, showing "${r.trim}".`, `${id}：配置「${car.trim}」没有英文名称，英文网站显示为「${r.trim || "（空）"}」。`, "info");
    if (!r.known.place) warn(`${id}: place "${car.origin}" has no English name, location not shown.`, `${id}：车源地「${car.origin}」没有英文名称，网站上不显示所在地。`, "info");
    if (car.store && !storeSlugs.has(car.store)) warn(`${id}: store "${car.store}" no longer exists.`, `${id}：门店「${car.store}」已不存在，请重新选择门店。`);

    const title = `${r.brand} ${r.model}`;
    const images = await carPhotos(id, `${car.year} ${title}`, cache);
    const registered = car.registered ?? null;
    const vehicle: Vehicle = {
      slug: [brandKey(r.brand), brandKey(r.model), String(car.year), id.toLowerCase()].join("-"),
      brand: r.brand,
      model: r.model,
      variant: r.trim || null,
      bodyType: r.bodyType,
      powertrain: r.powertrain,
      powertrainBasis: "model-designation",
      modelYear: car.year,
      seats: r.seats,
      keySpecs: [],
      specGroups: [],
      images,
      availability: "in-stock",
      price: car.priceCny && car.priceCny > 0 ? { amount: Math.round(car.priceCny), currency: "CNY", basis: "EXW", updatedAt: car.updatedAt?.slice(0, 10) ?? updatedAt } : null,
      stock: {
        id,
        condition: registered || (car.mileageKm ?? 0) > 50 ? "used" : "new",
        mileageKm: car.mileageKm ?? null,
        registered,
        manufactured: car.manufactured ?? null,
        engine: r.engine,
        emission: r.emission,
        transmission: r.transmission,
        drive: r.drive,
        trim: r.trim,
        originalName: name,
        reserved: car.status === "reserved",
        msrpCny: car.msrpCny && car.msrpCny > 0 ? Math.round(car.msrpCny) : null,
        location: r.location,
        // The store selling the car: links it to its store page.
        store: car.store && storeSlugs.has(car.store) ? car.store : null,
        // Position in the list: cars added later are listed first.
        row: i + 1,
      },
      source: { origin: "inventory", retrievedAt: updatedAt },
    };
    cars.push(vehicle);
    if (!images.length && car.photosFrom) photosFrom.set(vehicle, car.photosFrom);
  }

  // A car without photos of its own can show another car's photos of the same
  // model. They are marked as representative: the website labels them
  // "Representative image".
  let borrowed = 0;
  for (const [car, from] of photosFrom) {
    const donorId = from.trim().toUpperCase();
    const donor = cars.find((c) => c.stock!.id.toUpperCase() === donorId && c.images.some((i) => i.kind === "official"));
    if (!donor) {
      warn(`${car.stock!.id}: should show the photos of "${donorId}", which has no photos of its own (or is not on the website).`, `${car.stock!.id}：指定使用「${donorId}」的照片，但该车没有自己的照片（或不在网站上）。`);
      continue;
    }
    car.images = donor.images
      .filter((i) => i.kind === "official")
      .map((image, i) => ({ ...image, kind: "representative" as const, alt: `${car.modelYear} ${car.brand} ${car.model} – representative photo ${i + 1}` }));
    borrowed++;
  }

  // Remove photos of cars that are no longer listed.
  if (fs.existsSync(IMAGES_DIR)) {
    const keep = new Set(cars.filter((c) => c.images.some((i) => i.kind === "official")).map((c) => c.stock!.id.toLowerCase()));
    for (const entry of fs.readdirSync(IMAGES_DIR)) {
      if (ID_PATTERN.test(entry) && !keep.has(entry)) fs.rmSync(path.join(IMAGES_DIR, entry), { recursive: true, force: true });
    }
  }
  // Keys with a ":" are stores, news, lots and products.
  for (const key of Object.keys(cache)) if (!key.includes(":") && !cars.some((c) => c.stock!.id === key)) delete cache[key];

  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  fs.writeFileSync(
    OUTPUT,
    `// Generated by \`npm run cars:import\` from ${sourceName}. Do not edit by hand:\n` +
      `// change the cars on the admin page and publish again.\n` +
      `import type { Vehicle } from "@/types/vehicle";\n\n` +
      `export const stockUpdatedAt = ${JSON.stringify(updatedAt)};\n\n` +
      `export const stockCars: Vehicle[] = ${JSON.stringify(cars, null, 2)};\n`,
  );

  // Stores, with their photos (only where the admin page keeps them).
  let storeCount = 0;
  if (STORES_FILE && fs.existsSync(STORES_FILE)) {
    const shown: Store[] = [];
    for (const store of stores) {
      const name = texts(store.name);
      if (!STORE_SLUG.test(store.slug) || !name) {
        warn(`Store "${store.slug}" needs a web address and a name, not shown.`, `门店「${store.slug}」缺少网址或名称，未显示。`, "error");
        continue;
      }
      if (store.hidden) continue;
      const { wechatQr, ...photos } = await storePhotos(store.slug, name.zh ?? name.en, cache);
      const contact = storeContact(store, wechatQr);
      shown.push({
        slug: store.slug,
        name,
        description: texts(store.description) ?? { en: "" },
        ...(texts(store.city) ? { city: texts(store.city) } : {}),
        ...(store.since ? { since: store.since } : {}),
        verified: Boolean(store.verified),
        ...(contact ? { contact } : {}),
        ...Object.fromEntries(Object.entries(photos).filter(([, v]) => v && (!Array.isArray(v) || v.length))),
      });
    }
    // Photos of deleted or hidden stores.
    const keep = new Set(shown.map((s) => s.slug));
    if (fs.existsSync(STORE_IMAGES_DIR)) for (const entry of fs.readdirSync(STORE_IMAGES_DIR)) if (!keep.has(entry)) fs.rmSync(path.join(STORE_IMAGES_DIR, entry), { recursive: true, force: true });
    for (const key of Object.keys(cache)) if (key.startsWith("store:") && !keep.has(key.slice(6))) delete cache[key];
    fs.writeFileSync(
      STORES_OUTPUT,
      `// Generated by \`npm run cars:import\` from the stores entered on the admin page. Do not edit by hand.\n` +
        `import type { Store } from "./stores";\n\n` +
        `export const generatedStores: Store[] = ${JSON.stringify(shown, null, 2)};\n`,
    );
    storeCount = shown.length;
  }
  const content = CONTENT_DIR ? await importContent(cars, cache) : null;
  if (CONTENT_DIR) await importCompany(cache);
  fs.writeFileSync(PHOTO_CACHE, JSON.stringify(cache, null, 1));

  const withPhotos = cars.filter((c) => c.images.length).length;
  console.log(`Imported ${cars.length} cars (${withPhotos - borrowed} with photos, ${borrowed} with photos of the same model, ${cars.length - withPhotos} waiting for photos).`);
  if (hidden) console.log(`${hidden} sold cars not shown.`);
  if (storeCount) console.log(`${storeCount} store(s).`);
  if (content) console.log(`${content.news} news article(s), ${content.lots} auction lot(s), ${content.products} mall product(s).`);
  if (warnings.length) {
    console.log(`\n${warnings.length} note(s):`);
    for (const w of warnings) console.log(`  - ${w.en}`);
  }
  writeReport({ ok: true, cars: cars.length, withOwnPhotos: withPhotos - borrowed, borrowed, waiting: cars.length - withPhotos, hidden, skipped: warnings.filter((w) => w.level === "error").length, stores: storeCount, ...content });
}

await main();
