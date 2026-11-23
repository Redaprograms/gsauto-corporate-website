import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { ButtonLink } from "@/components/ui/Button";
import { JsonLd } from "@/components/seo/JsonLd";
import type { Locale } from "@/i18n/locales";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { getAllVehicles, getRelatedVehicles, getVehicle, vehicleDescription } from "@/lib/vehicles";

export function generateStaticParams() {
  return getAllVehicles().map((v) => ({ slug: v.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params;
  const vehicle = getVehicle(slug);
  if (!vehicle) return {};
  const title = `${vehicle.brand} ${vehicle.model}${vehicle.variant ? ` ${vehicle.variant}` : ""}`;
  return pageMetadata({
    locale,
    path: `/vehicles/${slug}`,
    title,
    description: vehicleDescription(vehicle, locale) ?? `Vehicle sourcing inquiry for ${title} from GSAUTO.`,
    image: vehicle.images[0] ? { url: vehicle.images[0].src, alt: vehicle.images[0].alt } : undefined,
  });
}

export default async function VehicleDetailPage({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params;
  const vehicle = getVehicle(slug);
  if (!vehicle) notFound();
  const t = await getTranslations({ locale, namespace: "vehicle" });
  const av = await getTranslations({ locale, namespace: "availability" });
  const bt = await getTranslations({ locale, namespace: "bodyTypes" });
  const pt = await getTranslations({ locale, namespace: "powertrains" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  // Spec tables are stored in English; translate the labels and values we know.
  const st = await getTranslations({ locale, namespace: "specText" });
  const spec = (text: string) => (st.has(text) ? st(text) : text);
  const related = getRelatedVehicles(vehicle);
  const title = `${vehicle.brand} ${vehicle.model}${vehicle.variant ? ` ${vehicle.variant}` : ""}`;
  return (
    <div className="bg-porcelain-100">
      <JsonLd data={breadcrumbJsonLd(locale, [
        { name: nav("home"), path: "/" },
        { name: nav("vehicles"), path: "/vehicles" },
        { name: title, path: `/vehicles/${slug}` },
      ])} />
      <div className="container-site py-10">
        <ButtonLink href="/vehicles" variant="text" size="sm">← {t("backToCatalog")}</ButtonLink>
        <div className="mt-6 grid gap-8 lg:grid-cols-[1.45fr_0.55fr]">
          <div className="relative aspect-[4/3] overflow-hidden bg-porcelain-200">
            {vehicle.images[0] && <Image src={vehicle.images[0].src} alt={vehicle.images[0].alt} fill priority sizes="(max-width: 1024px) 100vw, 65vw" className="object-cover" />}
          </div>
          <aside className="h-fit border border-porcelain-300 bg-white p-7">
            <p className="label-mono text-signal-600">{vehicle.brand}</p>
            <h1 className="mt-4 text-display-md font-semibold">{title}</h1>
            <dl className="mt-7 divide-y divide-porcelain-300 text-sm">
              <Spec label={t("bodyType")} value={bt(vehicle.bodyType)} />
              {vehicle.powertrain && <Spec label={t("powertrain")} value={pt(vehicle.powertrain)} />}
              {vehicle.modelYear && <Spec label={t("modelYear")} value={String(vehicle.modelYear)} />}
              {vehicle.seats && <Spec label={t("seats")} value={String(vehicle.seats)} />}
              <Spec label={t("availability")} value={av(vehicle.availability)} />
            </dl>
            <ButtonLink href={`/contact?vehicle=${encodeURIComponent(title)}`} className="mt-7 w-full">{t("inquiryTitle")}</ButtonLink>
          </aside>
        </div>
        {vehicleDescription(vehicle, locale) && <div className="mt-10 max-w-3xl"><h2 className="text-2xl font-semibold">{t("overview")}</h2><p className="mt-4 leading-8 text-steel-500">{vehicleDescription(vehicle, locale)}</p></div>}
        {vehicle.specGroups.length > 0 && (
          <div className="mt-12 border-t border-porcelain-300 pt-10">
            <h2 className="text-2xl font-semibold">{t("fullSpecs")}</h2>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {vehicle.specGroups.map((group) => (
                <div key={group.title} className="border border-porcelain-300 bg-white p-6">
                  <h3 className="font-semibold">{spec(group.title)}</h3>
                  <dl className="mt-4 divide-y divide-porcelain-300">{group.items.map((item) => <Spec key={item.label} label={spec(item.label)} value={spec(item.value)} />)}</dl>
                </div>
              ))}
            </div>
          </div>
        )}
        {related.length > 0 && (
          <section className="mt-16 border-t border-porcelain-300 pt-10">
            <h2 className="text-2xl font-semibold">{t("related")}</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{related.map((v) => <VehicleCard key={v.slug} vehicle={v} />)}</div>
          </section>
        )}
      </div>
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-4 py-3"><dt className="text-steel-500">{label}</dt><dd className="text-end font-medium">{value}</dd></div>;
}
