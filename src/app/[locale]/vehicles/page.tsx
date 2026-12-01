import { SlidersHorizontal, X } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/ui/Button";
import { CatalogTabs } from "@/components/stores/CatalogTabs";
import { PageHero } from "@/components/ui/PageHero";
import { FilterForm } from "@/components/vehicles/FilterForm";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import { facetCounts, hasActiveFilters, MILEAGE_STEPS, parseCatalogQuery, runCatalogQuery, SORT_KEYS, toSearchString, type CatalogQuery } from "@/lib/catalog";
import { formatMoney } from "@/lib/currency";
import { formatNumber } from "@/lib/utils";
import { pageMetadata } from "@/lib/seo";
import { getAllVehicles, getBrands } from "@/lib/vehicles";
import { BODY_TYPES, CONDITIONS, POWERTRAINS } from "@/types/vehicle";

export async function generateMetadata({ params, searchParams }: PageProps<"/[locale]/vehicles">) {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "catalog" });
  // Filtered views are not separate pages for search engines.
  const filtered = hasActiveFilters(parseCatalogQuery(await searchParams));
  return pageMetadata({ locale, path: "/vehicles", title: t("metaTitle"), description: t("metaDescription"), noindex: filtered });
}

const PRICE_STEPS = [3000, 5000, 7500, 10000, 15000, 20000, 30000, 50000];

