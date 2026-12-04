/**
 * Files the admin page reads and changes in the data folder: publish status,
 * the last import's report, and the photos of cars and stores. Every change
 * asks the server to publish (rebuild) the website; the server does it in
 * the background. The cars and stores themselves are in ./records.ts.
 */
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";
import { CONTENT_ID, PHOTO_FOLDERS } from "@/lib/content/records";
import { DATA_DIR, paths, STOCK_ID, STORE_SLUG } from "./paths";

const run = promisify(execFile);

export const PHOTO_TYPES = new Set([".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif", ".avif", ".tif", ".tiff"]);
const MAX_PHOTO_BYTES = 40 * 1024 * 1024;

export class AdminError extends Error {}

// ----------------------------------------------------------------- publishing

/** Ask the server to publish the website (picked up by gsauto-rebuild.path). */
export async function requestPublish() {
  await fs.writeFile(paths.request, `${new Date().toISOString()}\n`);
}

export interface PublishStatus {
  state: "idle" | "running" | "done" | "failed";
  step: string;
  startedAt: string | null;
  at: string | null;
}

export async function readJson<T>(file: string): Promise<T | null> {
  try {
    return JSON.parse(await fs.readFile(file, "utf8")) as T;
  } catch {
    return null;
  }
}

async function mtime(file: string): Promise<number> {
  try {
    return (await fs.stat(file)).mtimeMs;
  } catch {
    return 0;
  }
}

export async function publishState() {
  const status = (await readJson<PublishStatus>(paths.status)) ?? { state: "idle", step: "", startedAt: null, at: null };
  const requested = await mtime(paths.request);
  const started = status.startedAt ? Date.parse(status.startedAt) : 0;
  // A request newer than the last build start: waiting to begin.
  const waiting = requested > started + 1000 && status.state !== "running";
  return { ...status, waiting, requestedAt: requested ? new Date(requested).toISOString() : null };
}

export async function importReport() {
  return readJson<{
    ok: boolean;
    finishedAt: string;
    file: string | null;
    cars?: number;
    withOwnPhotos?: number;
    borrowed?: number;
    waiting?: number;
    hidden?: number;
    skipped?: number;
    stores?: number;
    notes: { level: "error" | "warning" | "info"; en: string; zh: string }[];
  }>(paths.report);
}

export async function logTail(lines = 40): Promise<string> {
  try {
    return (await fs.readFile(paths.log, "utf8")).split("\n").slice(-lines).join("\n");
  } catch {
    return "";
  }
}

// --------------------------------------------------------------------- photos

/**
 * A photo folder: a car's (photos/<stock ID>), a store's (store-photos/<slug>),
 * a news article's, an auction lot's or a mall product's (news-photos/<id>…).
 */
export type Owner = { car: string } | { store: string } | { news: string } | { lot: string } | { product: string } | { company: string };
export const OWNER_KEYS = ["car", "store", "news", "lot", "product", "company"] as const;
/** The company's own pictures (only its WeChat QR code): ?company=gsauto. */
export const COMPANY_OWNER = "gsauto";

export function ownerDir(owner: Owner): string {
  if ("car" in owner) {
    if (!STOCK_ID.test(owner.car)) throw new AdminError("车辆编号无效 · Invalid stock ID");
    return path.join(paths.photos, owner.car);
  }
  if ("store" in owner) {
    if (!STORE_SLUG.test(owner.store)) throw new AdminError("门店无效 · Invalid store");
    return path.join(paths.storePhotos, owner.store);
  }
  if ("company" in owner) {
    if (owner.company !== COMPANY_OWNER) throw new AdminError("Unknown");
    return paths.companyPhotos;
  }
  const [folder, id] = "news" in owner ? [PHOTO_FOLDERS.news, owner.news] : "lot" in owner ? [PHOTO_FOLDERS.lots, owner.lot] : [PHOTO_FOLDERS.products, owner.product];
  if (!CONTENT_ID.test(id)) throw new AdminError("编号无效 · Invalid ID");
  return path.join(DATA_DIR, folder, id);
}

