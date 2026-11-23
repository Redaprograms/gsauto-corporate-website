"use client";

import { FormEvent, useEffect, useId, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { INQUIRY_TYPES, MIN_FILL_MS, validateInquiry, type FieldErrors, type InquiryType } from "@/lib/inquiry/schema";

type FailureCode = "unavailable" | "rateLimited" | "invalid" | "generic";
const FAILURE_CODES: readonly string[] = ["unavailable", "rateLimited", "invalid", "generic"];
const ERROR_CODES: readonly string[] = ["required", "email", "tooLong", "tooShort", "quantity", "consent", "contactMethod", "bidAmount"];

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; reference: string } | { kind: "error"; code: FailureCode };

/**
 * Outcome of a no-JavaScript submission. The API route redirects back to the
 * page with `?inquiry=<code>&ref=<reference>`, and the page passes it here.
 */
export interface InquiryOutcome {
  inquiry?: string;
  ref?: string;
}

function initialStatus(outcome?: InquiryOutcome): Status {
  if (outcome?.inquiry === "sent" && outcome.ref) return { kind: "sent", reference: outcome.ref };
  if (outcome?.inquiry && FAILURE_CODES.includes(outcome.inquiry)) return { kind: "error", code: outcome.inquiry as FailureCode };
  return { kind: "idle" };
}

/** Context the form was opened from (contact page query string). */
export interface InquiryPreset {
  inquiryType?: InquiryType;
  /** Vehicle or product name. */
  subject?: string;
  lotId?: string;
  productSku?: string;
}

