/**
 * Import the yard stock list into the website.
 *
 *   npm run cars:import
 *
 * Reads the newest stock list in the project folder (an .xlsx file whose
 * name contains 车辆库存 or "inventory"; first sheet, as exported from the
 * dealer system) and the photos in `inventory/photos/<Stock ID>/`, then
 * writes:
 *
 * - `src/data/stock/cars.generated.ts`  the cars shown on the website
 * - `public/images/stock/<id>/NN-<hash>.webp`  resized photos (location data removed;
 *    the hash changes with the photo, so browsers never show an old copy)
 *
 * Only public information is copied. Floor prices, negotiation room,
 * purchase dates, appraisers, plates and VINs are never read.
 *
 * Editing the spreadsheet:
 * - add a row to add a car, delete the row (or set the status to 已售) to remove it;
 * - status 在厅 / 在库 = available, 已订 / 预订 = reserved, 已售 / 下架 = not shown;
 * - a new brand or model series must first be added to scripts/cars/dictionary.ts.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { readSheet } from "read-excel-file/node";
import sharp from "sharp";
import { BRAND_NAMES } from "../src/data/brands.ts";
import { brandKey } from "../src/lib/catalog.ts";
import type { Drive, EmissionStandard, Powertrain, Transmission, Vehicle, VehicleImage } from "../src/types/vehicle.ts";
import { BRANDS, PLACES, SERIES, TRIMS, type SeriesInfo } from "./cars/dictionary.ts";

const root = process.cwd();

/** The file given on the command line, or the newest stock list in the project folder. */
function findInventory(): string | null {
  if (process.argv[2]) return path.resolve(root, process.argv[2]);
  const candidates = fs
    .readdirSync(root)
    .filter((f) => /\.xlsx$/i.test(f) && !f.startsWith("~$") && /车辆库存|inventory/i.test(f))
    .map((f) => ({ file: path.join(root, f), mtime: fs.statSync(path.join(root, f)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);
  return candidates[0]?.file ?? null;
}
const INVENTORY = findInventory();
const PHOTOS_DIR = path.join(root, "inventory", "photos");
const IMAGES_DIR = path.join(root, "public", "images", "stock");
const PHOTO_CACHE = path.join(root, "inventory", ".photo-cache.json");
const OUTPUT = path.join(root, "src", "data", "stock", "cars.generated.ts");

const PHOTO_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif", ".avif", ".tif", ".tiff"]);
// Website copies: wide enough for the gallery on a large retina screen; the
// site serves smaller versions to phones. Changing any of these re-makes
// every photo on the next import (they are part of PHOTO_SETTINGS).
const MAX_PHOTO_WIDTH = 1600;
const PHOTO_QUALITY = 75;
const PHOTO_EFFORT = 6;
const PHOTO_SETTINGS = `w${MAX_PHOTO_WIDTH}q${PHOTO_QUALITY}e${PHOTO_EFFORT}`;
const ID_PATTERN = /^[A-Za-z0-9-]{1,20}$/;

const warnings: string[] = [];
const warn = (message: string) => warnings.push(message);

// --------------------------------------------------------------------------- columns

type Column = "no" | "id" | "brand" | "name" | "year" | "registered" | "manufactured" | "mileage" | "engine" | "emission" | "price" | "msrp" | "status" | "origin" | "store";

/** Header text (English line or Chinese line of the bilingual header) → column. */
const HEADERS: Record<Column, string[]> = {
  no: ["no.", "序号"],
  id: ["stock id", "车辆编号"],
  brand: ["brand", "品牌"],
  name: ["model & trim", "车型 / 配置", "车型/配置"],
  year: ["model year", "年款"],
  registered: ["registered", "上牌日期"],
  manufactured: ["manufactured", "出厂日期"],
  mileage: ["mileage (10k km)", "mileage (km)", "表显里程(万公里)", "表显里程(公里)"],
  engine: ["engine", "排量"],
  emission: ["emission / fuel", "排放标准 / 能源", "排放标准"],
  price: ["online price", "网络标价(万元)", "网络标价"],
  msrp: ["new msrp", "新车指导价(万元)", "新车指导价"],
  status: ["status", "库存状态"],
  origin: ["origin", "车源地"],
  store: ["store", "门店"],
};
const REQUIRED: Column[] = ["brand", "name", "year", "mileage", "price", "status"];

type Cell = string | number | boolean | Date | null | undefined;

function mapColumns(header: Cell[]): { index: Partial<Record<Column, number>>; units: { mileage: number; price: number; msrp: number } } {
  const index: Partial<Record<Column, number>> = {};
  const units = { mileage: 1, price: 1, msrp: 1 };
  header.forEach((cell, i) => {
    const lines = String(cell ?? "")
      .split(/\r?\n/)
      .map((l) => l.trim().toLowerCase())
      .filter(Boolean);
    for (const [column, names] of Object.entries(HEADERS) as [Column, string[]][]) {
      if (index[column] == null && lines.some((l) => names.includes(l))) {
        index[column] = i;
        const text = lines.join(" ");
        // "万" = 10,000 (prices in 万元, mileage in 万公里).
        const tenThousand = text.includes("万") || text.includes("10k");
        if (column === "mileage" || column === "price" || column === "msrp") units[column] = tenThousand ? 10_000 : 1;
      }
    }
  });
  return { index, units };
}

// --------------------------------------------------------------------------- parsing helpers

function text(value: Cell): string {
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString();
  return String(value).trim();
}

function num(value: Cell): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const s = text(value).replace(/[,\s]/g, "");
  if (!s || s === "-") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** "2024-12", "2024/12", "2024.12", a date cell or an ISO string → "YYYY-MM". */
function yearMonth(value: Cell): string | null {
  if (value instanceof Date) return value.toISOString().slice(0, 7);
  const m = text(value).match(/^(\d{4})[-/.年](\d{1,2})/);
  if (!m) return null;
  const month = Number(m[2]);
  return month >= 1 && month <= 12 ? `${m[1]}-${String(month).padStart(2, "0")}` : null;
}

function emissionOf(value: string): EmissionStandard | null {
  const v = value.replace(/\s/g, "").toUpperCase();
  if (/^(国|CHINA)(VI|6)/.test(v)) return "china-6";
  if (/^(国|CHINA)(V|5)/.test(v)) return "china-5";
  if (/^(国|CHINA)(IV|4)/.test(v)) return "china-4";
  if (/^(欧|EURO)(IV|4)/.test(v)) return "euro-4";
  return null;
}

function powertrainOf(name: string, fuel: string): Powertrain {
  if (/增程|EREV/i.test(name)) return "erev";
  if (/DM-?i|DM-?p|C-DM|插电|PHEV|E\+|\dPH\b/i.test(name)) return "phev";
  if (/双擎|电混|混动|油电|\d\.\dH\b|HEV/i.test(name)) return "hev";
  if (/柴油|diesel/i.test(name) || /柴油/.test(fuel)) return "diesel";
  if (/新能源|纯电|电动/.test(fuel) || /纯电|\bEV\b/i.test(name)) return "bev";
  return "gasoline";
}

function transmissionOf(name: string, powertrain: Powertrain): Transmission | null {
  if (/手动|\bMT\b/i.test(name)) return "manual";
  if (/DCT|DSG|双离合/i.test(name)) return "dct";
  if (/CVT/i.test(name)) return "cvt";
  if (/自动|\bAT\b/i.test(name)) return "automatic";
  if (powertrain === "bev") return "single-speed";
  return null;
}

function driveOf(name: string): Drive | null {
  if (/四驱|4WD|AWD/i.test(name)) return "4wd";
  if (/两驱|2WD/i.test(name)) return "2wd";
  return null;
}

/** "1.80L" → "1.8L", "2.00T" → "2.0T". */
function engineOf(value: string): string | null {
  const m = value.match(/^(\d+(?:\.\d+)?)\s*([LT])$/i);
  if (!m) return value || null;
  return `${Number(m[1]).toFixed(1)}${m[2]!.toUpperCase()}`;
}

function findSeries(brandZh: string, brandEn: string, series: string): SeriesInfo | undefined {
  const direct = SERIES[`${brandZh}|${series}`];
  if (direct) return direct;
  // The same brand may be written differently ("汉腾" / "汉腾汽车").
  for (const [key, info] of Object.entries(SERIES)) {
    const [b, s] = key.split("|");
    if (s === series && BRANDS[b!] === brandEn) return info;
  }
  return undefined;
}

/** English trim from the parts we can read, when the trim is not in the dictionary. */
function fallbackTrim(engine: string | null, transmission: Transmission | null, drive: Drive | null, seats: number | null, name: string): string {
  const range = name.match(/(\d{3})\s*KM/i)?.[1];
  const parts = [
    engine,
    range ? `${range} km` : null,
    transmission && transmission !== "single-speed" ? ({ automatic: "Automatic", manual: "Manual", dct: "DCT", cvt: "CVT" } as const)[transmission] : null,
    drive?.toUpperCase(),
    seats ? `${seats} seats` : null,
  ].filter(Boolean);
  return parts.join(" ");
}

/** "湖南 长沙" → { zh: "湖南长沙", en: "Changsha, Hunan" }. */
function placeOf(value: string, id: string): { zh: string; en: string } | null {
  const parts = value.split(/\s+/).filter((p) => p && p !== "-");
  if (!parts.length) return null;
  const english = parts.map((p) => PLACES[p]);
  if (english.some((e) => !e)) {
    warn(`${id}: place "${value}" is not in scripts/cars/dictionary.ts yet, location not shown.`);
    return null;
  }
  return { zh: parts.join(""), en: english.reverse().join(", ") };
}

type Status = "available" | "reserved" | "hidden";

/** Body type from words in the name, for models not in the dictionary yet. */
function guessBodyType(name: string): SeriesInfo["bodyType"] {
  if (/皮卡|pickup|双排|单排/i.test(name)) return "pickup";
  if (/MPV|商务|七座|7座/i.test(name)) return "mpv";
  if (/面包|客车|货车|van|厢/i.test(name)) return "van";
  if (/轿车|三厢|sedan/i.test(name)) return "sedan";
  if (/两厢|hatch/i.test(name)) return "hatchback";
  if (/跑车|coupe|轿跑/i.test(name)) return "sports";
  return "suv";
}

function statusOf(value: string): Status | null {
  const v = value.toLowerCase();
  if (/已售|售出|出库|下架|隐藏|sold|hidden/.test(v)) return "hidden";
  if (/订|reserved/.test(v)) return "reserved";
  if (/在厅|在库|在店|在售|整备|available|in stock/.test(v)) return "available";
  return null;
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

async function processPhotos(id: string, alt: string, cache: PhotoCache): Promise<VehicleImage[]> {
  const dir = path.join(PHOTOS_DIR, id);
  fs.mkdirSync(dir, { recursive: true });
  const files = fs
    .readdirSync(dir)
    .filter((f) => !f.startsWith(".") && PHOTO_EXTENSIONS.has(path.extname(f).toLowerCase()))
    // "cover.jpg" first, then natural order (2 before 10).
    .sort((a, b) => Number(!/^cover/i.test(a)) - Number(!/^cover/i.test(b)) || a.localeCompare(b, "en", { numeric: true }));
  const slugDir = id.toLowerCase();
  const outDir = path.join(IMAGES_DIR, slugDir);
  if (!files.length) {
    fs.rmSync(outDir, { recursive: true, force: true });
    delete cache[id];
    return [];
  }

  const signature = [
    PHOTO_SETTINGS,
    ...files.map((f) => {
      const stat = fs.statSync(path.join(dir, f));
      return `${f}:${stat.size}:${stat.mtimeMs}`;
    }),
  ].join("|");
  const cached = cache[id];
  if (cached && cached.signature === signature && cached.images.every((img) => fs.existsSync(path.join(root, "public", img.src)))) {
    return cached.images.map((img, i) => ({ ...img, alt: `${alt} – ${i + 1}` }));
  }

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  const images: VehicleImage[] = [];
  let failed = false;
  for (const file of files) {
    const n = String(images.length + 1).padStart(2, "0");
    let source = path.join(dir, file);
    let temporary: string | null = null;
    try {
      // iPhone HEIC photos: sharp's prebuilt binaries cannot decode them, so on
      // macOS convert a copy to JPEG with the built-in `sips` tool first.
      if (/\.hei[cf]$/i.test(file) && process.platform === "darwin") {
        temporary = path.join(os.tmpdir(), `gsauto-${process.pid}-${id}-${n}.jpg`);
        execFileSync("sips", ["-s", "format", "jpeg", source, "--out", temporary], { stdio: "ignore" });
        source = temporary;
      }
      // rotate() applies the phone's orientation; metadata (GPS, camera) is not copied.
      const { data, info } = await sharp(source)
        .rotate()
        .resize({ width: MAX_PHOTO_WIDTH, withoutEnlargement: true })
        .webp({ quality: PHOTO_QUALITY, effort: PHOTO_EFFORT })
        .toBuffer({ resolveWithObject: true });
      // The name carries a hash of the content, so a changed photo gets a new
      // address and browsers and image caches never show the old one.
      const name = `${n}-${createHash("sha1").update(data).digest("hex").slice(0, 8)}.webp`;
      fs.writeFileSync(path.join(outDir, name), data);
      images.push({ src: `/images/stock/${slugDir}/${name}`, alt: `${alt} – ${images.length + 1}`, width: info.width, height: info.height, kind: "official" });
    } catch (error) {
      failed = true;
      warn(`${id}: could not read photo "${file}" (${(error as Error).message.split("\n")[0]}). Save it as JPG and run the import again.`);
    } finally {
      if (temporary) fs.rmSync(temporary, { force: true });
    }
  }
  // A failed photo is retried (and reported again) on the next import.
  cache[id] = { signature: failed ? `${signature}|failed` : signature, images };
  return images;
}

// --------------------------------------------------------------------------- main

async function main() {
  if (!INVENTORY || !fs.existsSync(INVENTORY)) {
    console.error("No stock list found. Put the .xlsx file (name containing 车辆库存 or inventory) in the project folder.");
    process.exit(1);
  }
  console.log(`Reading ${path.basename(INVENTORY)}`);
  const rows = (await readSheet(INVENTORY, 1)) as Cell[][];
  const headerRow = rows.findIndex((r) => r.some((c) => /brand|品牌/i.test(text(c))));
  if (headerRow < 0) {
    console.error("Could not find the header row (a column called Brand / 品牌).");
    process.exit(1);
  }
  const { index, units } = mapColumns(rows[headerRow]!);
  const missing = REQUIRED.filter((c) => index[c] == null);
  if (missing.length) {
    console.error(`Missing columns in the inventory file: ${missing.map((c) => HEADERS[c][0]).join(", ")}`);
    process.exit(1);
  }
  const get = (row: Cell[], column: Column): Cell => (index[column] == null ? null : row[index[column]!]);

  const updatedAt = fs.statSync(INVENTORY).mtime.toISOString().slice(0, 10);
  const cache = readCache();
  const cars: Vehicle[] = [];
  const seen = new Set<string>();
  let hidden = 0;
  let skipped = 0;

  for (let r = headerRow + 1; r < rows.length; r++) {
    const row = rows[r]!;
    const brandZh = text(get(row, "brand"));
    const name = text(get(row, "name"));
    if (!brandZh || !name) continue; // blank or totals row
    const line = `Row ${r + 1}`;

    const no = num(get(row, "no"));
    let id = text(get(row, "id"));
    if (!id) {
      if (no == null) {
        warn(`${line}: no stock ID and no number, skipped.`);
        skipped++;
        continue;
      }
      id = `N${no}`;
      warn(`${line} (${brandZh} ${name}): no stock ID, using "${id}" for now. Add a stock ID in the file (the car's web address will change).`);
    }
    if (!ID_PATTERN.test(id)) {
      warn(`${line}: stock ID "${id}" may only contain letters, digits and "-", skipped.`);
      skipped++;
      continue;
    }
    if (seen.has(id.toLowerCase())) {
      const temporary = no != null ? `N${no}` : null;
      if (!temporary || seen.has(temporary.toLowerCase())) {
        warn(`${line}: stock ID "${id}" is used twice, second row skipped.`);
        skipped++;
        continue;
      }
      warn(`${line} (${brandZh} ${name}): stock ID "${id}" is already used by another car, using "${temporary}" for now. Give this car its own stock ID.`);
      id = temporary;
    }
    seen.add(id.toLowerCase());

    const status = statusOf(text(get(row, "status")));
    if (status == null) {
      warn(`${id}: unknown status "${text(get(row, "status"))}", not shown on the website.`);
      hidden++;
      continue;
    }
    if (status === "hidden") {
      hidden++;
      continue;
    }

    const parts = name.match(/^(.*?)\s*(\d{4})款\s*(.*)$/);
    const seriesZh = (parts?.[1] ?? name).trim();
    const trimZh = (parts?.[3] ?? "").trim();
    // A brand or model missing from the dictionary is still shown, as written
    // in the stock list (not translated); the note says what to add.
    let brand = BRANDS[brandZh];
    if (!brand) {
      brand = brandZh;
      warn(`${id}: brand "${brandZh}" is not in scripts/cars/dictionary.ts yet, shown as written (not translated).`);
    }
    if (BRANDS[brandZh] && !BRAND_NAMES[brand]) {
      warn(`${id}: brand "${brand}" has no Chinese and Arabic names in src/data/brands.ts yet; add them so the brand lists are translated.`);
    }
    let series = BRANDS[brandZh] ? findSeries(brandZh, brand, seriesZh) : undefined;
    if (!series) {
      series = { model: seriesZh || name, bodyType: guessBodyType(name) };
      warn(`${id}: model "${seriesZh || name}" is not in scripts/cars/dictionary.ts yet, shown as written; body type guessed as "${series.bodyType}".`);
    }

    const year = num(get(row, "year")) ?? (parts?.[2] ? Number(parts[2]) : null);
    if (!year || year < 1990 || year > 2040) {
      warn(`${id}: model year missing or invalid, car skipped.`);
      skipped++;
      continue;
    }

    const fuel = text(get(row, "emission"));
    const powertrain = powertrainOf(name, fuel);
    const engine = powertrain === "bev" ? null : engineOf(text(get(row, "engine")));
    const transmission = transmissionOf(name, powertrain);
    const drive = driveOf(name);
    const seats = Number(name.match(/(\d{1,2})座/)?.[1]) || null;
    const mileage = num(get(row, "mileage"));
    const mileageKm = mileage == null ? null : Math.round(mileage * units.mileage);
    const registered = yearMonth(get(row, "registered"));
    const price = num(get(row, "price"));
    const msrp = num(get(row, "msrp"));

    let trim = TRIMS[trimZh];
    if (trim == null) {
      trim = fallbackTrim(engine, transmission, drive, seats, trimZh);
      if (trimZh) warn(`${id}: trim "${trimZh}" has no English translation yet, showing "${trim}". Add it to scripts/cars/dictionary.ts.`);
    }

    const title = `${brand} ${series.model}`;
    const images = await processPhotos(id, `${year} ${title}`, cache);

    cars.push({
      slug: [brandKey(brand), brandKey(series.model), String(year), id.toLowerCase()].join("-"),
      brand,
      model: series.model,
      variant: trim || null,
      // An electric (or plug-in) van is listed as an EV van.
      bodyType: series.bodyType === "van" && (powertrain === "bev" || powertrain === "phev" || powertrain === "erev") ? "ev-van" : series.bodyType,
      powertrain,
      powertrainBasis: "model-designation",
      modelYear: year,
      seats,
      keySpecs: [],
      specGroups: [],
      images,
      availability: "in-stock",
      price: price && price > 0 ? { amount: Math.round(price * units.price), currency: "CNY", basis: "EXW", updatedAt } : null,
      stock: {
        id,
        condition: registered || (mileageKm ?? 0) > 50 ? "used" : "new",
        mileageKm,
        registered,
        manufactured: yearMonth(get(row, "manufactured")),
        engine,
        emission: emissionOf(fuel),
        transmission,
        drive,
        trim,
        originalName: `${brandZh} ${name}`,
        reserved: status === "reserved",
        msrpCny: msrp && msrp > 0 ? Math.round(msrp * units.msrp) : null,
        location: placeOf(text(get(row, "origin")), id),
        // The store (门店) selling the car: links it to its store page (src/data/stores.ts).
        store: text(get(row, "store")) || null,
        // Row in the stock list: cars added lower in the sheet (newer) are listed first.
        row: r + 1,
      },
      source: { origin: "inventory", retrievedAt: updatedAt },
    });
  }

  // Cars without their own photos can show another car's photos of the same
  // model: put a file "same-as.txt" containing that car's stock ID (e.g. A0071)
  // in the car's photo folder. They are marked as representative, so the
  // website labels them "Representative image".
  let borrowed = 0;
  for (const car of cars) {
    if (car.images.length) continue;
    const file = path.join(PHOTOS_DIR, car.stock!.id, "same-as.txt");
    if (!fs.existsSync(file)) continue;
    const donorId = fs.readFileSync(file, "utf8").trim().split(/\s+/)[0]?.toUpperCase();
    const donor = cars.find((c) => c.stock!.id.toUpperCase() === donorId && c.images.some((i) => i.kind === "official"));
    if (!donor) {
      warn(`${car.stock!.id}: same-as.txt names "${donorId}", which has no photos of its own.`);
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
  for (const id of Object.keys(cache)) if (!cars.some((c) => c.stock!.id === id)) delete cache[id];
  fs.writeFileSync(PHOTO_CACHE, JSON.stringify(cache, null, 1));

  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  fs.writeFileSync(
    OUTPUT,
    `// Generated by \`npm run cars:import\` from ${path.basename(INVENTORY)}. Do not edit by hand:\n` +
      `// change the spreadsheet (or scripts/cars/dictionary.ts) and run the import again.\n` +
      `import type { Vehicle } from "@/types/vehicle";\n\n` +
      `export const stockUpdatedAt = ${JSON.stringify(updatedAt)};\n\n` +
      `export const stockCars: Vehicle[] = ${JSON.stringify(cars, null, 2)};\n`,
  );

  const withPhotos = cars.filter((c) => c.images.length).length;
  console.log(`Imported ${cars.length} cars (${withPhotos - borrowed} with photos, ${borrowed} with photos of the same model, ${cars.length - withPhotos} waiting for photos).`);
  if (hidden) console.log(`${hidden} sold or hidden cars not shown.`);
  if (skipped) console.log(`${skipped} rows skipped (see below).`);
  if (warnings.length) {
    console.log(`\n${warnings.length} note(s):`);
    for (const w of warnings) console.log(`  - ${w}`);
  }
}

await main();
