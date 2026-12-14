/**
 * The shipments, kept on the server in data/shipments.json (a copy is kept in
 * data/history before each change). Edited on the admin page; read by the
 * tracking page on every visit, so a change shows at once, without publishing.
 * Server-only.
 */
import { z } from "zod";
import { AdminError, readJson } from "@/lib/admin/data";
import { paths } from "@/lib/admin/paths";
import { locales } from "@/i18n/locales";
import { check, LABELS, locked, optionalText, writeWithBackup } from "@/lib/admin/records";
import { containsVin, isCode, newCode, nextHistory, SHIPMENT_STEPS, stepDates, validContainer, validImo, type Shipment } from "./records";

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)))
  .nullish()
  .or(z.literal("").transform(() => null))
  .transform((v) => v || null);

const imo = z
  .string()
  .nullish()
  .transform((v) => (v ?? "").replace(/\D/g, "") || null)
  .refine((v) => v === null || validImo(v));

const container = z
  .string()
  .nullish()
  .transform((v) => (v ?? "").toUpperCase().replace(/[^0-9A-Z]/g, "") || null)
  .refine((v) => v === null || validContainer(v));

const schema = z.object({
  status: z.enum(SHIPMENT_STEPS),
  customer: z.string().trim().min(1).max(80),
  cars: optionalText(200),
  vessel: optionalText(60).transform((v) => v?.toUpperCase() ?? null),
  imo,
  container,
  billOfLading: optionalText(40),
  from: optionalText(80),
  to: optionalText(80),
  departure: date,
  eta: date,
  location: optionalText(100),
  note: optionalText(600),
  internalNote: optionalText(1000),
  language: z.enum(locales).catch("en"),
});

/** Fields the buyer sees: a VIN must never be written in them. */
const SHOWN = ["cars", "vessel", "billOfLading", "from", "to", "location", "note"] as const;

/** Today in China (YYYY-MM-DD). */
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(new Date());

export async function listShipments(): Promise<Shipment[]> {
  const saved = (await readJson<{ shipments: Shipment[] }>(paths.shipments))?.shipments ?? [];
  // Records saved before the location and history existed.
  return saved.map((s) => ({ ...s, location: s.location ?? null, history: s.history ?? [] }));
}

/** The shipment with this tracking number, or null. */
export async function findShipment(code: string): Promise<Shipment | null> {
  if (!isCode(code)) return null;
  return (await listShipments()).find((s) => s.code === code) ?? null;
}

/** Adds a shipment (code null: a new tracking number is made) or saves changes to one. */
export function saveShipment(input: unknown, code: string | null): Promise<Shipment> {
  return locked(async () => {
    const fields = check(schema, input);
    for (const key of SHOWN) {
      if (fields[key] && containsVin(fields[key])) throw new AdminError(`${LABELS[key]}：不能填写车架号 · Do not write a VIN here (it would be shown to the buyer)`);
    }
    if (fields.departure && fields.eta && fields.eta < fields.departure) throw new AdminError("预计到港日期不能早于开船日期 · The estimated arrival cannot be before the departure");

    const shipments = await listShipments();
    const now = new Date().toISOString();
    const index = code === null ? -1 : shipments.findIndex((s) => s.code === code);
    if (code !== null && index < 0) throw new AdminError("这条发货记录不存在 · This shipment no longer exists");
    const previous = shipments[index];

    let newNumber = newCode();
    while (shipments.some((s) => s.code === newNumber)) newNumber = newCode();
    const shipment: Shipment = {
      code: previous?.code ?? newNumber,
      ...fields,
      steps: stepDates(previous?.steps ?? {}, fields.status, today()),
      history: nextHistory(previous, fields.status, fields.location, today()),
      createdAt: previous?.createdAt ?? now,
      updatedAt: now,
    };
    if (previous) shipments[index] = shipment;
    else shipments.unshift(shipment);
    await writeWithBackup(paths.shipments, { shipments });
    return shipment;
  });
}

/** Removes a shipment (the copy in data/history keeps it). */
export function deleteShipment(code: string): Promise<void> {
  return locked(async () => {
    const shipments = await listShipments();
    const kept = shipments.filter((s) => s.code !== code);
    if (kept.length === shipments.length) throw new AdminError("这条发货记录不存在 · This shipment no longer exists");
    await writeWithBackup(paths.shipments, { shipments: kept });
  });
}
