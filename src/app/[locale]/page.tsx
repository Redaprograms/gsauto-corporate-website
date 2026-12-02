import { Banknote, CarFront, Gavel, MapPin, ShoppingBag, type LucideIcon } from "lucide-react";
import { MapLink } from "@/components/ui/MapLink";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { LotCard } from "@/components/commerce/LotCard";
import { HeroSearch } from "@/components/home/HeroSearch";
import { Arrow } from "@/components/ui/Arrow";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { VisionStatement } from "@/components/company/BaseNetwork";
import { company } from "@/content/company";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import { getOpenLots } from "@/lib/commerce";
import { pageMetadata } from "@/lib/seo";
import { formatNumber } from "@/lib/utils";
import { getAllVehicles, getBodyTypeCounts, getBrands, getFeaturedVehicles, vehicleName } from "@/lib/vehicles";
import { whatsappLink } from "@/lib/whatsapp";
import { BODY_TYPES, type Powertrain } from "@/types/vehicle";

const NEW_ENERGY: Powertrain[] = ["bev", "phev", "erev", "hev"];

// Open auction lots change over time; refresh the page hourly.
export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return pageMetadata({ locale, path: "/", title: t("defaultTitle"), description: t("defaultDescription"), absoluteTitle: true });
}

const WAYS: { key: "cars" | "lease" | "bid" | "mall"; href: string; icon: LucideIcon; image: string }[] = [
  { key: "cars", href: "/vehicles", icon: CarFront, image: "/images/site/yard-top-down.webp" },
  { key: "lease", href: "/lease", icon: Banknote, image: "/images/vehicles/volkswagen-tiguan-l/1.jpg" },
  { key: "bid", href: "/bid", icon: Gavel, image: "/images/vehicles/toyota-frontlander/2.jpg" },
  { key: "mall", href: "/mall", icon: ShoppingBag, image: "/images/vehicles/byd-seagull/3.jpg" },
];

const REGIONS = [
  { key: "middleEast", countries: ["AE", "SA", "JO", "EG"] },
  { key: "africa", countries: ["KE", "ET", "GH", "DJ"] },
  { key: "centralAsia", countries: ["KZ", "UZ", "TJ", "AM"] },
  { key: "europe", countries: ["BY", "MK"] },
  { key: "latinAmerica", countries: ["CO", "CR"] },
] as const;

