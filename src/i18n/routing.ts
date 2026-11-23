import { defineRouting } from "next-intl/routing";
import { defaultLocale, locales } from "./locales";

export const routing = defineRouting({
  locales,
  defaultLocale,
  // Explicit prefixes avoid redirect ambiguities and keep all locale URLs
  // canonical and bookmark-stable: /en/vehicles, /zh/vehicles, etc.
  localePrefix: "always",
  // Do not auto-redirect based on Accept-Language: search engines and shared
  // links must always land on the URL's language. Visitors switch explicitly.
  localeDetection: false,
});
