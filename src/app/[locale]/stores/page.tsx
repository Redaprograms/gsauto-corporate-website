import { Store as StoreIcon } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Price } from "@/components/currency/Price";
import { CatalogTabs } from "@/components/stores/CatalogTabs";
import { StoreFacts, StoreLogo, StoreTitle } from "@/components/stores/StoreBadges";
import { ButtonLink } from "@/components/ui/Button";
import { PageHero } from "@/components/ui/PageHero";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import { pageMetadata } from "@/lib/seo";
import { getStores, storeVehicles } from "@/lib/stores";
import { vehicleName } from "@/lib/vehicles";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "stores" });
  return pageMetadata({ locale, path: "/stores", title: t("metaTitle"), description: t("lead") });
}

/** Every store, with a preview of five of its cars. */
export default async function StoresPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "stores" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const stores = getStores().map((store) => ({ store, cars: storeVehicles(store) }));

  return (
    <div className="bg-porcelain-100">
      <PageHero eyebrow={nav("stores")} title={t("title")} lead={t("lead")} image="/images/site/yard-aerial.webp" breadcrumbs={[{ label: nav("home"), href: "/" }, { label: nav("stores") }]} />
      <CatalogTabs active="stores" />
      <div className="container-site space-y-8 py-10 lg:py-14">
        {stores.map(({ store, cars }) => (
          <article key={store.slug} className="rounded-sm border border-porcelain-300 bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-start gap-5">
              <StoreLogo store={store} className="size-20 sm:size-24" />
              <div className="min-w-0 flex-1">
                <StoreTitle store={store} className="text-xl font-semibold sm:text-2xl" />
                <StoreFacts store={store} count={cars.length} className="mt-4" />
              </div>
              <ButtonLink href={`/stores/${store.slug}`} variant="outline" className="max-sm:w-full">
                <StoreIcon aria-hidden="true" className="size-4" />
                {t("enter")}
              </ButtonLink>
            </div>
            {cars.length > 0 ? (
              <ul className="mt-6 grid grid-cols-2 gap-4 border-t border-porcelain-300 pt-6 sm:grid-cols-3 lg:grid-cols-5">
                {cars.slice(0, 5).map((car, i) => (
                  <li key={car.slug} className={i >= 4 ? "max-lg:hidden" : i >= 2 ? "max-sm:hidden" : undefined}>
                    <Link href={`/vehicles/${car.slug}`} className="group block">
                      <span className="relative block aspect-[4/3] overflow-hidden rounded-xs bg-porcelain-200">
                        {car.images[0] && <Image src={car.images[0].src} alt={car.images[0].alt} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />}
                      </span>
                      <span className="mt-2 block truncate text-sm font-medium group-hover:text-signal-600">
                        {[car.modelYear, vehicleName(car, locale, { trim: false })].filter(Boolean).join(" ")}
                      </span>
                    </Link>
                    <Price amount={car.price?.amount} currency={car.price?.currency} basis={car.price?.basis} size="sm" className="mt-0.5" />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-6 border-t border-porcelain-300 pt-6 text-sm text-steel-500">{t("empty")}</p>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
