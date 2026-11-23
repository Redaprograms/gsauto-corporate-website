import { getTranslations } from "next-intl/server";
import { PageHero } from "@/components/ui/PageHero";
import { ButtonLink } from "@/components/ui/Button";
import type { Locale } from "@/i18n/locales";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "services" });
  return pageMetadata({ locale, path: "/services", title: t("metaTitle"), description: t("metaDescription") });
}

export default async function ServicesPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "services" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const keys = ["sourcing","financing","transfer","deregistration","warehousing","domestic-logistics","customs-declaration","tax-rebate","shipping","clearance","transshipment","overseas-warehousing"];
  const stages = ["source","prepare","export","deliver"];
  return (
    <div className="bg-porcelain-100">
      <PageHero eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} image="/images/vehicles/toyota-frontlander/1.jpg" breadcrumbs={[{ label: nav("home"), href: "/" }, { label: nav("services") }]} />
      <section className="container-site py-section">
        <div className="grid gap-px border border-porcelain-300 bg-porcelain-300 md:grid-cols-4">
          {stages.map((stage, i) => (
            <div key={stage} className="bg-ink-900 p-7 text-white"><p className="label-mono text-signal-500">{t("stageLabel", { number: i + 1 })}</p><h2 className="mt-6 text-xl">{t(`stages.${stage}.title`)}</h2><p className="mt-3 text-sm leading-6 text-steel-300">{t(`stages.${stage}.summary`)}</p></div>
          ))}
        </div>
        <div className="mt-12 grid gap-px border border-porcelain-300 bg-porcelain-300 sm:grid-cols-2 lg:grid-cols-3">
          {keys.map((key, i) => (
            <article key={key} className="bg-white p-7"><p className="label-mono text-signal-600">{String(i + 1).padStart(2, "0")}</p><h2 className="mt-6 text-xl font-semibold">{t(`items.${key}.title`)}</h2><p className="mt-3 leading-7 text-steel-500">{t(`items.${key}.body`)}</p></article>
          ))}
        </div>
      </section>
      <section className="border-t border-porcelain-300 bg-white py-section">
        <div className="container-site">
          <h2 className="text-display-md font-semibold">{t("ctaTitle")}</h2>
          <p className="mt-4 max-w-2xl text-lg text-steel-500">{t("ctaBody")}</p>
          <ButtonLink href="/contact" className="mt-8">{t("ctaButton")}</ButtonLink>
        </div>
      </section>
    </div>
  );
}
