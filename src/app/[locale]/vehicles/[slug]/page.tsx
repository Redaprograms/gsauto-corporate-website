import { CalendarDays, CarFront, Check, Cog, Fuel, Gauge, ShieldCheck, Users } from "lucide-react";
import { MapLink } from "@/components/ui/MapLink";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Price } from "@/components/currency/Price";
import { JsonLd } from "@/components/seo/JsonLd";
import { BackButton } from "@/components/ui/BackButton";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { Gallery } from "@/components/vehicles/Gallery";
import { localized, storeOf } from "@/lib/stores";
import { Link } from "@/i18n/navigation";
import { SaveButton } from "@/components/vehicles/SaveButton";
import { ShareButton } from "@/components/vehicles/ShareButton";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { company } from "@/content/company";
import type { Locale } from "@/i18n/locales";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { absoluteUrl, localizedPath } from "@/lib/site";
import { formatNumber, vehicleReference } from "@/lib/utils";
import { formatMoney } from "@/lib/currency";
import { brandName, getAllVehicles, getRelatedVehicles, getVehicle, vehicleDescription, vehicleName, vehicleTrim } from "@/lib/vehicles";
import { whatsappLink } from "@/lib/whatsapp";
import type { Vehicle } from "@/types/vehicle";

export function generateStaticParams() {
  return getAllVehicles().map((v) => ({ slug: v.slug }));
}

/** "12/2024" style month for a "YYYY-MM" value. */
const monthYear = (value: string) => `${value.slice(5, 7)}/${value.slice(0, 4)}`;

/** Where a stock car is, in the visitor's language; null = our Guangzhou yard. */
function stockLocation(v: Vehicle, locale: Locale): string | null {
  const place = v.stock?.location;
  if (!place) return null;
  return locale === "zh" ? place.zh : place.en;
}

/** One-sentence summary of a stock car, used as its description. */
async function stockSummary(v: Vehicle, locale: Locale): Promise<string | null> {
  if (!v.stock) return null;
  const st = await getTranslations({ locale, namespace: "stock" });
  return st("summary", {
    condition: v.stock.condition,
    year: String(v.modelYear ?? ""),
    name: vehicleName(v, locale),
    km: v.stock.mileageKm != null ? formatNumber(locale, v.stock.mileageKm) : "",
    hasKm: v.stock.mileageKm != null ? "yes" : "no",
    registered: v.stock.registered ? monthYear(v.stock.registered) : "",
    hasRegistered: v.stock.registered ? "yes" : "no",
    place: v.stock.location ? "elsewhere" : "yard",
    location: stockLocation(v, locale) ?? "",
  });
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params;
  const vehicle = getVehicle(slug);
  if (!vehicle) return {};
  const t = await getTranslations({ locale, namespace: "vehicle" });
  // The Chinese name already contains the model year ("2024款").
  const year = vehicle.stock && locale !== "zh" ? `${vehicle.modelYear ?? ""} ` : "";
  const title = vehicle.stock ? `${year}${vehicleName(vehicle, locale)} · ${vehicle.stock.id}`.trim() : vehicleName(vehicle, locale);
  return pageMetadata({
    locale,
    path: `/vehicles/${slug}`,
    title,
    description: (await stockSummary(vehicle, locale)) ?? vehicleDescription(vehicle, locale) ?? t("metaDescription", { vehicle: title }),
    image: vehicle.images[0] ? { url: vehicle.images[0].src, alt: vehicle.images[0].alt } : undefined,
  });
}

