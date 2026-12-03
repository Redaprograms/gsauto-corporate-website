/**
 * The cars and stores as the admin page stores them (data/cars.json and
 * data/stores.json on the server), the rules that fill in what is left empty
 * (English names, powertrain, gearbox…), and the reading of a stock list
 * exported to Excel. Shared by the import (scripts/import-cars.ts) and the
 * admin page, so it has no Node.js or React imports.
 */
import type { BodyType, Drive, EmissionStandard, Powertrain, Transmission } from "../../types/vehicle.ts";
import { BRANDS, PLACES, SERIES, TRIMS, type SeriesInfo } from "./dictionary.ts";

export const STOCK_ID = /^[A-Za-z0-9-]{1,20}$/;
export const STORE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const CAR_STATUSES = ["available", "reserved", "sold"] as const;
/** available = on the website; reserved = on the website, marked reserved; sold = not on the website. */
export type CarStatus = (typeof CAR_STATUSES)[number];

/**
 * One car. Chinese fields are what the yard writes; the English fields and
 * the technical fields are optional: left empty, they are worked out from
 * the Chinese name and the dictionary (src/lib/stock/dictionary.ts).
 */
export interface CarRecord {
  /** Stock ID, e.g. "A0080": also the name of the car's photo folder. */
  id: string;
  status: CarStatus;
  /** Brand in Chinese, e.g. 比亚迪. */
  brand: string;
  /** Model series in Chinese, e.g. 元UP. */
  series: string;
  year: number;
  /** Trim in Chinese, e.g. 401KM 活力版. */
  trim: string;
  brandEn?: string | null;
  modelEn?: string | null;
  trimEn?: string | null;
  bodyType?: BodyType | null;
  powertrain?: Powertrain | null;
  transmission?: Transmission | null;
  drive?: Drive | null;
  seats?: number | null;
  /** "YYYY-MM". */
  registered?: string | null;
  manufactured?: string | null;
  mileageKm?: number | null;
  /** e.g. "1.5T". */
  engine?: string | null;
  /** Emission standard or energy as written, e.g. 国VI, 新能源. */
  emission?: string | null;
  priceCny?: number | null;
  msrpCny?: number | null;
  /** Where the car is, in Chinese ("湖南 长沙"); empty = the Guangzhou yard. */
  origin?: string | null;
  originEn?: string | null;
  /** Slug of the store selling the car. */
  store?: string | null;
  /** Show the photos of this other car (same model) while this one has none. */
  photosFrom?: string | null;
  addedAt?: string;
  updatedAt?: string;
}

export type Lang = "en" | "zh" | "fr" | "ar" | "ru";
export const LANGS: Lang[] = ["zh", "en", "fr", "ar", "ru"];
export type LocalizedText = Partial<Record<Lang, string>>;

/** One store (dealer). Photos are files in data/store-images/<slug>/. */
export interface StoreRecord {
  /** Web address: /stores/<slug>. Fixed once the store is created. */
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  city?: LocalizedText | null;
  since?: number | null;
  verified?: boolean;
  /** Not shown on the website (its cars are still shown). */
  hidden?: boolean;
  /** The store's own contacts, shown on its page instead of GSAUTO's. Its WeChat QR code is "wechat.*" in its photos. */
  contact?: StoreContact | null;
}

export interface StoreContact {
  phone?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  wechatId?: string | null;
}

/**
 * A phone number as links need it (+86…), from what was typed:
 * "138 0013 8000" → "+8613800138000", "020-1234 5678" → "+862012345678".
 */
export function internationalPhone(value: string | null | undefined): string | null {
  const v = (value ?? "").trim();
  if (!v) return null;
  const digits = v.replace(/\D/g, "");
  if (!digits) return null;
  if (v.startsWith("+")) return `+${digits}`;
  if (digits.startsWith("00")) return `+${digits.slice(2)}`;
  // Chinese numbers written without the country code.
  if (/^1\d{10}$/.test(digits)) return `+86${digits}`;
  if (digits.startsWith("0")) return `+86${digits.slice(1)}`;
  return `+${digits}`;
}

