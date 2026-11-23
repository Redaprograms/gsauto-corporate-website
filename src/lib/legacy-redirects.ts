/**
 * Redirect map from the legacy auto.gs.cn website to the new URL structure.
 *
 * Runs at build/start time inside next.config.ts (Node.js). Vehicle redirects
 * are generated from each record's `legacyPath` in `src/data/vehicles/index.ts`.
 * Legacy vehicles that were not migrated yet can be listed in
 * `src/data/vehicles/legacy-backlog.json` (`[{ "legacyPath": "/..." }]`) and
 * temporarily redirect to the catalog. Legacy news articles can be mapped in
 * `src/content/news/legacy-map.json` (`{ "<legacyId>": "<new-slug>" }`).
 * Both JSON files are optional.
 *
 * Two rules keep these redirects safe:
 *
 * 1. Next.js matches redirect sources case-insensitively, so `/About` also
 *    matches `/about`. Destinations therefore always carry an explicit locale
 *    prefix (`/en/...`); a destination without one would match its own source
 *    and loop forever.
 * 2. The legacy website was published in English, so legacy URLs land on the
 *    English pages. This also saves the second hop through the locale proxy.
 */
import fs from "node:fs";
import path from "node:path";
import { vehicles } from "../data/vehicles/index.ts";
import { defaultLocale } from "../i18n/locales.ts";

export interface Redirect {
  source: string;
  destination: string;
  permanent: boolean;
}

/** Locale that legacy URLs land on. */
const LEGACY_LOCALE = defaultLocale;

const BACKLOG_FILE = path.join(process.cwd(), "src", "data", "vehicles", "legacy-backlog.json");
const NEWS_LEGACY_FILE = path.join(process.cwd(), "src", "content", "news", "legacy-map.json");

function readJson<T>(file: string, fallback: T): T {
  if (!fs.existsSync(file)) return fallback;
  // A file that exists but does not parse is a content error: fail the build
  // instead of silently dropping redirects.
  return JSON.parse(fs.readFileSync(file, "utf8")) as T;
}

const to = (p: string) => `/${LEGACY_LOCALE}${p === "/" ? "" : p}`;

export function legacyRedirects(): Redirect[] {
  const redirects: Redirect[] = [];

  // --- Vehicles: /BYD-Han-EV-PG11001785 → /en/vehicles/byd-han-ev
  for (const v of vehicles) {
    if (v.legacyPath?.startsWith("/")) {
      redirects.push({ source: v.legacyPath, destination: to(`/vehicles/${v.slug}`), permanent: true });
    }
  }

  // --- Vehicles not migrated yet → catalog (temporary, so they can later
  // become permanent redirects to their own pages).
  const backlog = readJson<{ legacyPath?: string }[]>(BACKLOG_FILE, []);
  for (const item of backlog) {
    if (item.legacyPath?.startsWith("/")) {
      redirects.push({ source: item.legacyPath, destination: to("/vehicles"), permanent: false });
    }
  }

  // --- News articles with a known new slug.
  const news = readJson<Record<string, string>>(NEWS_LEGACY_FILE, {});
  for (const [legacyId, slug] of Object.entries(news)) {
    redirects.push({ source: `/NewsDetail/${legacyId}.html`, destination: to(`/news/${slug}`), permanent: true });
  }

  // --- Section pages.
  const sections: [string, string][] = [
    ["/Product/CarsForSales", "/vehicles"],
    ["/Product", "/vehicles"],
    ["/ProductType/:id", "/vehicles"],
    ["/ProductCust/:id", "/vehicles"],
    ["/BrandScreening", "/vehicles"],
    ["/VehicleClassification", "/vehicles"],
    ["/About/CompanyProfile", "/about"],
    ["/About/IndustryNews", "/news"],
    ["/About", "/about"],
    ["/News/CompanyNews", "/news"],
    ["/News", "/news"],
    ["/NewsList/:page", "/news"],
    ["/NewsDetail/:id", "/news"],
    ["/Contact", "/contact"],
    ["/Support", "/services"],
    ["/ShippingPolicy", "/services"],
    ["/PaymentMethods", "/services"],
    ["/Content/:id", "/"],
  ];
  for (const [source, destination] of sections) {
    redirects.push({ source, destination: to(destination), permanent: true });
  }

  // --- Brand tag pages: /ProductTag/BYD → /en/vehicles?brand=BYD (the catalog
  // matches brand filters case-insensitively).
  redirects.push({ source: "/ProductTag/:brand", destination: `${to("/vehicles")}?brand=:brand`, permanent: true });

  return redirects;
}
