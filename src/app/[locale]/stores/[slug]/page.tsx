import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { StoreFacts, StoreLogo, StoreTitle } from "@/components/stores/StoreBadges";
import { BackButton } from "@/components/ui/BackButton";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { company } from "@/content/company";
import { Link } from "@/i18n/navigation";
import { locales, type Locale } from "@/i18n/locales";
import { paginate } from "@/lib/catalog";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl, localizedPath } from "@/lib/site";
import { getStore, getStores, localized, storeVehicles } from "@/lib/stores";
import { whatsappLink } from "@/lib/whatsapp";

const PAGE_SIZE = 24;

export function generateStaticParams() {
  return locales.flatMap((locale) => getStores().map((store) => ({ locale, slug: store.slug })));
}

type Props = { params: Promise<{ locale: Locale; slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  const store = getStore(slug);
  if (!store) return {};
  return pageMetadata({ locale, path: `/stores/${slug}`, title: localized(store.name, locale), description: localized(store.description, locale), noindex: Boolean(store.exampleBrands) });
}

/** A store's profile and all of its cars. */
export default async function StorePage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  const store = getStore(slug);
  if (!store) notFound();
  const query = await searchParams;
  const t = await getTranslations({ locale, namespace: "stores" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const cat = await getTranslations({ locale, namespace: "catalog" });
  const name = localized(store.name, locale);
  const cars = storeVehicles(store);
  const page = paginate(cars, Number(typeof query.page === "string" ? query.page : 1) || 1, PAGE_SIZE);
  const url = absoluteUrl(localizedPath(locale, `/stores/${slug}`));

  return (
    <div className="bg-porcelain-100">
      <div className="border-b border-porcelain-300 bg-white">
        <div className="container-site flex items-center gap-5 py-4">
          <BackButton fallback="/stores" className="shrink-0" />
          <span aria-hidden="true" className="h-4 w-px shrink-0 bg-porcelain-300" />
          <Breadcrumbs tone="light" items={[{ label: nav("home"), href: "/" }, { label: nav("stores"), href: "/stores" }, { label: name }]} />
        </div>
      </div>

      <div className="container-site py-10 lg:py-14">
        <header className="grid gap-8 rounded-sm border border-porcelain-300 bg-white p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-center">
          <div className="flex flex-wrap items-start gap-6">
            <StoreLogo store={store} className="size-24 sm:size-28" />
            <div className="min-w-0 flex-1">
              <StoreTitle store={store} as="h1" className="font-semi-expanded text-display-md font-semibold tracking-tight" />
              <StoreFacts store={store} count={cars.length} className="mt-4" />
              <p className="mt-5 max-w-2xl leading-7 text-steel-500">{localized(store.description, locale)}</p>
            </div>
          </div>
          <div className="grid gap-3">
            <ButtonLink href={{ pathname: "/contact", query: { vehicle: name } }} className="w-full">{t("quote")}</ButtonLink>
            <ButtonAnchor href={whatsappLink(company.contact.whatsapp, t("askMessage", { store: localized(store.name, "en"), url }))} target="_blank" rel="noopener noreferrer" variant="outline" className="w-full">
              <WhatsAppIcon className="size-4 text-[#1da851]" />
              {t("ask")}
            </ButtonAnchor>
          </div>
        </header>

        <section className="mt-12">
          <h2 className="text-2xl font-semibold">{t("storeCars")}</h2>
          {page.items.length ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {page.items.map((vehicle, i) => <VehicleCard key={vehicle.slug} vehicle={vehicle} priority={i < 4} />)}
            </div>
          ) : (
            <p className="mt-6 text-steel-500">{t("empty")}</p>
          )}
          {page.pageCount > 1 && (
            <nav aria-label={cat("pagination")} className="mt-10 flex flex-wrap gap-2">
              {Array.from({ length: page.pageCount }, (_, i) => i + 1).map((n) => (
                <Link key={n} href={n === 1 ? `/stores/${slug}` : `/stores/${slug}?page=${n}`} aria-label={cat("page", { page: n })} aria-current={n === page.page ? "page" : undefined} className={`flex size-10 items-center justify-center rounded-xs border text-sm ${n === page.page ? "border-ink-900 bg-ink-900 text-white" : "border-porcelain-300 bg-white hover:border-ink-900"}`}>
                  {n}
                </Link>
              ))}
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}