export interface CarsFile {
  cars: CarRecord[];
}
export interface StoresFile {
  stores: StoreRecord[];
}

/** Text in a language, else English, else Chinese, else any. */
export function textIn(text: LocalizedText | null | undefined, lang: Lang): string {
  if (!text) return "";
  return text[lang] || text.en || text.zh || Object.values(text).find(Boolean) || "";
}

/** A web address from a name: "Star Motors" → "star-motors". */
export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

// ------------------------------------------------------------------ names

/** "比亚迪 元UP 2024款 401KM 活力版": the car's name as Chinese visitors see it. */
export function chineseName(car: Pick<CarRecord, "brand" | "series" | "year" | "trim">): string {
  return [car.brand, car.series, `${car.year}款`, car.trim].map((s) => String(s ?? "").trim()).filter(Boolean).join(" ");
}

export interface Dictionary {
  brands: Record<string, string>;
  series: Record<string, SeriesInfo>;
  trims: Record<string, string>;
  places: Record<string, string>;
}

/**
 * The built-in dictionary plus the English names typed on the admin page:
 * a new brand or model translated once is translated for every car.
 */
export function dictionaryWith(cars: CarRecord[]): Dictionary {
  const d: Dictionary = { brands: { ...BRANDS }, series: { ...SERIES }, trims: { ...TRIMS }, places: { ...PLACES } };
  for (const car of cars) {
    if (car.brandEn && !d.brands[car.brand]) d.brands[car.brand] = car.brandEn;
  }
  for (const car of cars) {
    const key = `${car.brand}|${car.series}`;
    if (car.modelEn && !findSeries(d, car.brand, car.series)) d.series[key] = { model: car.modelEn, bodyType: car.bodyType ?? guessBodyType(car.series) };
    if (car.trimEn && car.trim && !d.trims[car.trim]) d.trims[car.trim] = car.trimEn;
    if (car.originEn && car.origin && !placeIn(d, car.origin)) d.places[car.origin.replace(/\s+/g, " ").trim()] = car.originEn;
  }
  return d;
}

function findSeries(d: Dictionary, brand: string, series: string): SeriesInfo | undefined {
  const direct = d.series[`${brand}|${series}`];
  if (direct) return direct;
  // The same brand may be written differently ("汉腾" / "汉腾汽车").
  const brandEn = d.brands[brand];
  if (!brandEn) return undefined;
  for (const [key, info] of Object.entries(d.series)) {
    const [b, s] = key.split("|");
    if (s === series && d.brands[b!] === brandEn) return info;
  }
  return undefined;
}

/** "湖南 长沙" → "Changsha, Hunan" (each word translated), or a whole-text translation. */
function placeIn(d: Dictionary, origin: string): string | null {
  const whole = d.places[origin.replace(/\s+/g, " ").trim()];
  if (whole) return whole;
  const parts = origin.split(/\s+/).filter((p) => p && p !== "-");
  if (!parts.length) return null;
  const english = parts.map((p) => d.places[p]);
  return english.every(Boolean) ? english.reverse().join(", ") : null;
}

export interface Resolved {
  brand: string;
  model: string;
  bodyType: BodyType;
  trim: string;
  powertrain: Powertrain;
  transmission: Transmission | null;
  drive: Drive | null;
  seats: number | null;
  engine: string | null;
  emission: EmissionStandard | null;
  location: { zh: string; en: string } | null;
  /** Which names came from the dictionary or the car (false = shown untranslated / built). */
  known: { brand: boolean; model: boolean; trim: boolean; place: boolean };
}

