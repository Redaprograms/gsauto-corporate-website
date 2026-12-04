/**
 * POST /api/inquiry
 *
 * Accepts JSON (from the enhanced client form) or
 * application/x-www-form-urlencoded / multipart (no-JavaScript fallback).
 * Validates, rate-limits, rejects obvious bots, keeps the inquiry on the
 * server (shown on the admin page) and delivers it via the configured
 * transport(s). It counts as received when it was kept or delivered. Responses:
 *   200 { ok: true, reference }
 *   400 { ok: false, error: "invalid", fields }
 *   429 { ok: false, error: "rateLimited" }
 *   503 { ok: false, error: "unavailable" }   ← no transport configured
 *   502 { ok: false, error: "generic" }       ← all transports failed
 */
import { NextResponse, type NextRequest } from "next/server";
import { deliverInquiry } from "@/lib/inquiry/deliver";
import { rateLimit } from "@/lib/inquiry/rate-limit";
import { MIN_FILL_MS, createReference, validateInquiry } from "@/lib/inquiry/schema";
import { markEmailed, saveInquiry } from "@/lib/inquiry/store";
import { defaultLocale, isLocale, type Locale } from "@/i18n/locales";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ErrorCode = "invalid" | "rateLimited" | "unavailable" | "generic";

export async function POST(request: NextRequest) {
  const contentType = request.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const ctx: ResponseContext = { isJson, request, locale: defaultLocale };

  let raw: Record<string, unknown> = {};
  try {
    raw = isJson ? await request.json() : Object.fromEntries((await request.formData()).entries());
  } catch {
    return respond(ctx, { ok: false, error: "invalid" }, 400);
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return respond(ctx, { ok: false, error: "invalid" }, 400);
  }
  if (typeof raw.locale === "string" && isLocale(raw.locale)) ctx.locale = raw.locale;

  const ip = clientIp(request);
  const limit = rateLimit(`inquiry:${ip}`);
  if (!limit.allowed) {
    return respond(ctx, { ok: false, error: "rateLimited" }, 429, {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  }

  // Bot checks: honeypot filled, or submitted faster than a human could type.
  const startedAt = Number(raw.startedAt);
  const tooFast = Number.isFinite(startedAt) && startedAt > 0 && Date.now() - startedAt < MIN_FILL_MS;
  if ((typeof raw.website === "string" && raw.website.length > 0) || tooFast) {
    return respond(ctx, { ok: false, error: "generic" }, 400);
  }

  const result = validateInquiry(raw);
  if (!result.ok) {
    return respond(ctx, { ok: false, error: "invalid", fields: result.errors }, 400);
  }

  const reference = createReference();
  const receivedAt = new Date().toISOString();
  const saved = await saveInquiry(reference, receivedAt, result.data);
  const delivery = await deliverInquiry({
    reference,
    inquiry: result.data,
    receivedAt,
    ip,
    userAgent: request.headers.get("user-agent") ?? undefined,
  });
  if (saved) {
    await markEmailed(reference, delivery.status === "delivered");
    return respond(ctx, { ok: true, reference }, 200);
  }

  if (delivery.status === "unconfigured") {
    console.warn("[inquiry] No delivery transport configured — see .env.example");
    return respond(ctx, { ok: false, error: "unavailable" }, 503);
  }
  if (delivery.status === "failed") {
    return respond(ctx, { ok: false, error: "generic" }, 502);
  }
  return respond(ctx, { ok: true, reference }, 200);
}

export function GET() {
  return NextResponse.json({ ok: false, error: "Method not allowed" }, { status: 405, headers: { Allow: "POST" } });
}

// ---------------------------------------------------------------------------

type Body = { ok: true; reference: string } | { ok: false; error: ErrorCode; fields?: Record<string, string | undefined> };

interface ResponseContext {
  isJson: boolean;
  request: NextRequest;
  /** Locale of the submitting page, for the no-JS fallback redirect. */
  locale: Locale;
}

function respond({ isJson, request, locale }: ResponseContext, body: Body, status: number, headers: Record<string, string> = {}) {
  if (isJson) return NextResponse.json(body, { status, headers });

  // No-JS fallback: redirect back to the page the form was posted from
  // (same-origin path only) with the outcome in the query string.
  const back = safeReturnPath(request, locale);
  const url = new URL(back, request.nextUrl.origin);
  if (body.ok) {
    url.searchParams.set("inquiry", "sent");
    url.searchParams.set("ref", body.reference);
  } else {
    url.searchParams.set("inquiry", body.error);
  }
  url.hash = "inquiry";
  return NextResponse.redirect(url, 303);
}

function safeReturnPath(request: NextRequest, locale: Locale): string {
  const referer = request.headers.get("referer");
  try {
    if (referer) {
      const ref = new URL(referer);
      if (ref.origin === request.nextUrl.origin) return ref.pathname + ref.search.replace(/([?&])inquiry=[^&]*/g, "$1");
    }
  } catch {
    /* ignore malformed referer */
  }
  return `/${locale}/contact`;
}

function clientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}
