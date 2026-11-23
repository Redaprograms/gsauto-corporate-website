import { defaultLocale, localeMeta, locales, type Locale } from "../i18n/locales";

/** Canonical origin, without trailing slash. */
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://auto.gs.cn").replace(/\/+$/, "");

/**
 * Only the approved production deployment may be indexed. Every other
 * environment (local, preview, staging) is `noindex`.
 */
export const isIndexable = process.env.SITE_INDEXABLE === "true";

/**
 * Show clearly labelled sample prices, auction lots and parts (from
 * `src/data/samples/`) so the design can be reviewed before real data
 * arrives. Opt-in with SHOW_SAMPLE_DATA=true, and never on the indexable
 * production site.
 */
export const showSampleData = process.env.SHOW_SAMPLE_DATA === "true" && !isIndexable;

/** Path for an explicitly prefixed locale. */
export function localizedPath(locale: Locale, path: string): string {
  const clean = path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
  return `/${locale}${clean}` || "/";
}

export function absoluteUrl(path: string): string {
  return `${siteUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

/** hreflang alternates for a route, plus x-default (English). */
export function languageAlternates(path: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const l of locales) out[localeMeta[l].hreflang] = absoluteUrl(localizedPath(l, path));
  out["x-default"] = absoluteUrl(localizedPath(defaultLocale, path));
  return out;
}
