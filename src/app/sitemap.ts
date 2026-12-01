import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { localizedPath, siteUrl } from "@/lib/site";
import { getStores } from "@/lib/stores";
import { getAllVehicles } from "@/lib/vehicles";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["/", "/vehicles", "/stores", "/lease", "/bid", "/mall", "/services", "/global", "/about", "/news", "/contact"];
  const entries: MetadataRoute.Sitemap = [];
  for (const locale of routing.locales) {
    for (const route of routes) {
      entries.push({ url: `${siteUrl}${localizedPath(locale, route)}`, changeFrequency: route === "/" ? "weekly" : "monthly", priority: route === "/" ? 1 : 0.7 });
    }
    for (const store of getStores().filter((s) => !s.exampleBrands)) {
      entries.push({ url: `${siteUrl}${localizedPath(locale, `/stores/${store.slug}`)}`, changeFrequency: "weekly", priority: 0.6 });
    }
    for (const vehicle of getAllVehicles()) {
      entries.push({ url: `${siteUrl}${localizedPath(locale, `/vehicles/${vehicle.slug}`)}`, changeFrequency: "weekly", priority: 0.8 });
    }
  }
  return entries;
}
