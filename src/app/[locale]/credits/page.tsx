import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/locales";
import { pageMetadata } from "@/lib/seo";
import { getAllVehicles, vehicleName } from "@/lib/vehicles";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "credits" });
  return pageMetadata({ locale, path: "/credits", title: t("metaTitle"), description: t("metaDescription"), noindex: true });
}

export default async function CreditsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "credits" });
  const images = getAllVehicles().flatMap((vehicle) => vehicle.images.map((image) => ({ vehicle, image })));
  return (
    <div className="container-site py-section">
      <h1 className="text-display-lg font-semibold">{t("title")}</h1>
      <p className="mt-5 max-w-3xl text-lg text-steel-500">{t("lead")}</p>
      <div className="mt-10 divide-y divide-porcelain-300 border-y border-porcelain-300">
        {images.map(({ vehicle, image }, i) => (
          <div key={`${vehicle.slug}-${i}`} className="grid gap-3 py-5 md:grid-cols-3"><p className="font-medium">{vehicleName(vehicle, locale, { trim: false })}</p><p className="text-sm text-steel-500">{image.kind === "representative" ? t("kind.representative") : t("kind.official")}</p><p className="text-sm text-steel-500">{image.credit ? `${image.credit.author}, ${image.credit.license}` : image.kind === "official" || image.src.startsWith("/images/stock/") ? t("officialCredit") : t("creditPending")}</p></div>
        ))}
      </div>
    </div>
  );
}