export function InquiryForm({ preset = {}, outcome }: { preset?: InquiryPreset; outcome?: InquiryOutcome }) {
  const preselected = preset.subject ?? "";
  const isBid = preset.inquiryType === "bid" && Boolean(preset.lotId);
  const t = useTranslations("form");
  const locale = useLocale();
  const startedAt = useRef(0);
  const [status, setStatus] = useState<Status>(() => initialStatus(outcome));
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set("startedAt", String(startedAt.current));
    form.set("pageUrl", window.location.href);
    const payload = Object.fromEntries(form);

    // Same rules as the server, for instant feedback.
    const local = validateInquiry(payload);
    if (!local.ok) {
      setErrors(local.errors);
      setStatus({ kind: "error", code: "invalid" });
      return;
    }
    // Wait out the bot check rather than have the server reject a fast human.
    const elapsed = Date.now() - startedAt.current;
    if (elapsed < MIN_FILL_MS) await new Promise((r) => setTimeout(r, MIN_FILL_MS - elapsed));

    setErrors({});
    setStatus({ kind: "sending" });
    try {
      const response = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body: { ok?: boolean; reference?: string; error?: string; fields?: FieldErrors } = await response
        .json()
        .catch(() => ({}));
      if (response.ok && body.ok && body.reference) {
        setStatus({ kind: "sent", reference: body.reference });
        return;
      }
      if (body.fields) setErrors(body.fields);
      const code = body.error && FAILURE_CODES.includes(body.error) ? (body.error as FailureCode) : "generic";
      setStatus({ kind: "error", code });
    } catch {
      setStatus({ kind: "error", code: "generic" });
    }
  }

  if (status.kind === "sent") {
    return (
      <div id="inquiry" className="border border-success-600/30 bg-white p-8" role="status">
        <p className="label-mono text-success-600">{t("success.label")}</p>
        <h2 className="mt-3 text-2xl font-semibold">{t("success.title")}</h2>
        <p className="mt-3 text-steel-500">{t("success.body", { reference: status.reference })}</p>
        <Button type="button" variant="outline" className="mt-6" onClick={() => setStatus({ kind: "idle" })}>
          {t("success.another")}
        </Button>
      </div>
    );
  }

  const errorFor = (field: string) => {
    const code = errors[field];
    return code && ERROR_CODES.includes(code) ? t(`errors.${code as "required"}`) : undefined;
  };

  return (
    <form id="inquiry" action="/api/inquiry" method="post" onSubmit={submit} className="grid gap-5 bg-white p-6 sm:p-8">
      {status.kind === "error" && (
        <p role="alert" className="border border-danger-600/30 bg-danger-600/5 p-4 text-sm text-danger-600">
          {t(`failure.${status.code}`)}
        </p>
      )}
      <input name="website" tabIndex={-1} autoComplete="off" aria-label={t("honeypot")} className="hidden" />
      <input name="locale" type="hidden" value={locale} />
      <label className="grid gap-2 text-sm font-medium">
        {t("inquiryType")}
        <select name="inquiryType" defaultValue={preset.inquiryType ?? "vehicle"} className="h-12 border border-porcelain-300 bg-white px-4">
          {INQUIRY_TYPES.map((type) => (
            <option key={type} value={type}>
              {t(`types.${type}`)}
            </option>
          ))}
        </select>
      </label>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="name" label={`${t("name")} *`} required minLength={2} maxLength={100} autoComplete="name" error={errorFor("name")} />
        <Field name="company" label={t("company")} maxLength={120} autoComplete="organization" error={errorFor("company")} />
        <Field name="email" label={t("email")} type="email" maxLength={200} autoComplete="email" error={errorFor("email")} />
        <Field name="phone" label={t("phone")} type="tel" maxLength={40} autoComplete="tel" error={errorFor("phone")} />
        <Field name="country" label={t("country")} maxLength={80} autoComplete="country-name" error={errorFor("country")} />
        <Field name="vehicle" label={t("vehicle")} defaultValue={preselected} placeholder={t("vehiclePlaceholder")} maxLength={160} error={errorFor("vehicle")} />
      </div>
      {preset.lotId && <input name="lotId" type="hidden" value={preset.lotId} />}
      {preset.productSku && <input name="productSku" type="hidden" value={preset.productSku} />}
      {isBid ? (
        <Field name="bidAmount" label={`${t("bidAmount")} *`} type="number" required min={1} error={errorFor("bidAmount")} />
      ) : (
        <Field name="quantity" label={t("quantity")} type="number" min={1} max={10000} error={errorFor("quantity")} />
      )}
      <Field
        name="message"
        label={`${t("message")} *`}
        multiline
        required
        minLength={10}
        maxLength={4000}
        defaultValue={
          isBid
            ? t("bidMessage", { lot: preset.lotId ?? "", vehicle: preselected })
            : preselected
              ? t("interestedIn", { vehicle: preselected })
              : ""
        }
        placeholder={t("messagePlaceholder")}
        error={errorFor("message")}
      />
      <div className="grid gap-2">
        <label className="flex items-start gap-3 text-sm text-steel-500">
          <input name="consent" type="checkbox" value="true" required aria-invalid={Boolean(errors.consent)} className="mt-1" />
          <span>{t("consent")}</span>
        </label>
        {errorFor("consent") && <p className="text-sm text-danger-600">{errorFor("consent")}</p>}
      </div>
      <Button type="submit" disabled={status.kind === "sending"}>
        {status.kind === "sending" ? t("submitting") : t("submit")}
      </Button>
    </form>
  );
}

interface FieldProps {
  name: string;
  label: string;
  type?: string;
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  autoComplete?: string;
  multiline?: boolean;
  error?: string;
}

function Field({ name, label, type = "text", multiline, error, ...rest }: FieldProps) {
  const errorId = useId();
  const shared = {
    name,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? errorId : undefined,
    ...rest,
  };
  const border = error ? "border-danger-600" : "border-porcelain-300";
  return (
    <label className="grid gap-2 text-sm font-medium">
      {label}
      {multiline ? (
        <textarea rows={5} className={`border ${border} p-4`} {...shared} />
      ) : (
        <input type={type} className={`h-12 border ${border} px-4`} {...shared} />
      )}
      {error && (
        <span id={errorId} className="text-sm font-normal text-danger-600">
          {error}
        </span>
      )}
    </label>
  );
}
