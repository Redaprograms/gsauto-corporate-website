/**
 * Inquiry validation — shared by the API route (authoritative) and the client
 * form (instant feedback). Error messages are translation keys under
 * `form.errors.*`, so the same rules produce localized messages.
 */
import { z } from "zod";
import { locales } from "../../i18n/locales.ts";

export const INQUIRY_TYPES = ["vehicle", "lease", "bid", "parts", "services", "partnership", "other"] as const;
export type InquiryType = (typeof INQUIRY_TYPES)[number];

/** Minimum time (ms) a human needs to fill the form — faster submissions are bots. */
export const MIN_FILL_MS = 2500;

const text = (max: number) => z.string().trim().max(max, "tooLong");
const optionalText = (max: number) => text(max).optional();

export const inquirySchema = z
  .object({
    name: text(100).min(2, "required"),
    company: optionalText(120),
    email: z.string().trim().max(200, "tooLong").email("email").optional(),
    phone: z
      .string()
      .trim()
      .max(40, "tooLong")
      .regex(/^[+()\d\s.-]{6,}$/, "required")
      .optional(),
    country: optionalText(80),
    vehicle: optionalText(160),
    vehicleSlug: z
      .string()
      .trim()
      .max(120)
      .regex(/^[a-z0-9-]+$/)
      .optional(),
    quantity: z.coerce.number().int("quantity").min(1, "quantity").max(10000, "quantity").optional(),
    /** Auction lot number (Bid). */
    lotId: z
      .string()
      .trim()
      .max(40)
      .regex(/^[A-Za-z0-9-]+$/)
      .optional(),
    /** Sealed bid in whole USD (Bid). */
    bidAmount: z.coerce.number().int("bidAmount").min(1, "bidAmount").max(100_000_000, "bidAmount").optional(),
    /** Mall product SKU (Parts). */
    productSku: z
      .string()
      .trim()
      .max(40)
      .regex(/^[A-Za-z0-9-]+$/)
      .optional(),
    inquiryType: z.enum(INQUIRY_TYPES).default("vehicle"),
    message: text(4000).min(10, "tooShort"),
    consent: z.literal(true, { error: "consent" }),
    locale: z.enum(locales).default("en"),
    pageUrl: z.string().trim().max(500).optional(),
    /** Honeypot — real users never see or fill this field. */
    website: z.string().max(0).optional(),
    /** Client timestamp (ms) when the form was rendered. */
    startedAt: z.coerce.number().optional(),
  })
  .refine((d) => Boolean(d.email || d.phone), { message: "contactMethod", path: ["email"] })
  .refine((d) => d.inquiryType !== "bid" || (d.bidAmount != null && Boolean(d.lotId)), { message: "bidAmount", path: ["bidAmount"] });

export type InquiryInput = z.input<typeof inquirySchema>;
export type Inquiry = z.output<typeof inquirySchema>;

/** Convert empty strings (from HTML forms) to undefined and "on"/"true" checkboxes to booleans. */
export function normalizeInquiryPayload(raw: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string" && value.trim() === "") continue;
    out[key] = value;
  }
  if (out.consent === "on" || out.consent === "true") out.consent = true;
  return out;
}

export type FieldErrors = Partial<Record<string, string>>;

export function validateInquiry(raw: Record<string, unknown>):
  | { ok: true; data: Inquiry }
  | { ok: false; errors: FieldErrors } {
  const parsed = inquirySchema.safeParse(normalizeInquiryPayload(raw));
  if (parsed.success) return { ok: true, data: parsed.data };
  const errors: FieldErrors = {};
  for (const issue of parsed.error.issues) {
    const field = String(issue.path[0] ?? "form");
    if (errors[field]) continue;
    const known = ["required", "email", "tooLong", "tooShort", "quantity", "consent", "contactMethod", "bidAmount"];
    errors[field] = known.includes(issue.message) ? issue.message : "required";
  }
  return { ok: false, errors };
}

/** Human-friendly inquiry reference, e.g. "GS-20261121-7K3Q". */
export function createReference(now = new Date()): string {
  const date = now.toISOString().slice(0, 10).replace(/-/g, "");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  const bytes = new Uint8Array(4);
  globalThis.crypto.getRandomValues(bytes);
  for (const b of bytes) suffix += alphabet[b % alphabet.length];
  return `GS-${date}-${suffix}`;
}