export default async function CatalogPage({ params, searchParams }: PageProps<"/[locale]/vehicles">) {
  const { locale } = (await params) as { locale: Locale };
  const query = parseCatalogQuery(await searchParams);
  const vehicles = getAllVehicles();
  const page = runCatalogQuery(vehicles, query);
  const facets = facetCounts(vehicles, query);
  const brands = getBrands(locale);
  const t = await getTranslations({ locale, namespace: "catalog" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const bt = await getTranslations({ locale, namespace: "bodyTypes" });
  const pt = await getTranslations({ locale, namespace: "powertrains" });
  const sl = await getTranslations({ locale, namespace: "stock" });
  const kmLabel = (km: number) => sl("km", { km: formatNumber(locale, km) });
  const active = hasActiveFilters(query);
  const href = (q: Partial<CatalogQuery>) => {
    const qs = toSearchString({ ...query, page: 1, ...q });
    return qs ? `/vehicles?${qs}` : "/vehicles";
  };
  const chips: { label: string; href: string }[] = [
    ...(query.q ? [{ label: `“${query.q}”`, href: href({ q: "" }) }] : []),
    ...query.brand.map((b) => ({ label: brands.find((x) => x.key === b)?.name ?? b, href: href({ brand: query.brand.filter((x) => x !== b) }) })),
    ...query.type.map((ty) => ({ label: bt(ty), href: href({ type: query.type.filter((x) => x !== ty) }) })),
    ...query.power.map((p) => ({ label: pt(p), href: href({ power: query.power.filter((x) => x !== p) }) })),
    ...query.cond.map((c) => ({ label: sl(`condition.${c}`), href: href({ cond: query.cond.filter((x) => x !== c) }) })),
    ...(query.km != null ? [{ label: `≤ ${kmLabel(query.km)}`, href: href({ km: null }) }] : []),
    ...(query.min != null ? [{ label: `≥ ${formatMoney(locale, query.min, "USD")}`, href: href({ min: null }) }] : []),
    ...(query.max != null ? [{ label: `≤ ${formatMoney(locale, query.max, "USD")}`, href: href({ max: null }) }] : []),
  ];

  const filters = (id: string) => (
    <FilterForm action={`/${locale}/vehicles`} className="space-y-8 data-[pending]:opacity-70">
      <div>
        <label htmlFor={`${id}-q`} className="label-mono text-steel-500">{t("searchLabel")}</label>
        <input id={`${id}-q`} name="q" type="search" defaultValue={query.q} placeholder={t("searchPlaceholder")} className="mt-3 h-11 w-full rounded-xs border border-porcelain-300 bg-white px-3 text-sm outline-none focus:border-ink-900" />
      </div>
      <Facet title={sl("labels.condition")}>
        {CONDITIONS.map((c) => (
          <Check key={c} name="cond" value={c} checked={query.cond.includes(c)} label={sl(`condition.${c}`)} count={facets.cond[c] ?? 0} />
        ))}
      </Facet>
      <Facet title={sl("labels.mileage")}>
        <label className="grid gap-1 text-xs text-steel-500">
          {t("mileageMax")}
          <select name="km" defaultValue={query.km ?? ""} className="h-10 rounded-xs border border-porcelain-300 bg-white px-2 text-sm text-ink-900">
            <option value="">{t("any")}</option>
            {(query.km != null && !MILEAGE_STEPS.includes(query.km) ? [...MILEAGE_STEPS, query.km].sort((a, b) => a - b) : MILEAGE_STEPS).map((km) => (
              <option key={km} value={km}>{`≤ ${kmLabel(km)}`}</option>
            ))}
          </select>
        </label>
      </Facet>
      <Facet title={t("brand")}>
        <div className="max-h-72 space-y-1 overflow-y-auto pe-1">
          {brands.map((b) => (
            <Check key={b.key} name="brand" value={b.key} checked={query.brand.includes(b.key)} label={b.name} count={facets.brand[b.key] ?? 0} />
          ))}
        </div>
      </Facet>
      <Facet title={t("bodyType")}>
        {BODY_TYPES.filter((ty) => (facets.type[ty] ?? 0) > 0 || query.type.includes(ty)).map((ty) => (
          <Check key={ty} name="type" value={ty} checked={query.type.includes(ty)} label={bt(ty)} count={facets.type[ty] ?? 0} />
        ))}
      </Facet>
      <Facet title={t("powertrain")}>
        {POWERTRAINS.filter((p) => (facets.power[p] ?? 0) > 0 || query.power.includes(p)).map((p) => (
          <Check key={p} name="power" value={p} checked={query.power.includes(p)} label={pt(p)} count={facets.power[p] ?? 0} />
        ))}
      </Facet>
      <Facet title={t("price")}>
        <div className="grid grid-cols-2 gap-2">
          <PriceSelect name="min" label={t("priceMin")} value={query.min} any={t("any")} locale={locale} />
          <PriceSelect name="max" label={t("priceMax")} value={query.max} any={t("any")} locale={locale} />
        </div>
        <p className="mt-2 text-xs text-steel-500">{t("priceNote")}</p>
      </Facet>
      <input type="hidden" name="sort" value={query.sort === "featured" ? "" : query.sort} />
      <button type="submit" className="h-11 w-full rounded-xs bg-ink-900 text-sm font-medium text-white hover:bg-ink-700">{t("apply")}</button>
    </FilterForm>
  );

  return (
    <div className="bg-porcelain-100">
      <PageHero
        eyebrow={t("eyebrow")}
        title={t("title")}
        lead={t("lead")}
        image="/images/site/yard-top-down.webp"
        breadcrumbs={[{ label: nav("home"), href: "/" }, { label: nav("vehicles") }]}
      />

      <CatalogTabs active="vehicles" />
      <div className="container-site grid grid-cols-1 gap-10 py-10 lg:grid-cols-[17rem_minmax(0,1fr)] lg:py-14">
        {/* Filters: sidebar on desktop, collapsible on mobile */}
        <aside className="hidden lg:block">
          <div className="sticky top-32">{filters("desktop")}</div>
        </aside>
        <details className="group rounded-sm border border-porcelain-300 bg-white lg:hidden">
          <summary className="flex cursor-pointer items-center justify-between px-4 py-3.5 font-medium">
            <span className="flex items-center gap-2"><SlidersHorizontal aria-hidden="true" className="size-4" />{t("filters")}</span>
            <span className="text-sm text-steel-500 group-open:hidden">{t("showFilters")}</span>
            <span className="hidden text-sm text-steel-500 group-open:inline">{t("hideFilters")}</span>
          </summary>
          <div className="border-t border-porcelain-300 p-4">{filters("mobile")}</div>
        </details>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-porcelain-300 pb-5">
            <p className="text-sm text-steel-500">
              <span className="font-semibold text-ink-900">{t("results", { count: page.total })}</span>
              {page.total > 0 && <> · {t("showing", { from: page.from, to: page.to, total: page.total })}</>}
            </p>
            <FilterForm action={`/${locale}/vehicles`} className="flex items-center gap-3">
              {Object.entries({ q: query.q, brand: query.brand.join(","), type: query.type.join(","), power: query.power.join(","), cond: query.cond.join(","), km: query.km ?? "", min: query.min ?? "", max: query.max ?? "" }).map(([k, v]) =>
                v ? <input key={k} type="hidden" name={k} value={String(v)} /> : null,
              )}
              <label htmlFor="catalog-sort" className="text-sm text-steel-500">{t("sort")}</label>
              <select id="catalog-sort" name="sort" defaultValue={query.sort} className="h-10 rounded-xs border border-porcelain-300 bg-white px-3 text-sm">
                {SORT_KEYS.map((x) => <option key={x} value={x}>{t(`sortOptions.${x}`)}</option>)}
              </select>
              <noscript><button type="submit" className="h-10 border border-porcelain-300 px-3 text-sm">{t("apply")}</button></noscript>
            </FilterForm>
          </div>

          {chips.length > 0 && (
            <ul className="mt-5 flex flex-wrap items-center gap-2">
              {chips.map((chip) => (
                <li key={chip.label}>
                  <Link href={chip.href} scroll={false} className="flex items-center gap-1.5 rounded-full border border-ink-900/15 bg-white py-1.5 pe-2.5 ps-3.5 text-sm hover:border-ink-900" aria-label={t("removeFilter", { filter: chip.label })}>
                    {chip.label}
                    <X aria-hidden="true" className="size-3.5 text-steel-500" />
                  </Link>
                </li>
              ))}
              <li><Link href="/vehicles" scroll={false} className="px-2 text-sm text-signal-600 hover:underline">{t("clearAll")}</Link></li>
            </ul>
          )}

          {page.items.length ? (
            <div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {page.items.map((vehicle, i) => <VehicleCard key={vehicle.slug} vehicle={vehicle} priority={i < 3} />)}
            </div>
          ) : (
            <div className="mt-7 rounded-sm border border-porcelain-300 bg-white p-10">
              <h2 className="text-2xl font-semibold">{t("emptyTitle")}</h2>
              <p className="mt-3 max-w-xl text-steel-500">{t("emptyBody")}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                {active && <ButtonLink href="/vehicles" variant="outline">{t("clearAll")}</ButtonLink>}
                <ButtonLink href="/contact">{t("emptyCta")}</ButtonLink>
              </div>
            </div>
          )}

          {page.pageCount > 1 && (
            <nav aria-label={t("pagination")} className="mt-10 flex flex-wrap gap-2">
              {Array.from({ length: page.pageCount }, (_, i) => i + 1).map((n) => {
                const qs = toSearchString({ ...query, page: n });
                return (
                  <Link key={n} href={qs ? `/vehicles?${qs}` : "/vehicles"} aria-label={t("page", { page: n })} aria-current={n === page.page ? "page" : undefined} className={`flex size-10 items-center justify-center rounded-xs border text-sm ${n === page.page ? "border-ink-900 bg-ink-900 text-white" : "border-porcelain-300 bg-white hover:border-ink-900"}`}>
                    {n}
                  </Link>
                );
              })}
            </nav>
          )}

          <aside className="mt-14 flex flex-col items-start justify-between gap-6 rounded-sm bg-ink-900 p-8 text-white md:flex-row md:items-center">
            <div>
              <h2 className="text-xl font-semibold">{t("notListedTitle")}</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-steel-300">{t("notListedBody")}</p>
            </div>
            <ButtonLink href="/contact" variant="light" className="shrink-0">{t("notListedCta")}</ButtonLink>
          </aside>
        </div>
      </div>
    </div>
  );
}

function Facet({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="label-mono text-steel-500">{title}</legend>
      <div className="mt-3 space-y-1">{children}</div>
    </fieldset>
  );
}

function Check({ name, value, checked, label, count }: { name: string; value: string; checked: boolean; label: string; count: number }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-xs px-1 py-1.5 text-sm hover:bg-white">
      <input type="checkbox" name={name} value={value} defaultChecked={checked} className="size-4 accent-signal-600" />
      <span className="flex-1">{label}</span>
      <span className="font-mono text-xs text-steel-400">{count}</span>
    </label>
  );
}

function PriceSelect({ name, label, value, any, locale }: { name: string; label: string; value: number | null; any: string; locale: string }) {
  const steps = value != null && !PRICE_STEPS.includes(value) ? [...PRICE_STEPS, value].sort((a, b) => a - b) : PRICE_STEPS;
  return (
    <label className="grid gap-1 text-xs text-steel-500">
      {label}
      <select name={name} defaultValue={value ?? ""} className="h-10 rounded-xs border border-porcelain-300 bg-white px-2 text-sm text-ink-900">
        <option value="">{any}</option>
        {steps.map((s) => <option key={s} value={s}>{formatMoney(locale, s, "USD")}</option>)}
      </select>
    </label>
  );
}
