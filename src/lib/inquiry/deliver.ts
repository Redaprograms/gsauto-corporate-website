/**
 * Inquiry delivery. Server-only — reads secrets from environment variables.
 *
 * Transports (configure at least one, see .env.example):
 *   1. SMTP     (SMTP_HOST, SMTP_USER, SMTP_PASSWORD, INQUIRY_TO_EMAIL, INQUIRY_FROM_EMAIL)
 *   2. Resend   (RESEND_API_KEY, INQUIRY_TO_EMAIL, INQUIRY_FROM_EMAIL)
 *   3. Webhook  (INQUIRY_WEBHOOK_URL [, INQUIRY_WEBHOOK_SECRET])
 *   4. Console  (INQUIRY_DEV_CONSOLE=true, development only)
 *
 * The result is `delivered` only when at least one transport accepted the
 * message. The UI never shows success otherwise.
 */
import type { Inquiry } from "./schema";

export type DeliveryResult =
  | { status: "delivered"; transports: string[] }
  | { status: "unconfigured" }
  | { status: "failed"; errors: string[] };

interface Envelope {
  reference: string;
  inquiry: Inquiry;
  receivedAt: string;
  ip?: string;
  userAgent?: string;
}

const env = (key: string) => process.env[key]?.trim() || undefined;

export function configuredTransports(): string[] {
  const t: string[] = [];
  const hasMail = env("INQUIRY_TO_EMAIL") && env("INQUIRY_FROM_EMAIL");
  if (hasMail && env("SMTP_HOST") && env("SMTP_USER") && env("SMTP_PASSWORD")) t.push("smtp");
  else if (hasMail && env("RESEND_API_KEY")) t.push("resend");
  if (env("INQUIRY_WEBHOOK_URL")) t.push("webhook");
  if (t.length === 0 && process.env.NODE_ENV !== "production" && env("INQUIRY_DEV_CONSOLE") === "true") t.push("console");
  return t;
}

export async function deliverInquiry(envelope: Envelope): Promise<DeliveryResult> {
  const transports = configuredTransports();
  if (transports.length === 0) return { status: "unconfigured" };

  const delivered: string[] = [];
  const errors: string[] = [];
  for (const transport of transports) {
    try {
      if (transport === "smtp") await sendSmtp(envelope);
      else if (transport === "resend") await sendResend(envelope);
      else if (transport === "webhook") await sendWebhook(envelope);
      else if (transport === "console") logToConsole(envelope);
      delivered.push(transport);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(`${transport}: ${message}`);
      console.error(`[inquiry] ${envelope.reference} delivery via ${transport} failed:`, message);
    }
  }
  return delivered.length ? { status: "delivered", transports: delivered } : { status: "failed", errors };
}

// ---------------------------------------------------------------------------

function subject({ reference, inquiry }: Envelope): string {
  const kind = inquiry.inquiryType === "bid" ? " BID" : inquiry.inquiryType === "lease" ? " LEASE" : inquiry.inquiryType === "parts" ? " PARTS" : "";
  const what = inquiry.vehicle ? ` — ${inquiry.vehicle}` : "";
  const where = inquiry.country ? ` (${inquiry.country})` : "";
  return `[GSAUTO${kind} inquiry ${reference}] ${inquiry.name}${where}${what}`;
}

function rows({ inquiry, reference, receivedAt }: Envelope): [string, string][] {
  const r: [string, string | number | undefined][] = [
    ["Reference", reference],
    ["Received", receivedAt],
    ["Type", inquiry.inquiryType],
    ["Name", inquiry.name],
    ["Company", inquiry.company],
    ["Email", inquiry.email],
    ["Phone / WhatsApp", inquiry.phone],
    ["Destination country", inquiry.country],
    ["Vehicle", inquiry.vehicle],
    ["Vehicle page", inquiry.vehicleSlug ? `/vehicles/${inquiry.vehicleSlug}` : undefined],
    ["Quantity", inquiry.quantity],
    ["Auction lot", inquiry.lotId],
    ["Bid (USD)", inquiry.bidAmount != null ? inquiry.bidAmount.toLocaleString("en-US") : undefined],
    ["Product SKU", inquiry.productSku],
    ["Site language", inquiry.locale],
    ["Submitted from", inquiry.pageUrl],
  ];
  return r.filter((x): x is [string, string | number] => x[1] !== undefined && x[1] !== "").map(([k, v]) => [k, String(v)]);
}

function textBody(e: Envelope): string {
  const lines = rows(e).map(([k, v]) => `${k}: ${v}`);
  return `${lines.join("\n")}\n\nMessage:\n${e.inquiry.message}\n`;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function htmlBody(e: Envelope): string {
  const tr = rows(e)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 16px 6px 0;color:#5f6873;white-space:nowrap;vertical-align:top">${escapeHtml(k)}</td><td style="padding:6px 0;color:#0c1016">${escapeHtml(v)}</td></tr>`,
    )
    .join("");
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5">
<p style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#bf3a20;margin:0 0 12px">New website inquiry</p>
<table style="border-collapse:collapse">${tr}</table>
<p style="margin:20px 0 6px;color:#5f6873">Message</p>
<div style="white-space:pre-wrap;border-left:3px solid #bf3a20;padding:4px 0 4px 12px">${escapeHtml(e.inquiry.message)}</div>
</div>`;
}

function recipients(): string[] {
  return (env("INQUIRY_TO_EMAIL") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

async function sendSmtp(e: Envelope): Promise<void> {
  const nodemailer = await import("nodemailer");
  const port = Number(env("SMTP_PORT") ?? 465);
  const transporter = nodemailer.createTransport({
    host: env("SMTP_HOST"),
    port,
    secure: (env("SMTP_SECURE") ?? (port === 465 ? "true" : "false")) === "true",
    auth: { user: env("SMTP_USER"), pass: env("SMTP_PASSWORD") },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  await transporter.sendMail({
    from: env("INQUIRY_FROM_EMAIL"),
    to: recipients(),
    replyTo: e.inquiry.email,
    subject: subject(e),
    text: textBody(e),
    html: htmlBody(e),
  });
}

async function sendResend(e: Envelope): Promise<void> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env("INQUIRY_FROM_EMAIL"),
      to: recipients(),
      reply_to: e.inquiry.email,
      subject: subject(e),
      text: textBody(e),
      html: htmlBody(e),
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Resend responded ${res.status}`);
}

async function sendWebhook(e: Envelope): Promise<void> {
  const secret = env("INQUIRY_WEBHOOK_SECRET");
  const res = await fetch(env("INQUIRY_WEBHOOK_URL")!, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(secret ? { Authorization: `Bearer ${secret}` } : {}) },
    body: JSON.stringify({
      type: "gsauto.inquiry",
      reference: e.reference,
      receivedAt: e.receivedAt,
      inquiry: { ...e.inquiry, website: undefined, startedAt: undefined },
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Webhook responded ${res.status}`);
}

function logToConsole(e: Envelope): void {
  console.info(`\n[inquiry][dev console transport] ${subject(e)}\n${textBody(e)}`);
}
