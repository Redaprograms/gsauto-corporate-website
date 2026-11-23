import { CalendarDays, Check, Fuel, Gauge, ShieldCheck, Users } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Price } from "@/components/currency/Price";
import { JsonLd } from "@/components/seo/JsonLd";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { Gallery } from "@/components/vehicles/Gallery";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { company } from "@/content/company";
import type { Locale } from "@/i18n/locales";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { absoluteUrl, localizedPath } from "@/lib/site";
import { vehicleReference } from "@/lib/utils";
import { getAllVehicles, getRelatedVehicles, getVehicle, vehicleDescription } from "@/lib/vehicles";
import { whatsappLink } from "@/lib/whatsapp";
import type { Vehicle } from "@/types/vehicle";

export function generateStaticParams() {
  return getAllVehicles().map((v) => ({ slug: v.slug }));
}

const nameOf = (v: Vehicle) => `${v.brand} ${v.model}${v.variant ? ` ${v.variant}` : ""}`;

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params;
  const vehicle = getVehicle(slug);
  if (!vehicle) return {};
  const t = await getTranslations({ locale, namespace: "vehicle" });
  const title = nameOf(vehicle);
  return pageMetadata({
    locale,
    path: `/vehicles/${slug}`,
    title,
    description: vehicleDescription(vehicle, locale) ?? t("metaDescription", { vehicle: title }),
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

  const related = getRelatedVehicles(vehicle);
  const title = nameOf(vehicle);
  const ref = vehicleReference(vehicle);
  const pageUrl = absoluteUrl(localizedPath(locale, `/vehicles/${slug}`));
  const description = vehicleDescription(vehicle, locale);
  const price = vehicle.price;
  const representative = vehicle.images.some((i) => i.kind === "representative");

  const highlights = [
    { icon: ShieldCheck, label: t("bodyType"), value: bt(vehicle.bodyType) },
    vehicle.powertrain ? { icon: Fuel, label: t("powertrain"), value: pt(vehicle.powertrain) } : null,
    ...vehicle.keySpecs.map((k) => ({ icon: k.key === "seats" ? Users : Gauge, label: sk(k.key), value: k.value })),
    vehicle.modelYear ? { icon: CalendarDays, label: t("modelYear"), value: String(vehicle.modelYear) } : null,
  ].filter(Boolean) as { icon: typeof Gauge; label: string; value: string }[];

  const productJsonLd =
    price && !price.sample
      ? {
          "@context": "https://schema.org",
          "@type": "Product",
          name: title,
          brand: { "@type": "Brand", name: vehicle.brand },
          image: vehicle.images.map((i) => absoluteUrl(i.src)),
          description: description ?? undefined,
          offers: { "@type": "Offer", priceCurrency: "USD", price: price.amount, url: pageUrl, seller: { "@id": `${absoluteUrl("/")}#organization` } },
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
        <div className="container-site py-4">
          <Breadcrumbs tone="light" items={[{ label: nav("home"), href: "/" }, { label: nav("vehicles"), href: "/vehicles" }, { label: title }]} />
        </div>
      </div>

      <div className="container-site grid gap-10 py-10 lg:grid-cols-[1.6fr_1fr] lg:py-14">
        <Gallery images={vehicle.images} badge={representative ? common("representativeImage") : undefined} />

        <aside className="h-fit lg:sticky lg:top-32">
          <div className="rounded-sm border border-porcelain-300 bg-white p-7 shadow-lift">
            <p className="label-mono text-signal-600">{vehicle.brand}</p>
            <h1 className="font-semi-expanded mt-3 text-display-md font-semibold tracking-tight">{title}</h1>
            <p className="mt-2 font-mono text-xs text-steel-500">{t("reference")}: {ref}</p>

            <div className="mt-6 border-y border-porcelain-300 py-5">
              <p className="label-mono text-steel-500">{t("priceTitle")}</p>
              <Price amount={price?.amount} basis={price?.basis} from={price?.from} sample={price?.sample} size="lg" note={Boolean(price)} className="mt-2" />
            </div>

            <dl className="divide-y divide-porcelain-300 text-sm">
              <Row label={t("availability")} value={av(vehicle.availability)} />
              {vehicle.modelYear && <Row label={t("modelYear")} value={String(vehicle.modelYear)} />}
            </dl>

            <div className="mt-6 grid gap-3">
              <ButtonLink href={{ pathname: "/contact", query: { vehicle: title } }} size="lg" className="w-full">{t("requestQuote")}</ButtonLink>
              <ButtonAnchor
                href={whatsappLink(company.contact.whatsapp, t("whatsappMessage", { vehicle: title, ref, url: pageUrl }))}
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
            <p className="mt-5 text-xs leading-5 text-steel-500">{t("inquiryBody")}</p>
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

      <div className="container-site grid gap-12 py-14 lg:grid-cols-[1.6fr_1fr]">
        <div>
          {description && (
            <section>
              <h2 className="text-2xl font-semibold">{t("overview")}</h2>
              <p className="mt-4 text-lg leading-8 text-steel-500">{description}</p>
            </section>
          )}
          {vehicle.specGroups.length > 0 ? (
            <section className="mt-12">
              <h2 className="text-2xl font-semibold">{t("fullSpecs")}</h2>
              <div className="mt-6 space-y-5">
                {vehicle.specGroups.map((group) => (
                  <div key={group.title} className="overflow-hidden rounded-sm border border-porcelain-300 bg-white">
                    <h3 className="border-b border-porcelain-300 bg-porcelain-50 px-6 py-3.5 font-semibold">{spec(group.title)}</h3>
                    <dl className="divide-y divide-porcelain-300 px-6">
                      {group.items.map((item) => <Row key={item.label} label={spec(item.label)} value={spec(item.value)} />)}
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

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-3.5 text-sm">
      <dt className="text-steel-500">{label}</dt>
      <dd className="text-end font-medium">{value}</dd>
    </div>
  );
}
