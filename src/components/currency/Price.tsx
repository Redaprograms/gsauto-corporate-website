"use client";

import { useLocale, useTranslations } from "next-intl";
import { BASE_CURRENCY, convertFromUsd, formatMoney } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { useCurrency, useRates } from "./currency-store";

interface Props {
  /** Price in whole US dollars; omit for "Price on request". */
  amount?: number | null;
  basis?: string;
  from?: boolean;
  sample?: boolean;
  size?: "sm" | "md" | "lg";
  tone?: "light" | "dark";
  /** Show the conversion note under the price. */
  note?: boolean;
  className?: string;
}

/** Price in the visitor's chosen currency (approximate when not USD). */
export function Price({ amount, basis, from, sample, size = "md", tone = "light", note, className }: Props) {
  const t = useTranslations("price");
  const locale = useLocale();
  const currency = useCurrency();
  const rates = useRates();
  const muted = tone === "dark" ? "text-steel-300" : "text-steel-500";
  const sizes = { sm: "text-lg", md: "text-2xl", lg: "text-[2.25rem] leading-none" };

  if (amount == null) {
    return <p className={cn("font-medium", size === "lg" ? "text-xl" : "text-base", className)}>{t("onRequest")}</p>;
  }

  const converted = convertFromUsd(amount, currency, rates);
  const shown = converted ?? amount;
  const code = converted == null ? BASE_CURRENCY : currency;
  const approximate = code !== BASE_CURRENCY;

  return (
    <div className={className}>
      <p className="flex flex-wrap items-baseline gap-x-2">
        {from && <span className={cn("text-sm", muted)}>{t("from")}</span>}
        <span className={cn("font-semibold tracking-tight tabular-nums", sizes[size])} dir="ltr">
          {approximate && "≈ "}
          {formatMoney(locale, shown, code)}
        </span>
        {basis && <span className={cn("label-mono", muted)}>{basis}</span>}
        {sample && <span className="label-mono bg-signal-100 px-1.5 py-0.5 text-signal-700">{t("sample")}</span>}
      </p>
      {note && (
        <p className={cn("mt-2 text-xs leading-5", muted)}>
          {approximate ? t("approximateNote", { usd: formatMoney(locale, amount, BASE_CURRENCY) }) : t("usdNote")}
          {approximate && (
            <>
              {" "}
              <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                {t("ratesBy")}
              </a>
            </>
          )}
        </p>
      )}
    </div>
  );
}
