import { Eye, Gavel, Handshake, Ship, type LucideIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { LotCard } from "@/components/commerce/LotCard";
import { ButtonLink } from "@/components/ui/Button";
import { PageHero } from "@/components/ui/PageHero";
import { SectionHeader } from "@/components/ui/SectionHeader";
import type { Locale } from "@/i18n/locales";
import { getOpenLots } from "@/lib/commerce";
import { pageMetadata } from "@/lib/seo";

// Lots open and close over time; rebuild the page at most every hour.
export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "bid" });
  return pageMetadata({ locale, path: "/bid", title: t("metaTitle"), description: t("metaDescription") });
}

const STEPS: { key: "browse" | "bid" | "confirm" | "ship"; icon: LucideIcon }[] = [
  { key: "browse", icon: Eye },
  { key: "bid", icon: Gavel },
  { key: "confirm", icon: Handshake },
  { key: "ship", icon: Ship },
];

export default async function BidPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "bid" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const lots = getOpenLots();
  return (
    <div className="bg-porcelain-100">
      <PageHero
        eyebrow={t("eyebrow")}
        title={t("title")}
        lead={t("lead")}
        image="/images/vehicles/toyota-frontlander/2.jpg"
        breadcrumbs={[{ label: nav("home"), href: "/" }, { label: nav("bid") }]}
      >
        <p className="mt-8 inline-flex items-center gap-3 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm backdrop-blur">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex size-2.5 rounded-full bg-emerald-400" />
          </span>
          {t("openCount", { count: lots.length })}
        </p>
      </PageHero>

      <section className="py-section">
        <div className="container-site">
          <SectionHeader eyebrow={t("lotsEyebrow")} title={t("lotsTitle")} lead={t("lotsLead")} />
          {lots.length > 0 ? (
            <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {lots.map((lot) => <LotCard key={lot.id} lot={lot} />)}
            </div>
          ) : (
            <div className="mt-12 flex flex-col items-start gap-6 rounded-sm border border-dashed border-porcelain-300 bg-white p-10 md:flex-row md:items-center md:justify-between">
              <div>
                <h3 className="text-2xl font-semibold">{t("emptyTitle")}</h3>
                <p className="mt-2 max-w-xl text-steel-500">{t("emptyBody")}</p>
              </div>
              <ButtonLink href={{ pathname: "/contact", query: { type: "bid" } }} className="shrink-0">{t("notify")}</ButtonLink>
            </div>
          )}
        </div>
      </section>

      <section className="border-t border-porcelain-300 bg-white py-section">
        <div className="container-site">
          <SectionHeader eyebrow={t("howEyebrow")} title={t("howTitle")} />
          <ol className="mt-12 grid gap-px overflow-hidden rounded-sm border border-porcelain-300 bg-porcelain-300 md:grid-cols-4">
            {STEPS.map(({ key, icon: Icon }, i) => (
              <li key={key} className="bg-white p-7">
                <div className="flex items-center gap-3 text-signal-600">
                  <Icon aria-hidden="true" strokeWidth={1.5} className="size-5" />
                  <span className="label-mono">{t("stepLabel", { number: i + 1 })}</span>
                </div>
                <h3 className="mt-6 text-lg font-semibold">{t(`steps.${key}.title`)}</h3>
                <p className="mt-2 text-sm leading-6 text-steel-500">{t(`steps.${key}.body`)}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 max-w-3xl text-sm leading-6 text-steel-500">{t("rules")}</p>
        </div>
      </section>
    </div>
  );
}
