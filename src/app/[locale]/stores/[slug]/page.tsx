import { BadgeCheck, CalendarDays, Check, Mail, MapPin, Phone, Ship } from "lucide-react";
import { ContactDock } from "@/components/layout/ContactDock";
import { MapLink } from "@/components/ui/MapLink";
import { WeChatIcon } from "@/components/ui/WeChatIcon";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Price } from "@/components/currency/Price";
import { StoreFacts, StoreLogo, StoreTitle } from "@/components/stores/StoreBadges";
import { BackButton } from "@/components/ui/BackButton";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { company } from "@/content/company";
import { Link } from "@/i18n/navigation";
import { locales, type Locale } from "@/i18n/locales";
import { brandKey, paginate, priceInUsd } from "@/lib/catalog";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl, localizedPath } from "@/lib/site";
import { getStore, getStores, localized, storeVehicles } from "@/lib/stores";
import { cn, formatNumber } from "@/lib/utils";
import { brandName } from "@/lib/vehicles";
import { whatsappLink } from "@/lib/whatsapp";

const PAGE_SIZE = 24;
const NEW_ENERGY = new Set(["bev", "phev", "erev", "hev"]);
const SERVICES = ["sourcing", "preparation", "customs", "taxRebate", "shipping"] as const;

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

/** A store's storefront: cover, key numbers, about, details and all of its cars. */
export default async function StorePage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  const store = getStore(slug);
  if (!store) notFound();
  const query = await searchParams;
  const t = await getTranslations({ locale, namespace: "stores" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const cat = await getTranslations({ locale, namespace: "catalog" });
  const vt = await getTranslations({ locale, namespace: "vehicle" });
  const name = localized(store.name, locale);
  const url = absoluteUrl(localizedPath(locale, `/stores/${slug}`));

  const cars = storeVehicles(store);
  // Brand filter (?brand=) and page (?page=) for the car list.
  const brands = [...cars.reduce((map, v) => {
    const key = brandKey(v.brand);
    const entry = map.get(key) ?? { key, name: brandName(v, locale), count: 0 };
    entry.count += 1;
    return map.set(key, entry);
  }, new Map<string, { key: string; name: string; count: number }>()).values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, locale));
  const brand = typeof query.brand === "string" && brands.some((b) => b.key === query.brand) ? query.brand : null;
  const shown = brand ? cars.filter((v) => brandKey(v.brand) === brand) : cars;
  const page = paginate(shown, Number(typeof query.page === "string" ? query.page : 1) || 1, PAGE_SIZE);
  const listHref = (b: string | null, n = 1) => {
    const qs = new URLSearchParams();
    if (b) qs.set("brand", b);
    if (n > 1) qs.set("page", String(n));
    const s = qs.toString();
    return `/stores/${slug}${s ? `?${s}` : ""}#cars`;
  };

  // Key numbers.
  const cheapest = cars.filter((v) => priceInUsd(v) != null).sort((a, b) => priceInUsd(a)! - priceInUsd(b)!)[0];
  const newEnergy = cars.filter((v) => v.powertrain && NEW_ENERGY.has(v.powertrain)).length;
  const cover = store.cover ?? cars.find((v) => v.images[0])?.images[0]?.src;

  const quote = { pathname: "/contact", query: { vehicle: name } } as const;
  // A store with its own contacts is contacted directly (WhatsApp, phone, email,
  // WeChat); a store without any is contacted through GSAUTO.
  const own = store.contact;
  const whatsapp = own
    ? own.whatsapp
      ? whatsappLink(own.whatsapp, t("askStoreMessage", { store: localized(store.name, locale), url }))
      : null
    : whatsappLink(company.contact.whatsapp, t("askMessage", { store: localized(store.name, "en"), url }));

  return (
    <div className="bg-porcelain-100">
      <div className="border-b border-porcelain-300 bg-white">
        <div className="container-site flex items-center gap-5 py-4">
          <BackButton fallback="/stores" className="shrink-0" />
          <span aria-hidden="true" className="h-4 w-px shrink-0 bg-porcelain-300" />
          <Breadcrumbs tone="light" items={[{ label: nav("home"), href: "/" }, { label: nav("stores"), href: "/stores" }, { label: name }]} />
        </div>
      </div>

      {/* ---- Cover banner, then the profile card over its bottom edge ----- */}
      <div aria-hidden="true" className="relative h-36 overflow-hidden bg-ink-950 sm:h-48 lg:h-56">
        {cover && <Image src={cover} alt="" fill priority sizes="100vw" className="object-cover opacity-80" />}
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950/50 to-transparent" />
      </div>
      <div className="container-site relative z-10 -mt-12 sm:-mt-16">
        <div className="rounded-sm border border-porcelain-300 bg-white shadow-lift">
          <div className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-center">
            <StoreLogo store={store} className="-mt-16 size-24 ring-4 ring-white sm:-mt-20 sm:size-32 lg:-mt-24 lg:self-start" />
            <div className="min-w-0 flex-1">
              <StoreTitle store={store} as="h1" className="font-semi-expanded text-display-md font-semibold tracking-tight" />
              <StoreFacts store={store} count={cars.length} className="mt-3" />
            </div>
            <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
              <ButtonLink href={quote} className="whitespace-nowrap">{t("quote")}</ButtonLink>
              {whatsapp && (
                <ButtonAnchor href={whatsapp} target="_blank" rel="noopener noreferrer" variant="outline" className="whitespace-nowrap">
                  <WhatsAppIcon className="size-4 text-[#1da851]" />
                  {t("ask")}
                </ButtonAnchor>
              )}
            </div>
          </div>
          <dl className="grid grid-cols-2 border-t border-porcelain-300 lg:grid-cols-4 lg:divide-x lg:divide-porcelain-300 max-lg:[&>div:nth-child(odd)]:border-e max-lg:[&>div:nth-child(-n+2)]:border-b max-lg:[&>div]:border-porcelain-300">
            <Stat label={t("statCars")} value={formatNumber(locale, cars.length)} />
            <Stat label={t("statBrands")} value={formatNumber(locale, brands.length)} />
            <Stat label={t("statFrom")} value={cheapest ? <Price amount={cheapest.price!.amount} currency={cheapest.price!.currency} size="md" /> : "—"} />
            <Stat label={t("statNewEnergy")} value={formatNumber(locale, newEnergy)} accent={newEnergy > 0} />
          </dl>
        </div>
      </div>

      {/* ---- About and details ------------------------------------------ */}
      <section className="container-site grid gap-8 py-12 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:py-16">
        <div className="rounded-sm border border-porcelain-300 bg-white p-6 sm:p-8">
          <h2 className="text-2xl font-semibold">{t("about")}</h2>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-steel-500">{localized(store.description, locale)}</p>
          {store.photos?.length ? (
            <ul className="mt-8 grid grid-cols-3 gap-3">
              {store.photos.slice(0, 3).map((photo) => (
                <li key={photo} className="relative aspect-[4/3] overflow-hidden rounded-xs bg-porcelain-200">
                  <Image src={photo} alt={`${name} – ${t("photos")}`} fill sizes="(max-width: 1024px) 33vw, 20vw" className="object-cover" />
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-8 border-t border-porcelain-300 pt-6">
            <h3 className="label-mono text-steel-500">{t("services")}</h3>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {SERVICES.map((key) => (
                <li key={key} className="flex gap-3 text-sm">
                  <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-signal-600" />
                  {vt(`servicesList.${key}`)}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <aside className="h-fit rounded-sm border border-porcelain-300 bg-white p-6 sm:p-8">
          <h2 className="text-2xl font-semibold">{t("details")}</h2>
          <dl className="mt-5 divide-y divide-porcelain-300 text-sm">
            <Detail icon={MapPin} label={t("location")} value={<MapLink>{t("yardFallback")}</MapLink>} />
            {store.since && <Detail icon={CalendarDays} label={t("sinceLabel")} value={String(store.since)} />}
            <Detail icon={BadgeCheck} label={t("status")} value={store.verified ? t("verifiedBy") : t("notVerified")} highlight={store.verified} />
            <Detail icon={Ship} label={t("exportBy")} value={t("exportByValue")} />
          </dl>
          {own && (own.phone || own.email || own.whatsapp || own.wechatId) && (
            <div className="mt-6 border-t border-porcelain-300 pt-6">
              <h3 className="label-mono text-steel-500">{t("contactTitle")}</h3>
              <dl className="mt-2 divide-y divide-porcelain-300 text-sm">
                {own.phone && <Detail icon={Phone} label={t("phone")} value={<a href={`tel:${own.phone}`} dir="ltr" className="hover:text-signal-600">{own.phoneDisplay ?? own.phone}</a>} />}
                {own.whatsapp && <Detail icon={WhatsAppIcon} label="WhatsApp" value={<a href={whatsappLink(own.whatsapp)} target="_blank" rel="noopener noreferrer" dir="ltr" className="hover:text-signal-600">{own.whatsappDisplay ?? own.whatsapp}</a>} />}
                {own.email && <Detail icon={Mail} label={t("email")} value={<a href={`mailto:${own.email}`} className="break-all hover:text-signal-600">{own.email}</a>} />}
                {own.wechatId && <Detail icon={WeChatIcon} label={t("wechat")} value={<span dir="ltr" className="select-all">{own.wechatId}</span>} />}
              </dl>
            </div>
          )}
        </aside>
      </section>

      {/* ---- Cars ------------------------------------------------------- */}
      <section id="cars" className="container-site scroll-mt-32 pb-section">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-display-md font-semibold tracking-tight">
            {t("storeCars")} <span className="text-steel-400">({formatNumber(locale, shown.length)})</span>
          </h2>
        </div>
        {brands.length > 1 && (
          <ul className="mt-6 flex flex-wrap gap-2" aria-label={cat("brand")}>
            {[{ key: null, name: t("allBrands"), count: cars.length }, ...brands].map((b) => {
              const active = (b.key ?? null) === brand;
              return (
                <li key={b.key ?? "all"}>
                  <Link
                    href={listHref(b.key)}
                    scroll={false}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm transition-colors",
                      active ? "border-ink-900 bg-ink-900 text-white" : "border-porcelain-300 bg-white hover:border-ink-900",
                    )}
                  >
                    {b.name}
                    <span className={active ? "text-steel-300" : "text-steel-400"}>{b.count}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {page.items.length ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {page.items.map((vehicle, i) => <VehicleCard key={vehicle.slug} vehicle={vehicle} priority={i < 4} />)}
          </div>
        ) : (
          <p className="mt-8 rounded-sm border border-porcelain-300 bg-white p-8 text-steel-500">{t("empty")}</p>
        )}
        {page.pageCount > 1 && (
          <nav aria-label={cat("pagination")} className="mt-10 flex flex-wrap gap-2">
            {Array.from({ length: page.pageCount }, (_, i) => i + 1).map((n) => (
              <Link key={n} href={listHref(brand, n)} scroll={false} aria-label={cat("page", { page: n })} aria-current={n === page.page ? "page" : undefined} className={`flex size-10 items-center justify-center rounded-xs border text-sm ${n === page.page ? "border-ink-900 bg-ink-900 text-white" : "border-porcelain-300 bg-white hover:border-ink-900"}`}>
                {n}
              </Link>
            ))}
          </nav>
        )}

        <aside className="mt-14 flex flex-col items-start justify-between gap-6 rounded-sm bg-ink-900 p-8 text-white md:flex-row md:items-center">
          <div>
            <h2 className="text-xl font-semibold">{t("ctaTitle")}</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-steel-300">{t("ctaBody")}</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <ButtonLink href={quote} variant="light">{t("quote")}</ButtonLink>
            {whatsapp && (
              <ButtonAnchor href={whatsapp} target="_blank" rel="noopener noreferrer" variant="outline-light">
                <WhatsAppIcon className="size-4 text-[#25d366]" />
                WhatsApp
              </ButtonAnchor>
            )}
          </div>
        </aside>
      </section>
      {own && <ContactDock store contact={own} />}
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: React.ReactNode; accent?: boolean }) {
  return (
    <div className="px-6 py-5 sm:px-8">
      <dt className="label-mono text-steel-500">{label}</dt>
      <dd className={cn("mt-1.5 text-2xl font-semibold tracking-tight", accent && "text-emerald-600")}>{value}</dd>
    </div>
  );
}

function Detail({ icon: Icon, label, value, highlight }: { icon: React.ComponentType<{ className?: string; "aria-hidden"?: "true" }>; label: string; value: React.ReactNode; highlight?: boolean }) {
  return (
    <div className="flex gap-3 py-4">
      <Icon aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0", highlight ? "text-emerald-600" : "text-signal-600")} />
      <div>
        <dt className="text-steel-500">{label}</dt>
        <dd className={cn("mt-0.5 font-medium", highlight && "text-emerald-700")}>{value}</dd>
      </div>
    </div>
  );
}