const isPhoto = (f: string) => !f.startsWith(".") && PHOTO_TYPES.has(path.extname(f).toLowerCase());

function photoPath(owner: Owner, name: string): string {
  const base = path.basename(name);
  if (base !== name || !isPhoto(base)) throw new AdminError("Unknown photo");
  return path.join(ownerDir(owner), base);
}

/** In the order the website shows them: cover first, then by name. */
function photoOrder(a: string, b: string) {
  return Number(!/^cover/i.test(a)) - Number(!/^cover/i.test(b)) || a.localeCompare(b, "en", { numeric: true });
}

/** Photos with their size and a version (changes when the file is replaced, for previews). */
export async function listPhotos(owner: Owner): Promise<{ name: string; size: number; v: number }[]> {
  const dir = ownerDir(owner);
  const files = (await fs.readdir(dir).catch(() => [] as string[])).filter(isPhoto).sort(photoOrder);
  return Promise.all(
    files.map(async (name) => {
      const stat = await fs.stat(path.join(dir, name));
      return { name, size: stat.size, v: Math.round(stat.mtimeMs) };
    }),
  );
}

/** Photo counts per car folder (for the car list). */
export async function photoCounts(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  const dirs = await fs.readdir(paths.photos, { withFileTypes: true }).catch(() => []);
  await Promise.all(
    dirs
      .filter((d) => d.isDirectory() && STOCK_ID.test(d.name))
      .map(async (d) => {
        counts[d.name] = (await fs.readdir(path.join(paths.photos, d.name))).filter(isPhoto).length;
      }),
  );
  return counts;
}