/** Everything the website shows, with the empty fields worked out. */
export function resolve(car: CarRecord, d: Dictionary): Resolved {
  const name = chineseName(car);
  const brandEn = car.brandEn?.trim() || d.brands[car.brand] || "";
  const series = car.modelEn?.trim() ? null : findSeries(d, car.brand, car.series);
  const model = car.modelEn?.trim() || series?.model || "";
  const powertrain = car.powertrain ?? powertrainOf(name, car.emission ?? "");
  const engine = powertrain === "bev" ? null : engineOf(car.engine ?? "");
  const transmission = car.transmission === undefined || car.transmission === null ? transmissionOf(name, powertrain) : car.transmission;
  const drive = car.drive ?? driveOf(name);
  const seats = car.seats ?? (Number(name.match(/(\d{1,2})座/)?.[1]) || null);
  let bodyType = car.bodyType ?? series?.bodyType ?? guessBodyType(name);
  // An electric (or plug-in) van is listed as an EV van.
  if (bodyType === "van" && (powertrain === "bev" || powertrain === "phev" || powertrain === "erev")) bodyType = "ev-van";
  const trimKnown = car.trimEn?.trim() || (car.trim ? d.trims[car.trim] : "");
  const trim = trimKnown || fallbackTrim(engine, transmission, drive, seats, car.trim);
  const origin = (car.origin ?? "").trim();
  const placeEn = car.originEn?.trim() || (origin ? placeIn(d, origin) : null);
  return {
    brand: brandEn || car.brand,
    model: model || car.series,
    bodyType,
    trim,
    powertrain,
    transmission,
    drive,
    seats,
    engine,
    emission: emissionOf(car.emission ?? ""),
    location: origin && placeEn ? { zh: origin.replace(/\s+/g, ""), en: placeEn } : null,
    known: { brand: Boolean(brandEn), model: Boolean(model), trim: Boolean(trimKnown) || !car.trim, place: !origin || Boolean(placeEn) },
  };
}

// ------------------------------------------------------------- detection

export function emissionOf(value: string): EmissionStandard | null {
  const v = value.replace(/\s/g, "").toUpperCase();
  if (/^(国|CHINA)(VI|6)/.test(v)) return "china-6";
  if (/^(国|CHINA)(V|5)/.test(v)) return "china-5";
  if (/^(国|CHINA)(IV|4)/.test(v)) return "china-4";
  if (/^(欧|EURO)(IV|4)/.test(v)) return "euro-4";
  return null;
}

export function powertrainOf(name: string, fuel: string): Powertrain {
  if (/增程|EREV/i.test(name)) return "erev";
  if (/DM-?i|DM-?p|C-DM|插电|PHEV|E\+|\dPH\b/i.test(name)) return "phev";
  if (/双擎|电混|混动|油电|\d\.\dH\b|HEV/i.test(name)) return "hev";
  if (/柴油|diesel/i.test(name) || /柴油/.test(fuel)) return "diesel";
  // A driving range in the name ("401KM") means an electric car (plug-ins were matched above).
  if (/新能源|纯电|电动/.test(fuel) || /纯电|\bEV\b|\d{3}\s*KM/i.test(name)) return "bev";
  return "gasoline";
}

export function transmissionOf(name: string, powertrain: Powertrain): Transmission | null {
  if (/手动|\bMT\b/i.test(name)) return "manual";
  if (/DCT|DSG|双离合/i.test(name)) return "dct";
  if (/CVT/i.test(name)) return "cvt";
  if (/自动|\bAT\b/i.test(name)) return "automatic";
  if (powertrain === "bev") return "single-speed";
  return null;
}

export function driveOf(name: string): Drive | null {
  if (/四驱|4WD|AWD/i.test(name)) return "4wd";
  if (/两驱|2WD/i.test(name)) return "2wd";
  return null;
}

/** "1.80L" → "1.8L", "2.00T" → "2.0T". */
export function engineOf(value: string): string | null {
  const v = value.trim();
  const m = v.match(/^(\d+(?:\.\d+)?)\s*([LT])$/i);
  if (!m) return v || null;
  return `${Number(m[1]).toFixed(1)}${m[2]!.toUpperCase()}`;
}

