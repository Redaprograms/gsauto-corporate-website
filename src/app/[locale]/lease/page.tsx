import { BadgeCheck, Banknote, FileText, Handshake, Ship, Timer, Warehouse, type LucideIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/ui/Button";
import { PageHero } from "@/components/ui/PageHero";
import { SectionHeader } from "@/components/ui/SectionHeader";
import type { Locale } from "@/i18n/locales";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "lease" });
  return pageMetadata({ locale, path: "/lease", title: t("metaTitle"), description: t("metaDescription") });
}

const STEPS: { key: "request" | "proposal" | "agreement" | "delivery"; icon: LucideIcon }[] = [
  { key: "request", icon: FileText },
  { key: "proposal", icon: Banknote },
  { key: "agreement", icon: Handshake },
  { key: "delivery", icon: Ship },
];

const BENEFITS: { key: "secure" | "cashflow" | "scale" | "single"; icon: LucideIcon }[] = [
  { key: "secure", icon: Timer },
  { key: "cashflow", icon: Banknote },
  { key: "scale", icon: Warehouse },
  { key: "single", icon: BadgeCheck },
];

export default async function LeasePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "lease" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  return (
    <div className="bg-porcelain-100">
      <PageHero
        eyebrow={t("eyebrow")}
        title={t("title")}
        lead={t("lead")}
        image="/images/vehicles/volkswagen-tiguan-l/1.jpg"
        breadcrumbs={[{ label: nav("home"), href: "/" }, { label: nav("lease") }]}
      >
        <div className="mt-9 flex flex-wrap gap-3">
          <ButtonLink href={{ pathname: "/contact", query: { type: "lease" } }} size="lg">{t("cta")}</ButtonLink>
          <ButtonLink href="/vehicles" variant="outline-light" size="lg">{t("browse")}</ButtonLink>
        </div>
      </PageHero>

      <section className="py-section">
        <div className="container-site">
          <SectionHeader eyebrow={t("stepsEyebrow")} title={t("stepsTitle")} lead={t("stepsLead")} />
          <ol className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ key, icon: Icon }, i) => (
              <li key={key} className="relative rounded-sm border border-porcelain-300 bg-white p-7">
                <div className="flex items-center justify-between">
                  <span className="flex size-12 items-center justify-center rounded-full bg-signal-100 text-signal-700"><Icon aria-hidden="true" strokeWidth={1.5} className="size-5" /></span>
                  <span className="font-expanded text-4xl font-semibold text-porcelain-300">0{i + 1}</span>
                </div>
                <h3 className="mt-8 text-xl font-semibold">{t(`steps.${key}.title`)}</h3>
                <p className="mt-3 text-sm leading-6 text-steel-500">{t(`steps.${key}.body`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-ink-900 py-section text-white">
        <div className="container-site grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeader tone="dark" compact eyebrow={t("benefitsEyebrow")} title={t("benefitsTitle")} />
            <p className="mt-6 leading-8 text-steel-300">{t("benefitsLead")}</p>
          </div>
          <div className="grid gap-px overflow-hidden rounded-sm border border-white/10 bg-white/10 sm:grid-cols-2 lg:col-span-7">
            {BENEFITS.map(({ key, icon: Icon }) => (
              <div key={key} className="bg-ink-900 p-7">
                <Icon aria-hidden="true" strokeWidth={1.5} className="size-6 text-signal-500" />
                <h3 className="mt-6 text-lg font-semibold">{t(`benefits.${key}.title`)}</h3>
                <p className="mt-2 text-sm leading-6 text-steel-300">{t(`benefits.${key}.body`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-section">
        <div className="container-site grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHeader compact eyebrow={t("faqEyebrow")} title={t("faqTitle")} />
          </div>
          <div className="divide-y divide-porcelain-300 border-y border-porcelain-300 lg:col-span-8">
            {(["who", "terms", "documents", "ownership", "used"] as const).map((key) => (
              <details key={key} className="group py-1">
                <summary className="flex cursor-pointer items-center justify-between gap-6 py-5 text-lg font-semibold">
                  {t(`faq.${key}.q`)}
                  <span aria-hidden="true" className="text-2xl font-light text-signal-600 transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="pb-6 leading-7 text-steel-500">{t(`faq.${key}.a`)}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-signal-600 py-16 text-white">
        <div className="container-site flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div>
            <h2 className="font-semi-expanded text-display-md font-semibold">{t("ctaTitle")}</h2>
            <p className="mt-3 max-w-2xl text-signal-100">{t("ctaBody")}</p>
          </div>
          <ButtonLink href={{ pathname: "/contact", query: { type: "lease" } }} variant="light" size="lg" className="shrink-0">{t("cta")}</ButtonLink>
        </div>
      </section>
    </div>
  );
}
