import { getTranslations } from "next-intl/server";
import { BackButton } from "@/components/ui/BackButton";
import { PageHero } from "@/components/ui/PageHero";
import { SavedList, type SavedItem } from "@/components/vehicles/SavedList";
import type { Locale } from "@/i18n/locales";
import { pageMetadata } from "@/lib/seo";
import { formatNumber, vehicleReference } from "@/lib/utils";
import { getAllVehicles, vehicleName, vehicleTrim } from "@/lib/vehicles";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "saved" });
  return pageMetadata({ locale, path: "/saved", title: t("metaTitle"), description: t("lead"), noindex: true });
}

/**
 * The visitor's saved vehicles. The list itself lives in their browser, so
 * the page sends a short summary of every vehicle and shows the saved ones.
 */
export default async function SavedPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "saved" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const st = await getTranslations({ locale, namespace: "stock" });
  const bt = await getTranslations({ locale, namespace: "bodyTypes" });

  const items: SavedItem[] = getAllVehicles().map((v) => ({
    slug: v.slug,
    name: vehicleName(v, locale, { trim: !v.stock }),
    trim: v.stock ? vehicleTrim(v, locale) : null,
    englishName: `${v.modelYear && v.stock ? `${v.modelYear} ` : ""}${vehicleName(v, "en", { trim: !v.stock })}`,
    ref: vehicleReference(v),
    facts: (v.stock
      ? [v.modelYear ? String(v.modelYear) : null, v.stock.mileageKm != null ? st("km", { km: formatNumber(locale, v.stock.mileageKm) }) : null]
      : [bt(v.bodyType)]
    ).filter(Boolean).join(" · "),
    image: v.images[0] ? { src: v.images[0].src, alt: v.images[0].alt } : null,
    price: v.price ? { amount: v.price.amount, currency: v.price.currency, basis: v.price.basis, from: v.price.from, sample: v.price.sample } : null,
  }));

  return (
    <div className="bg-porcelain-100">
      <PageHero eyebrow={nav("vehicles")} title={t("title")} lead={t("lead")} breadcrumbs={[{ label: nav("home"), href: "/" }, { label: t("title") }]} />
      <div className="container-site pb-section pt-8">
        {/* Back to the page the visitor came from, or the catalog when they opened this page directly. */}
        <BackButton fallback="/vehicles" className="mb-8" />
        <SavedList items={items} />
      </div>
    </div>
  );
}