export default async function HomePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  const bt = await getTranslations({ locale, namespace: "bodyTypesPlural" });
  const services = await getTranslations({ locale, namespace: "services" });
  const g = await getTranslations({ locale, namespace: "global" });
  const b = await getTranslations({ locale, namespace: "bases" });
  const featured = getFeaturedVehicles(4);
  const counts = getBodyTypeCounts();
  const brands = getBrands(locale);
  // Brands with the most cars first; the full list is in the catalog filters.
  const topBrands = [...brands].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, 8);
  const lots = getOpenLots().slice(0, 3);
  const all = getAllVehicles();
  const newEnergy = all.filter((v) => v.powertrain && NEW_ENERGY.includes(v.powertrain)).length;
  const suggestions = [...new Set([...brands.map((b) => b.name), ...all.map((v) => vehicleName(v, locale, { trim: false }))])];

  return (
    <>
      {/* ---- Hero ------------------------------------------------------- */}
      <section className="relative isolate overflow-hidden bg-ink-950 text-white">
        {/* The GSAUTO yard at the Guangzhou Automobile Export (Baiyun) Base. */}
        <div aria-hidden="true" className="absolute inset-0 -z-20">
          <Image src="/images/site/yard-gate-aerial.webp" alt="" fill priority sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(7_9_13/0.88)_0%,rgb(7_9_13/0.74)_55%,rgb(7_9_13/0.82)_100%)]" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink-950 to-transparent" />
        </div>
        <div className="container-site flex min-h-[640px] flex-col items-center justify-center py-24 text-center lg:min-h-[760px]">
          <p className="label-mono text-steel-300">{t("hero.eyebrow")}</p>
          <h1 className="font-expanded mt-7 max-w-[18ch] text-display-2xl font-semibold tracking-[-0.03em]">
            {t("hero.title")}
          </h1>
          <p className="mt-7 max-w-2xl text-lg leading-8 text-steel-200">{t("hero.lead")}</p>
          <div className="mt-10 w-full max-w-3xl">
            <HeroSearch
              suggestions={suggestions}
              labels={{
                search: t("hero.searchLabel"),
                placeholder: t("hero.searchPlaceholder"),
                button: t("hero.searchButton"),
                type: t("hero.typeLabel"),
                anyType: t("hero.anyType"),
              }}
            />
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm">
              <span className="text-steel-400">{t("hero.popular")}</span>
              {topBrands.slice(0, 6).map((b) => (
                <Link key={b.key} href={`/vehicles?brand=${b.key}`} className="rounded-full border border-white/15 px-3.5 py-1.5 text-steel-200 transition-colors hover:border-white/50 hover:text-white">
                  {b.name}
                </Link>
              ))}
              {(["bev", "phev"] as const).map((p) => (
                <Link key={p} href={`/vehicles?power=${p}`} className="rounded-full border border-emerald-400/30 px-3.5 py-1.5 text-emerald-200 transition-colors hover:border-emerald-300 hover:text-white">
                  {t(`hero.chips.${p}`)}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Figures */}
        <div className="relative border-t border-white/10 bg-ink-950/60 backdrop-blur">
          <div className="container-site grid grid-cols-2 divide-white/10 py-2 lg:grid-cols-4 lg:divide-x">
            <Fact value={`${formatNumber(locale, company.figures.monthlyExportVolume)}+`} label={t("facts.monthly")} />
            <Fact value={formatNumber(locale, company.figures.parkingAreaSqm)} label={t("facts.yard")} />
            <Fact value={formatNumber(locale, company.bases.length)} label={t("facts.branches")} />
            <Fact value={formatNumber(locale, 19)} label={t("facts.countries")} />
          </div>
        </div>
      </section>

      {/* ---- Ways to buy ------------------------------------------------- */}
      <section className="bg-ink-950 pb-section pt-16 text-white lg:pt-24">
        <div className="container-site">
          <SectionHeader tone="dark" eyebrow={t("ways.eyebrow")} title={t("ways.title")} lead={t("ways.lead")} />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WAYS.map(({ key, href, icon: Icon, image }) => (
              <Link
                key={key}
                href={href}
                className="group relative isolate flex min-h-[22rem] flex-col justify-end overflow-hidden rounded-sm border border-white/10 p-6"
              >
                <Image src={image} alt="" fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="-z-20 object-cover opacity-45 transition-[transform,opacity] duration-700 group-hover:scale-105 group-hover:opacity-60" />
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950 via-ink-950/70 to-ink-950/10" />
                <span className="mb-auto flex size-12 items-center justify-center rounded-full border border-white/20 bg-white/5 backdrop-blur transition-colors group-hover:border-signal-500 group-hover:bg-signal-600">
                  <Icon aria-hidden="true" strokeWidth={1.5} className="size-5" />
                </span>
                <h3 className="font-semi-expanded text-2xl font-semibold">{t(`ways.${key}.title`)}</h3>
                <p className="mt-2 text-sm leading-6 text-steel-300">{t(`ways.${key}.body`)}</p>
                <span className="mt-5 flex items-center gap-3 text-sm font-medium text-white">
                  {t(`ways.${key}.cta`)}
                  <Arrow />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ---- Our Guangzhou yard ----------------------------------------- */}
      <section className="bg-white py-section">
        <div className="container-site grid gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-4">
            <SectionHeader eyebrow={t("yard.eyebrow")} title={t("yard.title")} compact />
            <p className="mt-6 leading-7 text-steel-500">{t("yard.lead")}</p>
            <p className="mt-6 flex gap-3 text-sm leading-6 text-ink-900">
              <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-signal-600" />
              <MapLink>{`${company.address.street}, ${company.address.district}, ${company.address.city}`}</MapLink>
            </p>
            <ButtonLink href="/contact" className="mt-8">{t("yard.cta")}</ButtonLink>
          </div>
          <div className="grid gap-4 sm:grid-cols-[1.45fr_1fr] lg:col-span-8 lg:h-[30rem]">
            <YardPhoto src="/images/site/hq-building.webp" alt={t("yard.buildingAlt")} caption={t("yard.buildingCaption")} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 60vw, 40vw" />
            <YardPhoto src="/images/site/yard-aerial.webp" alt={t("yard.aerialAlt")} caption={t("yard.aerialCaption")} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 40vw, 28vw" />
          </div>
        </div>
      </section>

      {/* ---- Featured vehicles ------------------------------------------ */}
      <section className="bg-porcelain-100 py-section">
        <div className="container-site">
          <SectionHeader
            eyebrow={t("featured.eyebrow")}
            title={t("featured.title")}
            lead={t("featured.lead")}
            action={<ButtonLink href="/vehicles" variant="text">{t("featured.cta")}<Arrow /></ButtonLink>}
          />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((vehicle) => (
              <VehicleCard key={vehicle.slug} vehicle={vehicle} />
            ))}
          </div>
        </div>
      </section>

      {/* ---- Body types & brands ---------------------------------------- */}
      <section className="border-t border-porcelain-300 bg-white py-section">
        <div className="container-site grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SectionHeader eyebrow={t("categories.eyebrow")} title={t("categories.title")} compact />
            <div className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-porcelain-300 bg-porcelain-300 sm:grid-cols-3">
              {BODY_TYPES.map((type) => (
                <Link key={type} href={`/vehicles?type=${type}`} className="group flex flex-col justify-between gap-8 bg-white p-6 transition-colors hover:bg-ink-900 hover:text-white">
                  <span className="label-mono text-steel-500 group-hover:text-steel-300">{t("categories.count", { count: counts[type] })}</span>
                  <span className="flex items-center justify-between gap-3 text-lg font-semibold">
                    {bt(type)}
                    {/* Hover-only arrow: hidden on phones, where it would only take room from the name. */}
                    <Arrow className="opacity-0 transition-opacity group-hover:opacity-100 max-sm:hidden" />
                  </span>
                </Link>
              ))}
              <Link href={`/vehicles?power=${NEW_ENERGY.join(",")}`} className="group col-span-2 flex flex-col justify-between gap-8 bg-white p-6 transition-colors hover:bg-ink-900 hover:text-white sm:col-span-1">
                <span className="label-mono text-emerald-700 group-hover:text-emerald-300">{t("categories.count", { count: newEnergy })}</span>
                <span className="flex items-center justify-between gap-3 text-lg font-semibold">
                  {t("categories.newEnergy")}
                  <Arrow className="opacity-0 transition-opacity group-hover:opacity-100" />
                </span>
              </Link>
              <Link href="/vehicles" className="group col-span-2 flex flex-col justify-between gap-8 bg-signal-600 p-6 text-white transition-colors hover:bg-signal-700 sm:col-span-3">
                <span className="label-mono text-signal-100">{t("categories.count", { count: all.length })}</span>
                <span className="flex items-center justify-between gap-3 text-lg font-semibold">
                  {t("categories.all")}
                  <Arrow />
                </span>
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5">
            <SectionHeader eyebrow={t("brands.eyebrow")} title={t("brands.title")} compact />
            <p className="mt-6 leading-7 text-steel-500">{t("brands.lead")}</p>
            <ul className="mt-8 divide-y divide-porcelain-300 border-y border-porcelain-300">
              {topBrands.map((b) => (
                <li key={b.key}>
                  <Link href={`/vehicles?brand=${b.key}`} className="group flex items-center justify-between py-4">
                    <span className="font-semi-expanded text-xl font-semibold">{b.name}</span>
                    <span className="flex items-center gap-4 text-sm text-steel-500">
                      {t("brands.inCatalog", { count: b.count })}
                      <Arrow />
                    </span>
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/contact" className="group flex items-center justify-between py-4 text-steel-500 hover:text-ink-900">
                  <span>{t("brands.more")}</span>
                  <Arrow />
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* ---- Open auctions ---------------------------------------------- */}
      {lots.length > 0 && (
        <section className="border-t border-porcelain-300 bg-porcelain-100 py-section">
          <div className="container-site">
            <SectionHeader
              eyebrow={t("auctions.eyebrow")}
              title={t("auctions.title")}
              lead={t("auctions.lead")}
              action={<ButtonLink href="/bid" variant="text">{t("auctions.cta")}<Arrow /></ButtonLink>}
            />
            <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {lots.map((lot) => (
                <LotCard key={lot.id} lot={lot} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---- Export chain ----------------------------------------------- */}
      <section className="bg-ink-900 py-section text-white">
        <div className="container-site">
          <SectionHeader
            tone="dark"
            eyebrow={t("chain.eyebrow")}
            title={t("chain.title")}
            lead={t("chain.lead")}
            action={<ButtonLink href="/services" variant="outline-light">{t("chain.cta")}</ButtonLink>}
          />
          <ol className="mt-14 grid gap-px overflow-hidden rounded-sm border border-white/10 bg-white/10 md:grid-cols-4">
            {(["source", "prepare", "export", "deliver"] as const).map((stage, i) => (
              <li key={stage} className="relative bg-ink-900 p-7 lg:p-8">
                <span className="font-expanded text-5xl font-semibold text-white/10">0{i + 1}</span>
                <h3 className="mt-6 text-xl font-semibold">{services(`stages.${stage}.title`)}</h3>
                <p className="mt-3 text-sm leading-6 text-steel-300">{services(`stages.${stage}.summary`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---- Global reach ----------------------------------------------- */}
      <section className="relative isolate overflow-hidden bg-ink-950 py-section text-white">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_20%_30%,rgb(31_79_133/0.35),transparent_45%),radial-gradient(circle_at_85%_70%,rgb(37_211_102/0.08),transparent_40%)]" />
        <div className="container-site grid gap-14 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <p className="label-mono text-signal-500">{t("global.eyebrow")}</p>
            <h2 className="font-semi-expanded mt-5 text-display-lg font-semibold tracking-[-0.02em]">{t("global.title")}</h2>
            <p className="mt-6 leading-8 text-steel-300">{t("global.lead")}</p>
            <ButtonLink href="/global" variant="outline-light" className="mt-9">{t("global.cta")}</ButtonLink>
          </div>
          <div className="grid gap-px overflow-hidden rounded-sm border border-white/10 bg-white/10 sm:grid-cols-2 lg:col-span-7">
            {REGIONS.map((region) => (
              <div key={region.key} className="bg-ink-950/80 p-6 backdrop-blur">
                <p className="label-mono text-steel-400">{g(`regions.${region.key}`)}</p>
                <ul className="mt-4 space-y-1.5 text-[0.9375rem] text-steel-200">
                  {region.countries.map((c) => (
                    <li key={c}>{g(`countries.${c}`)}</li>
                  ))}
                </ul>
              </div>
            ))}
            <div className="flex flex-col justify-between bg-signal-600 p-6">
              <p className="label-mono text-signal-100">{t("global.bases")}</p>
              <ul className="mt-6 space-y-1.5 font-semibold">
                <li>{b("items.guangzhou.name")} · {b("headquarters")}</li>
                {company.bases
                  .filter((base) => base.region === "international")
                  .map((base) => <li key={base.key}>{b(`items.${base.key}.name`)}</li>)}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ---- Vision (as on the wall of the Guangzhou headquarters) ------- */}
      <section className="relative isolate overflow-hidden border-t border-white/10 bg-ink-900 py-section text-white">
        <div aria-hidden="true" className="absolute -end-24 top-0 -z-10 h-full w-80 -skew-x-12 bg-signal-600/15" />
        <div className="container-site">
          <VisionStatement />
        </div>
      </section>

      {/* ---- Call to action --------------------------------------------- */}
      <section className="bg-signal-600 py-20 text-white lg:py-24">
        <div className="container-site flex flex-col items-start justify-between gap-10 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <p className="label-mono text-signal-100">{t("cta.eyebrow")}</p>
            <h2 className="font-semi-expanded mt-5 text-display-md font-semibold">{t("cta.title")}</h2>
            <p className="mt-5 max-w-2xl leading-7 text-signal-100">{t("cta.lead")}</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <ButtonLink href="/contact" variant="light" size="lg">{t("cta.primary")}</ButtonLink>
            <ButtonAnchor href={whatsappLink(company.contact.whatsapp)} target="_blank" rel="noopener noreferrer" variant="outline-light" size="lg">
              <WhatsAppIcon className="size-4" />
              {t("cta.secondary")}
            </ButtonAnchor>
          </div>
        </div>
      </section>
    </>
  );
}

function YardPhoto({ src, alt, caption, sizes }: { src: string; alt: string; caption: string; sizes: string }) {
  return (
    <figure className="relative isolate aspect-[4/3] overflow-hidden rounded-sm bg-porcelain-200 sm:aspect-auto sm:h-80 lg:h-full">
      <Image src={src} alt={alt} fill sizes={sizes} className="-z-10 object-cover" />
      <figcaption className="label-mono absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950/80 to-transparent px-5 pt-10 pb-4 text-white">{caption}</figcaption>
    </figure>
  );
}

function Fact({ value, label }: { value: string; label: string }) {
  return (
    <div className="px-4 py-6 text-center lg:px-8">
      <p className="font-expanded text-3xl font-semibold tabular-nums lg:text-4xl" dir="ltr">{value}</p>
      <p className="mx-auto mt-2 max-w-[15rem] text-xs leading-5 text-steel-400 lg:text-sm">{label}</p>
    </div>
  );
}