/** Body type from words in the name, for models not in the dictionary. */
export function guessBodyType(name: string): BodyType {
  if (/皮卡|pickup|双排|单排/i.test(name)) return "pickup";
  if (/MPV|商务|七座|7座/i.test(name)) return "mpv";
  if (/面包|客车|货车|van|厢/i.test(name)) return "van";
  if (/轿车|三厢|sedan/i.test(name)) return "sedan";
  if (/两厢|hatch/i.test(name)) return "hatchback";
  if (/跑车|coupe|轿跑/i.test(name)) return "sports";
  return "suv";
}

/** English trim from the parts we can read, when the trim has no translation. */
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

/** "2024-12", "2024/12", "2024.12", "2024年12月", a date or an ISO string → "YYYY-MM". */
export function yearMonth(value: unknown): string | null {
  if (value instanceof Date) return value.toISOString().slice(0, 7);
  const m = String(value ?? "").trim().match(/^(\d{4})[-/.年](\d{1,2})/);
  if (!m) return null;
  const month = Number(m[2]);
  return month >= 1 && month <= 12 ? `${m[1]}-${String(month).padStart(2, "0")}` : null;
}

// ------------------------------------------------------------ Excel import

export interface Note {
  level: "error" | "warning" | "info";
  en: string;
  zh: string;
}

type Cell = string | number | boolean | Date | null | undefined;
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

export function statusOf(value: string): CarStatus | null {
  const v = value.toLowerCase();
  if (/已售|售出|出库|下架|隐藏|sold|hidden/.test(v)) return "sold";
  if (/订|reserved/.test(v)) return "reserved";
  if (/在厅|在库|在店|在售|整备|available|in stock/.test(v)) return "available";
  return null;
}

/** The store a 门店 text names (its Chinese or English name, or its web address). */
export function storeNamed(stores: StoreRecord[], value: string): StoreRecord | undefined {
  const v = value.trim().toLowerCase();
  if (!v) return undefined;
  return stores.find((s) => s.slug === v || Object.values(s.name).some((n) => n?.trim().toLowerCase() === v));
}

/**
 * Reads a stock list exported from the dealer system (first sheet, with a
 * header row naming the columns in Chinese or English). Rows without a
 * usable stock ID, model year or status are left out and reported.
 */
