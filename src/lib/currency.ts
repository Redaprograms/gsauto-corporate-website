/**
 * Currencies offered by the currency switcher. Prices are stored in USD;
 * other currencies are approximate conversions at the latest daily rate.
 * Pure module (no Next.js imports) so it can be unit-tested.
 */
export const CURRENCIES = ["USD", "EUR", "CNY", "AED", "SAR", "RUB", "KZT", "GBP"] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];
export const BASE_CURRENCY: CurrencyCode = "USD";

export function isCurrency(value: unknown): value is CurrencyCode {
  return typeof value === "string" && (CURRENCIES as readonly string[]).includes(value);
}

export interface Rates {
  /** Units of each currency per 1 USD. */
  rates: Partial<Record<CurrencyCode, number>>;
  /** When the provider last updated the rates (ISO). */
  updatedAt: string;
}

/** Intl locale for money and numbers. Arabic keeps Western digits. */
export function numberLocale(locale: string): string {
  return locale === "ar" ? "ar-u-nu-latn" : locale;
}

export function formatMoney(locale: string, amount: number, currency: CurrencyCode): string {
  return new Intl.NumberFormat(numberLocale(locale), {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Convert a USD amount. Returns null when no rate is known, so callers fall
 * back to USD rather than showing a wrong figure. Converted amounts are
 * rounded to 3 significant figures: they are indications, not quotes.
 */
export function convertFromUsd(amountUsd: number, currency: CurrencyCode, rates: Rates | null): number | null {
  if (currency === BASE_CURRENCY) return amountUsd;
  const rate = rates?.rates[currency];
  if (!rate || !Number.isFinite(rate) || rate <= 0) return null;
  const value = amountUsd * rate;
  const magnitude = 10 ** Math.max(0, Math.floor(Math.log10(value)) - 2);
  return Math.round(value / magnitude) * magnitude;
}

/** Parse the open.er-api.com payload into our Rates shape (only our currencies). */
export function parseProviderRates(payload: unknown): Rates | null {
  if (!payload || typeof payload !== "object") return null;
  const p = payload as { result?: string; base_code?: string; rates?: Record<string, number>; time_last_update_unix?: number };
  if (p.result !== "success" || p.base_code !== "USD" || !p.rates) return null;
  const rates: Rates["rates"] = {};
  for (const code of CURRENCIES) {
    const value = p.rates[code];
    if (typeof value === "number" && value > 0) rates[code] = value;
  }
  const updatedAt = p.time_last_update_unix ? new Date(p.time_last_update_unix * 1000).toISOString() : new Date().toISOString();
  return { rates, updatedAt };
}
