import { getTranslations } from "next-intl/server";
import { PageHero } from "@/components/ui/PageHero";
import { ButtonLink } from "@/components/ui/Button";
import type { Locale } from "@/i18n/locales";
import { company } from "@/content/company";
import { pageMetadata } from "@/lib/seo";
import { formatNumber } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  return pageMetadata({ locale, path: "/about", title: t("metaTitle"), description: t("metaDescription") });
}

export default async function AboutPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  return (
    <div className="bg-porcelain-100">
      <PageHero eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} image="/images/vehicles/byd-han-ev/3.jpg" breadcrumbs={[{ label: nav("home"), href: "/" }, { label: nav("about") }]} />
      <section className="container-site grid gap-12 py-section lg:grid-cols-[1fr_1fr]">
        <div>
          <h2 className="text-display-md font-semibold">{t("profileTitle")}</h2>
          <p className="mt-6 leading-8 text-steel-500">{t("profile1")}</p>
          <p className="mt-5 leading-8 text-steel-500">{t("profile2")}</p>
        </div>
        <div className="border border-porcelain-300 bg-white p-8">
          <p className="label-mono text-steel-500">{t("figuresTitle")}</p>
          <div className="mt-6 grid grid-cols-2 gap-px bg-porcelain-300">
            {[
              [formatNumber(locale, company.figures.monthlyExportVolume), t("figures.monthly")],
              [formatNumber(locale, company.figures.parkingAreaSqm), t("figures.yard")],
              [company.figures.plateServiceStations, t("figures.stations")],
              [company.figures.branchCount, t("figures.branches")],
            ].map(([value, label]) => (
              <div key={String(label)} className="bg-white p-5"><p className="text-3xl font-semibold">{value}</p><p className="mt-2 text-sm text-steel-500">{label}</p></div>
            ))}
          </div>
          <p className="mt-4 text-xs text-steel-500">{t("figuresNote")}</p>
        </div>
      </section>
      <section className="bg-ink-900 py-section text-white">
        <div className="container-site grid gap-10 md:grid-cols-3">
          {[
            [t("philosophyTitle"), t("philosophy")],
            [t("visionTitle"), t("vision")],
            [t("missionTitle"), t("mission.1")],
          ].map(([title, body]) => <div key={title}><p className="label-mono text-signal-500">{title}</p><p className="mt-5 text-xl leading-8">{body}</p></div>)}
        </div>
      </section>
      <section className="container-site py-section">
        <h2 className="text-display-md font-semibold">{t("branchesTitle")}</h2>
        <p className="mt-4 text-steel-500">{t("branchesLead")}</p>
        <div className="mt-8 grid gap-px border border-porcelain-300 bg-porcelain-300 sm:grid-cols-2 lg:grid-cols-5">
          {company.branches.map((branch) => <div key={branch} className="bg-white p-6"><p className="font-semibold">{branch}</p></div>)}
        </div>
        <ButtonLink href="/contact" className="mt-8">{t("ctaButton")}</ButtonLink>
      </section>
    </div>
  );
}