function safeName(original: string): string {
  const ext = path.extname(original).toLowerCase();
  const stem = path.basename(original, path.extname(original)).replace(/[^\w-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60) || "photo";
  return `${stem}${ext}`;
}

function checkPhoto(file: File) {
  if (!PHOTO_TYPES.has(path.extname(file.name).toLowerCase())) throw new AdminError(`不支持的文件类型 · Not a photo: ${file.name}`);
  if (file.size > MAX_PHOTO_BYTES) throw new AdminError(`照片太大 · Photo too large (max 40 MB): ${file.name}`);
}

/** Adds photos; returns the names they were saved under. */
export async function addPhotos(owner: Owner, files: File[]): Promise<string[]> {
  const dir = ownerDir(owner);
  await fs.mkdir(dir, { recursive: true });
  const existing = new Set((await fs.readdir(dir)).map((f) => f.toLowerCase()));
  const saved: string[] = [];
  for (const file of files) {
    checkPhoto(file);
    const ext = path.extname(file.name).toLowerCase();
    let name = safeName(file.name);
    // A newly added photo never replaces the cover (or a store's logo or WeChat code) by accident.
    if (/^(cover|logo|wechat)/i.test(name)) name = `photo-${name}`;
    for (let n = 2; existing.has(name.toLowerCase()); n++) name = safeName(`photo-${path.basename(file.name, ext)}-${n}${ext}`);
    existing.add(name.toLowerCase());
    await fs.writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
    saved.push(name);
  }
  return saved;
}

export const STORE_IMAGE_KINDS = ["logo", "cover", "wechat"] as const;
export type StoreImageKind = (typeof STORE_IMAGE_KINDS)[number];

/** Sets a store's logo, cover photo or WeChat QR code, or the company's WeChat QR code (the previous one goes to the trash). */
export async function setSingleImage(owner: { store: string } | { company: string }, kind: StoreImageKind, file: File) {
  if ("company" in owner && kind !== "wechat") throw new AdminError("Unknown");
  checkPhoto(file);
  const dir = ownerDir(owner);
  const label = "store" in owner ? owner.store : "company";
  await fs.mkdir(dir, { recursive: true });
  for (const other of await fs.readdir(dir)) if (other.toLowerCase().startsWith(`${kind}.`)) await toTrash(path.join(dir, other), `${label}-${other}`);
  await fs.writeFile(path.join(dir, `${kind}${path.extname(file.name).toLowerCase()}`), Buffer.from(await file.arrayBuffer()));
}

export async function deletePhoto(owner: Owner, name: string) {
  await fs.unlink(photoPath(owner, name));
}

/** Makes this photo the cover (shown first) of a car, article, lot or product; the old cover becomes a normal photo. */
export async function setCover(owner: Owner, name: string) {
  if ("store" in owner || "company" in owner) throw new AdminError("Not for stores");
  const file = photoPath(owner, name);
  const dir = ownerDir(owner);
  for (const other of await fs.readdir(dir)) {
    if (/^cover/i.test(other) && other !== name) {
      await fs.rename(path.join(dir, other), path.join(dir, `previous-${Date.now()}${path.extname(other).toLowerCase()}`));
    }
  }
  if (!/^cover/i.test(name)) await fs.rename(file, path.join(dir, `cover${path.extname(name).toLowerCase()}`));
}

/** A small JPEG preview of a photo (iPhone HEIC photos are converted first). */
export async function thumbnail(owner: Owner, name: string): Promise<Buffer> {
  let source = photoPath(owner, name);
  let temporary: string | null = null;
  try {
    if (/\.hei[cf]$/i.test(name)) {
      temporary = path.join(os.tmpdir(), `gsauto-thumb-${process.pid}-${Date.now()}.jpg`);
      await run(process.platform === "darwin" ? "sips" : "heif-dec", process.platform === "darwin" ? ["-s", "format", "jpeg", source, "--out", temporary] : [source, temporary]);
      source = temporary;
    }
    // Logos and QR codes whole (square), photos cropped to 4:3.
    const whole = /^(logo|wechat)\./i.test(name);
    return await sharp(source)
      .rotate()
      .resize(whole ? { width: 360, height: 360, fit: "contain", background: "#ffffff" } : { width: 360, height: 270, fit: "cover" })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 80 })
      .toBuffer();
  } finally {
    if (temporary) await fs.unlink(temporary).catch(() => {});
  }
}

// ---------------------------------------------------------------------- trash

/** Moves a file or folder to data/trash (kept 90 days), instead of erasing it. */
export async function toTrash(source: string, name: string) {
  try {
    await fs.access(source);
  } catch {
    return;
  }
  await fs.mkdir(paths.trash, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  await fs.rename(source, path.join(paths.trash, `${stamp}_${name}`));
  // Empty the trash of anything older than 90 days.
  const limit = Date.now() - 90 * 24 * 3600 * 1000;
  for (const entry of await fs.readdir(paths.trash)) {
    const stat = await fs.stat(path.join(paths.trash, entry)).catch(() => null);
    if (stat && stat.mtimeMs < limit) await fs.rm(path.join(paths.trash, entry), { recursive: true, force: true });
  }
}

/** Renames a car's photo folder (when its stock ID changes). */
export async function renamePhotoFolder(from: string, to: string) {
  const source = ownerDir({ car: from });
  const target = ownerDir({ car: to });
  try {
    await fs.access(source);
  } catch {
    return;
  }
  await fs.mkdir(target, { recursive: true });
  // Move each file (the new ID may already have photos: nothing is overwritten).
  const existing = new Set((await fs.readdir(target)).map((f) => f.toLowerCase()));
  for (const file of await fs.readdir(source)) {
    let name = file;
    for (let n = 2; existing.has(name.toLowerCase()); n++) name = `${path.basename(file, path.extname(file))}-${n}${path.extname(file)}`;
    existing.add(name.toLowerCase());
    await fs.rename(path.join(source, file), path.join(target, name));
  }
  await fs.rmdir(source).catch(() => {});
}