export default async function VehicleDetailPage({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params;
  const vehicle = getVehicle(slug);
  if (!vehicle) notFound();
  const t = await getTranslations({ locale, namespace: "vehicle" });
  const common = await getTranslations({ locale, namespace: "common" });
  const av = await getTranslations({ locale, namespace: "availability" });
  const bt = await getTranslations({ locale, namespace: "bodyTypes" });
  const pt = await getTranslations({ locale, namespace: "powertrains" });
  const sk = await getTranslations({ locale, namespace: "specKeys" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  // Spec tables are stored in English; translate the labels and values we know.
  const st = await getTranslations({ locale, namespace: "specText" });
  const spec = (text: string) => (st.has(text) ? st(text) : text);
  // Brand and model rows use the names in the visitor's language when there are some.
  const specValue = (label: string, value: string) =>
    label === "Brand" ? brandName(vehicle, locale) : label === "Model" && vehicle.translations?.[locale]?.model ? vehicleName(vehicle, locale, { trim: false }) : spec(value);
  const sl = await getTranslations({ locale, namespace: "stock" });

  const related = getRelatedVehicles(vehicle);
  const stock = vehicle.stock;
  const title = vehicleName(vehicle, locale, { trim: !stock });
  const trim = stock ? vehicleTrim(vehicle, locale) : null;
  const fullName = vehicleName(vehicle, locale);
  const ref = vehicleReference(vehicle);
  const pageUrl = absoluteUrl(localizedPath(locale, `/vehicles/${slug}`));
  const description = (await stockSummary(vehicle, locale)) ?? vehicleDescription(vehicle, locale);
  const price = vehicle.price;
  const msrp = stock?.msrpCny ?? vehicle.msrpCny;
  const representative = vehicle.images.some((i) => i.kind === "representative");
  const km = stock?.mileageKm != null ? sl("km", { km: formatNumber(locale, stock.mileageKm) }) : null;
  const location = stockLocation(vehicle, locale) ?? sl("yard");
  const store = storeOf(vehicle);
  const stt = await getTranslations({ locale, namespace: "stores" });

  const highlights = (
    stock
      ? [
          km ? { icon: Gauge, label: sl("labels.mileage"), value: km } : null,
          { icon: CalendarDays, label: stock.registered ? sl("labels.registered") : t("modelYear"), value: stock.registered ? monthYear(stock.registered) : String(vehicle.modelYear ?? "") },
          vehicle.powertrain ? { icon: Fuel, label: t("powertrain"), value: pt(vehicle.powertrain) } : null,
          stock.transmission ? { icon: Cog, label: sl("labels.transmission"), value: sl(`transmission.${stock.transmission}`) } : { icon: ShieldCheck, label: t("bodyType"), value: bt(vehicle.bodyType) },
        ]
      : [
          { icon: ShieldCheck, label: t("bodyType"), value: bt(vehicle.bodyType) },
          vehicle.powertrain ? { icon: Fuel, label: t("powertrain"), value: pt(vehicle.powertrain) } : null,
          ...vehicle.keySpecs.map((k) => ({ icon: k.key === "seats" ? Users : Gauge, label: sk(k.key), value: k.value })),
          vehicle.modelYear ? { icon: CalendarDays, label: t("modelYear"), value: String(vehicle.modelYear) } : null,
        ]
  ).filter(Boolean) as { icon: typeof Gauge; label: string; value: string }[];

  // Stock cars: one table built from the inventory fields, in the visitor's language.
  const stockRows: { label: string; value: string }[] = stock
    ? ([
        [sl("labels.stockNo"), stock.id],
        [sl("labels.condition"), sl(`condition.${stock.condition}`)],
        [st("Brand"), brandName(vehicle, locale)],
        [st("Model"), locale === "zh" ? vehicleName(vehicle, locale, { trim: false }) : vehicle.model],
        [sl("labels.trim"), trim],
        [t("bodyType"), bt(vehicle.bodyType)],
        [t("modelYear"), vehicle.modelYear ? String(vehicle.modelYear) : null],
        [sl("labels.registered"), stock.registered ? monthYear(stock.registered) : null],
        [sl("labels.manufactured"), stock.manufactured ? monthYear(stock.manufactured) : null],
        [sl("labels.mileage"), km],
        [t("powertrain"), vehicle.powertrain ? pt(vehicle.powertrain) : null],
        [sl("labels.engine"), stock.engine],
        [sl("labels.transmission"), stock.transmission ? sl(`transmission.${stock.transmission}`) : null],
        [sl("labels.drive"), stock.drive ? sl(`drive.${stock.drive}`) : null],
        [t("seats"), vehicle.seats ? String(vehicle.seats) : null],
        [sl("labels.emission"), stock.emission ? sl(`emission.${stock.emission}`) : null],
        [sl("labels.location"), location],
      ] as [string, string | null | undefined][])
        .filter((row): row is [string, string] => Boolean(row[1]))
        .map(([label, value]) => ({ label, value }))
    : [];

  const productJsonLd =
    price && !price.sample
      ? {
          "@context": "https://schema.org",
          "@type": stock ? ["Product", "Car"] : "Product",
          name: title,
          brand: { "@type": "Brand", name: vehicle.brand },
          image: vehicle.images.map((i) => absoluteUrl(i.src)),
          description: description ?? undefined,
          sku: stock?.id,
          vehicleModelDate: vehicle.modelYear ? String(vehicle.modelYear) : undefined,
          mileageFromOdometer: stock?.mileageKm != null ? { "@type": "QuantitativeValue", value: stock.mileageKm, unitCode: "KMT" } : undefined,
          offers: {
            "@type": "Offer",
            priceCurrency: price.currency,
            price: price.amount,
            url: pageUrl,
            itemCondition: stock?.condition === "used" ? "https://schema.org/UsedCondition" : "https://schema.org/NewCondition",
            availability: stock?.reserved ? "https://schema.org/LimitedAvailability" : "https://schema.org/InStock",
            seller: { "@id": `${absoluteUrl("/")}#organization` },
          },
        }
      : null;

  return (
    <div className="bg-porcelain-100">
      <JsonLd
        data={[
          breadcrumbJsonLd(locale, [
            { name: nav("home"), path: "/" },
            { name: nav("vehicles"), path: "/vehicles" },
            { name: title, path: `/vehicles/${slug}` },
          ]),
          ...(productJsonLd ? [productJsonLd] : []),
        ]}
      />
      <div className="border-b border-porcelain-300 bg-white">
        <div className="container-site flex items-center gap-5 py-4">
          <BackButton fallback="/vehicles" className="shrink-0" />
          <span aria-hidden="true" className="h-4 w-px shrink-0 bg-porcelain-300" />
          <Breadcrumbs tone="light" items={[{ label: nav("home"), href: "/" }, { label: nav("vehicles"), href: "/vehicles" }, { label: title }]} />
        </div>
      </div>

      <div className="container-site grid gap-10 py-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:py-14">
        {vehicle.images.length ? (
          <Gallery images={vehicle.images} badge={representative ? common("representativeImage") : undefined} />
        ) : (
          <div className="flex aspect-[4/3] flex-col items-center justify-center gap-4 rounded-sm bg-gradient-to-br from-porcelain-200 to-porcelain-300 p-8 text-center text-steel-500">
            <CarFront aria-hidden="true" strokeWidth={1} className="size-24 text-steel-400" />
            <p className="font-medium text-ink-900">{common("noImage")}</p>
            {stock && <p className="max-w-sm text-sm">{sl("photosOnRequest")}</p>}
          </div>
        )}

        <aside className="h-fit lg:sticky lg:top-32">
          <div className="rounded-sm border border-porcelain-300 bg-white p-7 shadow-lift">
            <p className="label-mono text-signal-600">
              {stock ? [vehicle.modelYear, sl(`condition.${stock.condition}`), km].filter(Boolean).join(" · ") : brandName(vehicle, locale)}
            </p>
            <h1 className="font-semi-expanded mt-3 text-display-md font-semibold tracking-tight">{title}</h1>
            {trim && <p className="mt-2 text-steel-500">{trim}</p>}
            <p className="mt-2 font-mono text-xs text-steel-500">{stock ? sl("labels.stockNo") : t("reference")}: {ref}</p>
            {stock?.reserved && <p className="label-mono mt-3 inline-block bg-signal-600 px-2 py-1 text-white">{sl("reserved")}</p>}

            <div className="mt-6 border-y border-porcelain-300 py-5">
              <p className="label-mono text-steel-500">{t("priceTitle")}</p>
              <Price amount={price?.amount} currency={price?.currency} basis={price?.basis} from={price?.from} sample={price?.sample} size="lg" note={Boolean(price)} className="mt-2" />
              {msrp ? (
                <p className="mt-3 text-xs text-steel-500">
                  {sl("msrp", { price: formatMoney(locale, msrp, "CNY") })}
                </p>
              ) : null}
            </div>

            <dl className="divide-y divide-porcelain-300 text-sm">
              <Row label={t("availability")} value={stock?.reserved ? sl("reserved") : av(vehicle.availability)} />
              {stock ? (
                <>
                  {km && <Row label={sl("labels.mileage")} value={km} />}
                  {stock.registered && <Row label={sl("labels.registered")} value={monthYear(stock.registered)} />}
                  <Row label={sl("labels.location")} value={stockLocation(vehicle, locale) ? location : <MapLink>{location}</MapLink>} />
                  {store && (
                    <Row
                      label={stt("soldBy")}
                      value={<Link href={`/stores/${store.slug}`} className="text-signal-600 underline-offset-4 hover:underline">{localized(store.name, locale)}</Link>}
                    />
                  )}
                </>
              ) : (
                vehicle.modelYear && <Row label={t("modelYear")} value={String(vehicle.modelYear)} />
              )}
            </dl>

            <div className="mt-6 grid gap-3">
              <ButtonLink href={{ pathname: "/contact", query: { vehicle: stock ? `${vehicle.modelYear ?? ""} ${fullName} (${ref})`.trim() : fullName } }} size="lg" className="w-full">{t("requestQuote")}</ButtonLink>
              <ButtonAnchor
                href={whatsappLink(company.contact.whatsapp, t("whatsappMessage", { vehicle: stock ? `${vehicle.modelYear ?? ""} ${vehicleName(vehicle, "en")}`.trim() : fullName, ref, url: pageUrl }))}
                target="_blank"
                rel="noopener noreferrer"
                variant="outline"
                size="lg"
                className="w-full"
              >
                <WhatsAppIcon className="size-4 text-[#1da851]" />
                {t("whatsappCta")}
              </ButtonAnchor>
            </div>
            <div className="mt-4 flex items-center justify-center gap-8">
              <SaveButton variant="page" slug={vehicle.slug} vehicle={fullName} />
              <ShareButton title={fullName} url={pageUrl} />
            </div>
            <p className="mt-5 text-xs leading-5 text-steel-500">{stock ? sl("inquiryBody") : t("inquiryBody")}</p>
          </div>
        </aside>
      </div>

      {/* Highlights */}
      <section className="container-site">
        <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-porcelain-300 bg-porcelain-300 md:grid-cols-4">
          {highlights.map(({ icon: Icon, label, value }) => (
            <li key={label} className="flex items-center gap-4 bg-white p-5">
              <Icon aria-hidden="true" strokeWidth={1.5} className="size-6 shrink-0 text-signal-600" />
              <div>
                <p className="text-xs text-steel-500">{label}</p>
                <p className="mt-0.5 font-semibold">{value}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="container-site grid gap-12 py-14 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div>
          {description && (
            <section>
              <h2 className="text-2xl font-semibold">{t("overview")}</h2>
              <p className="mt-4 text-lg leading-8 text-steel-500">{description}</p>
            </section>
          )}
          {stock ? (
            <section className={description ? "mt-12" : undefined}>
              <h2 className="text-2xl font-semibold">{sl("detailsTitle")}</h2>
              <div className="mt-6 overflow-hidden rounded-sm border border-porcelain-300 bg-white">
                <dl className="divide-y divide-porcelain-300 px-6">
                  {stockRows.map((row) => <Row key={row.label} label={row.label} value={row.value} />)}
                </dl>
              </div>
              <p className="mt-4 text-xs leading-5 text-steel-500">{sl("detailsNote")}</p>
            </section>
          ) : vehicle.specGroups.length > 0 ? (
            <section className="mt-12">
              <h2 className="text-2xl font-semibold">{t("fullSpecs")}</h2>
              <div className="mt-6 space-y-5">
                {vehicle.specGroups.map((group) => (
                  <div key={group.title} className="overflow-hidden rounded-sm border border-porcelain-300 bg-white">
                    <h3 className="border-b border-porcelain-300 bg-porcelain-50 px-6 py-3.5 font-semibold">{spec(group.title)}</h3>
                    <dl className="divide-y divide-porcelain-300 px-6">
                      {group.items.map((item) => <Row key={item.label} label={spec(item.label)} value={specValue(item.label, item.value)} />)}
                    </dl>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs leading-5 text-steel-500">{t("specsSource")}</p>
            </section>
          ) : (
            <p className="mt-12 text-steel-500">{t("noSpecs")}</p>
          )}
        </div>
        <aside className="h-fit rounded-sm bg-ink-900 p-7 text-white">
          <h2 className="text-lg font-semibold">{t("includedServices")}</h2>
          <ul className="mt-5 space-y-3">
            {(["sourcing", "financing", "preparation", "customs", "taxRebate", "shipping"] as const).map((key) => (
              <li key={key} className="flex gap-3 text-sm text-steel-200">
                <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-signal-500" />
                {t(`servicesList.${key}`)}
              </li>
            ))}
          </ul>
          <ButtonLink href="/services" variant="outline-light" size="sm" className="mt-7">{t("servicesCta")}</ButtonLink>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="border-t border-porcelain-300 bg-white py-16">
          <div className="container-site">
            <div className="flex items-end justify-between gap-6">
              <div>
                <h2 className="text-display-md font-semibold">{t("related")}</h2>
                <p className="mt-2 text-steel-500">{t("relatedLead")}</p>
              </div>
              <ButtonLink href="/vehicles" variant="text" className="max-sm:hidden">{t("backToCatalog")}</ButtonLink>
            </div>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((v) => <VehicleCard key={v.slug} vehicle={v} />)}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-3.5 text-sm">
      <dt className="text-steel-500">{label}</dt>
      <dd className="text-end font-medium">{value}</dd>
    </div>
  );
}