export function recordsFromSheet(rows: Cell[][], stores: StoreRecord[]): { cars: CarRecord[]; notes: Note[]; ok: boolean } {
  const notes: Note[] = [];
  const note = (en: string, zh: string, level: Note["level"] = "warning") => notes.push({ level, en, zh });
  const headerRow = rows.findIndex((r) => r.some((c) => /brand|品牌/i.test(text(c))));
  if (headerRow < 0) {
    note("Could not find the header row (a column called Brand / 品牌).", "找不到表头（需要一列名为“品牌”）。请上传正确的库存表。", "error");
    return { cars: [], notes, ok: false };
  }
  const index: Partial<Record<Column, number>> = {};
  const units = { mileage: 1, price: 1, msrp: 1 };
  rows[headerRow]!.forEach((cell, i) => {
    const lines = text(cell)
      .split(/\r?\n/)
      .map((l) => l.trim().toLowerCase())
      .filter(Boolean);
    for (const [column, names] of Object.entries(HEADERS) as [Column, string[]][]) {
      if (index[column] == null && lines.some((l) => names.includes(l))) {
        index[column] = i;
        // "万" = 10,000 (prices in 万元, mileage in 万公里).
        const joined = lines.join(" ");
        if (column === "mileage" || column === "price" || column === "msrp") units[column] = joined.includes("万") || joined.includes("10k") ? 10_000 : 1;
      }
    }
  });
  const missing = REQUIRED.filter((c) => index[c] == null);
  if (missing.length) {
    note(`Missing columns: ${missing.map((c) => HEADERS[c][0]).join(", ")}`, `库存表缺少以下列：${missing.map((c) => HEADERS[c].find((h) => /[一-鿿]/.test(h)) ?? HEADERS[c][0]).join("、")}`, "error");
    return { cars: [], notes, ok: false };
  }
  const get = (row: Cell[], column: Column): Cell => (index[column] == null ? null : row[index[column]!]);

  const cars: CarRecord[] = [];
  const seen = new Set<string>();
  for (let r = headerRow + 1; r < rows.length; r++) {
    const row = rows[r]!;
    const brand = text(get(row, "brand"));
    const name = text(get(row, "name"));
    if (!brand || !name) continue; // blank or totals row
    const line = `Row ${r + 1}`;
    const lineZh = `第 ${r + 1} 行`;
    const id = text(get(row, "id"));
    if (!STOCK_ID.test(id)) {
      note(`${line} (${brand} ${name}): missing or invalid stock ID (letters, digits and "-"), row skipped.`, `${lineZh}（${brand} ${name}）：车辆编号缺失或无效（只能包含字母、数字和“-”），已跳过。`, "error");
      continue;
    }
    if (seen.has(id.toLowerCase())) {
      note(`${line}: stock ID "${id}" is used twice, second row skipped.`, `${lineZh}：车辆编号「${id}」重复，已跳过这一行。`, "error");
      continue;
    }
    seen.add(id.toLowerCase());
    const status = statusOf(text(get(row, "status")));
    if (!status) {
      note(`${id}: unknown status "${text(get(row, "status"))}", row skipped.`, `${id}：库存状态「${text(get(row, "status"))}」无法识别，已跳过。可用：在厅、在库、已订、已售、下架。`, "error");
      continue;
    }
    const parts = name.match(/^(.*?)\s*(\d{4})款\s*(.*)$/);
    const year = num(get(row, "year")) ?? (parts?.[2] ? Number(parts[2]) : null);
    if (!year || year < 1990 || year > 2040) {
      note(`${id}: model year missing or invalid, row skipped.`, `${id}：年款缺失或无效，已跳过。`, "error");
      continue;
    }
    const mileage = num(get(row, "mileage"));
    const price = num(get(row, "price"));
    const msrp = num(get(row, "msrp"));
    const storeText = text(get(row, "store"));
    const store = storeNamed(stores, storeText);
    if (storeText && !store) note(`${id}: store "${storeText}" not found; add the store first.`, `${id}：找不到门店「${storeText}」，请先在“门店”中添加。`);
    const origin = text(get(row, "origin")).replace(/^-$/, "");
    // A column missing from the file leaves that field unchanged (undefined).
    const has = (column: Column) => index[column] != null;
    cars.push({
      id,
      status,
      brand,
      series: (parts?.[1] ?? name).trim(),
      year,
      trim: (parts?.[3] ?? "").trim(),
      registered: has("registered") ? yearMonth(get(row, "registered")) : undefined,
      manufactured: has("manufactured") ? yearMonth(get(row, "manufactured")) : undefined,
      mileageKm: mileage == null ? null : Math.round(mileage * units.mileage),
      engine: has("engine") ? text(get(row, "engine")) || null : undefined,
      emission: has("emission") ? text(get(row, "emission")) || null : undefined,
      priceCny: price && price > 0 ? Math.round(price * units.price) : null,
      msrpCny: has("msrp") ? (msrp && msrp > 0 ? Math.round(msrp * units.msrp) : null) : undefined,
      origin: has("origin") ? origin || null : undefined,
      // An unknown store leaves the car's store unchanged.
      store: has("store") && (store || !storeText) ? (store?.slug ?? null) : undefined,
    });
  }
  return { cars, notes, ok: true };
}

/** Fields an Excel import may change on a car that already exists (the rest, like English names, stay). */
export const SHEET_FIELDS = ["status", "brand", "series", "year", "trim", "registered", "manufactured", "mileageKm", "engine", "emission", "priceCny", "msrpCny", "origin", "store"] as const;
