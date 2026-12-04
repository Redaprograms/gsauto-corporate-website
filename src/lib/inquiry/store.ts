/**
 * Every inquiry and bid sent from the website is kept on the server
 * (data/inquiries/<reference>.json) and shown on the admin page (询价 ·
 * Inquiries), whether or not the email to the company could be sent.
 * Server-only. Only what the visitor typed is kept (no IP address).
 */
import fs from "node:fs/promises";
import path from "node:path";
import { AdminError, toTrash } from "@/lib/admin/data";
import { adminAvailable, paths } from "@/lib/admin/paths";
import type { Inquiry } from "./schema";

export interface SavedInquiry {
  reference: string;
  receivedAt: string;
  inquiry: Omit<Inquiry, "website" | "startedAt" | "consent">;
  /** Whether the email to the company was sent (null: not tried yet). */
  emailed: boolean | null;
  handled: boolean;
  handledAt?: string;
}

const REFERENCE = /^GS-\d{8}-[A-Z0-9]{4}$/;
const LIST_LIMIT = 1000;

function fileOf(reference: string): string {
  if (!REFERENCE.test(reference)) throw new AdminError("Unknown inquiry");
  return path.join(paths.inquiries, `${reference}.json`);
}

async function write(record: SavedInquiry) {
  const file = fileOf(record.reference);
  await fs.writeFile(`${file}.saving`, `${JSON.stringify(record, null, 1)}\n`);
  await fs.rename(`${file}.saving`, file);
}

async function read(reference: string): Promise<SavedInquiry> {
  try {
    return JSON.parse(await fs.readFile(fileOf(reference), "utf8")) as SavedInquiry;
  } catch (error) {
    if (error instanceof AdminError) throw error;
    throw new AdminError("询价不存在 · This inquiry no longer exists");
  }
}

/** Keeps a new inquiry; false when it could not be kept (no data folder, disk error). */
export async function saveInquiry(reference: string, receivedAt: string, inquiry: Inquiry): Promise<boolean> {
  if (!adminAvailable) return false;
  try {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { website, startedAt, consent, ...kept } = inquiry;
    await fs.mkdir(paths.inquiries, { recursive: true });
    await write({ reference, receivedAt, inquiry: kept, emailed: null, handled: false });
    return true;
  } catch (error) {
    console.error(`[inquiry] ${reference} could not be saved:`, error);
    return false;
  }
}

/** Notes whether the email to the company was sent. */
export async function markEmailed(reference: string, emailed: boolean) {
  try {
    await write({ ...(await read(reference)), emailed });
  } catch (error) {
    console.error(`[inquiry] ${reference}:`, error);
  }
}

/** The kept inquiries, newest first. */
export async function listInquiries(): Promise<SavedInquiry[]> {
  const names = (await fs.readdir(paths.inquiries).catch(() => [] as string[])).filter((f) => f.endsWith(".json")).sort().reverse().slice(0, LIST_LIMIT);
  const records = await Promise.all(names.map((name) => read(name.slice(0, -5)).catch(() => null)));
  return records.filter((r): r is SavedInquiry => r !== null).sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
}

export async function setHandled(reference: string, handled: boolean) {
  const record = await read(reference);
  await write({ ...record, handled, handledAt: handled ? new Date().toISOString() : undefined });
}

/** Moves an inquiry to the trash (kept 90 days). */
export async function deleteInquiry(reference: string) {
  await toTrash(fileOf(reference), `inquiry-${reference}.json`);
}
