/**
 * GET /api/rates — daily USD exchange rates for the currency switcher.
 *
 * Cached and refreshed at most every 12 hours (no API key needed). Source:
 * ExchangeRate-API open access (https://www.exchangerate-api.com), which asks
 * for attribution; the site shows it next to converted prices. If the
 * provider is unreachable the response is `{ rates: null }` and prices stay
 * in USD instead of showing a stale or guessed conversion.
 */
import { parseProviderRates } from "@/lib/currency";

export const dynamic = "force-static";
export const revalidate = 43200;

export async function GET() {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", { signal: AbortSignal.timeout(8000) });
    const rates = res.ok ? parseProviderRates(await res.json()) : null;
    return Response.json({ rates });
  } catch {
    return Response.json({ rates: null });
  }
}
