import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import { pageMetadata } from "@/lib/seo";
import { getBodyTypeCounts, getFeaturedVehicles } from "@/lib/vehicles";
import { company } from "@/content/company";
import { formatNumber } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return pageMetadata({ locale, path: "/", title: t("defaultTitle"), description: t("defaultDescription") });
}

export default async function HomePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  const common = await getTranslations({ locale, namespace: "common" });
  const bt = await getTranslations({ locale, namespace: "bodyTypes" });
  const vehicles = getFeaturedVehicles(4);
  const counts = getBodyTypeCounts();

  return (
    <>
      <section className="relative isolate overflow-hidden bg-ink-900 text-white">
        <Image src="/images/vehicles/byd-han-ev/1.jpg" alt="" fill priority sizes="100vw" className="-z-20 object-cover opacity-35" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink-950 via-ink-900/90 to-ink-900/20" />
        <div className="container-site flex min-h-[620px] items-center py-20 lg:min-h-[720px]">
          <div className="max-w-3xl">
            <p className="label-mono text-steel-300">{t("hero.eyebrow")}</p>
            <h1 className="font-expanded mt-6 max-w-[12ch] text-display-2xl font-semibold">{t("hero.title")}</h1>
            <p className="mt-7 max-w-2xl text-lg leading-8 text-steel-200">{t("hero.lead")}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href="/vehicles" size="lg">{t("hero.primaryCta")}</ButtonLink>
              <ButtonLink href="/contact" variant="outline-light" size="lg">{t("hero.secondaryCta")}</ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-porcelain-300 bg-white">
        <div className="container-site grid divide-y divide-porcelain-300 py-8 md:grid-cols-4 md:divide-x md:divide-y-0">
          <Fact value={`${formatNumber(locale, company.figures.monthlyExportVolume)}+`} label={t("facts.monthly")} />
          <Fact value={formatNumber(locale, company.figures.parkingAreaSqm)} label={t("facts.yard")} />
          <Fact value={formatNumber(locale, company.figures.branchCount)} label={t("facts.branches")} />
          <Fact value="1" label={t("facts.chain")} />
        </div>
      </section>

      <section className="bg-porcelain-100 py-section">
        <div className="container-site">
          <SectionHeader eyebrow={t("categories.eyebrow")} title={t("categories.title")} lead={t("categories.lead")} />
          <div className="mt-10 grid grid-cols-2 gap-px border border-porcelain-300 bg-porcelain-300 md:grid-cols-4">
            {(["sedan", "suv", "mpv", "pickup", "hatchback", "van", "sports"] as const).map((type) => (
              <Link key={type} href={`/vehicles?type=${type}`} className="group bg-white p-6 transition-colors hover:bg-ink-900 hover:text-white">
                <p className="label-mono text-steel-500 group-hover:text-steel-300">{String(counts[type]).padStart(2, "0")}</p>
                <h3 className="mt-8 text-lg font-semibold">{bt(type)}</h3>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-section">
        <div className="container-site">
          <div className="flex items-end justify-between gap-6">
            <SectionHeader eyebrow={t("featured.eyebrow")} title={t("featured.title")} lead={t("featured.lead")} />
            <ButtonLink href="/vehicles" variant="text" className="hidden shrink-0 md:inline-flex">{t("featured.cta")}</ButtonLink>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {vehicles.map((vehicle) => <VehicleCard key={vehicle.slug} vehicle={vehicle} />)}
          </div>
        </div>
      </section>

      <section className="bg-ink-900 py-section text-white">
        <div className="container-site grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div>
            <p className="label-mono text-signal-500">{t("intro.eyebrow")}</p>
            <h2 className="mt-5 max-w-[16ch] text-display-lg font-semibold">{t("intro.title")}</h2>
          </div>
          <div>
            <p className="leading-8 text-steel-200">{t("intro.body1")}</p>
            <p className="mt-5 leading-8 text-steel-200">{t("intro.body2")}</p>
            <ButtonLink href="/about" variant="outline-light" className="mt-8">{t("intro.cta")}</ButtonLink>
          </div>
        </div>
      </section>

      <section className="bg-porcelain-100 py-section">
        <div className="container-site">
          <SectionHeader eyebrow={t("chain.eyebrow")} title={t("chain.title")} lead={t("chain.lead")} />
          <div className="mt-10 grid gap-px border border-porcelain-300 bg-porcelain-300 md:grid-cols-4">
            {["Source", "Prepare", "Export", "Deliver"].map((name, i) => (
              <div key={name} className="bg-white p-7">
                <p className="label-mono text-signal-600">0{i + 1}</p>
                <h3 className="mt-8 text-xl font-semibold">{name}</h3>
              </div>
            ))}
          </div>
          <ButtonLink href="/services" variant="text" className="mt-8">{t("chain.cta")}</ButtonLink>
        </div>
      </section>

      <section className="border-y border-porcelain-300 bg-signal-600 py-section text-white">
        <div className="container-site flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <p className="label-mono text-signal-100">{t("cta.eyebrow")}</p>
            <h2 className="mt-5 text-display-md font-semibold">{t("cta.title")}</h2>
          </div>
          <ButtonLink href="/contact" variant="light" size="lg" className="shrink-0">{common("inquire")}</ButtonLink>
        </div>
      </section>
    </>
  );
}

function Fact({ value, label }: { value: string; label: string }) {
  return (
    <div className="px-5 py-5 md:px-7 md:first:ps-0">
      <p className="text-3xl font-semibold">{value}</p>
      <p className="mt-2 max-w-[18rem] text-sm leading-6 text-steel-500">{label}</p>
    </div>
  );
}
