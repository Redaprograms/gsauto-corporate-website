import { getTranslations } from "next-intl/server";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { ButtonLink } from "@/components/ui/Button";
import type { Locale } from "@/i18n/locales";
import { parseCatalogQuery, runCatalogQuery, toSearchString } from "@/lib/catalog";
import { pageMetadata } from "@/lib/seo";
import { getAllVehicles } from "@/lib/vehicles";
import { Link } from "@/i18n/navigation";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "catalog" });
  return pageMetadata({ locale, path: "/vehicles", title: t("metaTitle"), description: t("metaDescription") });
}

export default async function CatalogPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const raw = await searchParams;
  const query = parseCatalogQuery(raw);
  const page = runCatalogQuery(getAllVehicles(), query);
  const t = await getTranslations({ locale, namespace: "catalog" });
  const base = await getTranslations({ locale, namespace: "bodyTypes" });
  return (
    <div className="bg-porcelain-100">
      <header className="border-b border-porcelain-300 bg-white py-16 lg:py-20">
        <div className="container-site">
          <p className="label-mono text-signal-600">{t("eyebrow")}</p>
          <h1 className="mt-5 text-display-xl font-semibold">{t("title")}</h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-steel-500">{t("lead")}</p>
        </div>
      </header>
      <div className="container-site py-10">
        <form className="grid gap-3 border border-porcelain-300 bg-white p-4 sm:grid-cols-[1fr_180px_180px]">
          <label className="grid gap-2 text-sm font-medium">
            {t("searchLabel")}
            <input name="q" defaultValue={query.q} placeholder={t("searchPlaceholder")} className="h-11 border border-porcelain-300 px-4" />
          </label>
          <label className="grid gap-2 text-sm font-medium">
            {t("bodyType")}
            <select name="type" defaultValue={query.type[0] ?? ""} className="h-11 border border-porcelain-300 px-3">
              <option value="">{t("all")}</option>
              {["sedan","suv","mpv","van","pickup","hatchback","sports"].map((x) => <option key={x} value={x}>{base(x)}</option>)}
            </select>
          </label>
          <label className="grid gap-2 text-sm font-medium">
            {t("sort")}
            <select name="sort" defaultValue={query.sort} className="h-11 border border-porcelain-300 px-3">
              {["featured","name-asc","name-desc","brand","newest"].map((x) => <option key={x} value={x}>{t(`sortOptions.${x}`)}</option>)}
            </select>
          </label>
          <ButtonLink href="/vehicles" variant="text" size="sm" className="sm:col-start-3 w-fit">{t("clearAll")}</ButtonLink>
        </form>

        <p className="mt-8 text-sm text-steel-500">{t("showing", { from: page.from, to: page.to, total: page.total })}</p>
        {page.items.length ? (
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {page.items.map((vehicle) => <VehicleCard key={vehicle.slug} vehicle={vehicle} />)}
          </div>
        ) : (
          <div className="mt-5 border border-porcelain-300 bg-white p-10">
            <h2 className="text-2xl font-semibold">{t("emptyTitle")}</h2>
            <p className="mt-3 text-steel-500">{t("emptyBody")}</p>
            <ButtonLink href="/contact" className="mt-6">{t("emptyCta")}</ButtonLink>
          </div>
        )}
        {page.pageCount > 1 && (
          <nav aria-label={t("pagination")} className="mt-10 flex gap-2">
            {Array.from({ length: page.pageCount }, (_, i) => i + 1).map((n) => (
              <Link key={n} href={{ pathname: "/vehicles", query: { ...Object.fromEntries(new URLSearchParams(toSearchString({ ...query, page: n }))), page: String(n) } }} className={`flex size-10 items-center justify-center border ${n === page.page ? "bg-ink-900 text-white" : "border-porcelain-300 bg-white"}`} aria-current={n === page.page ? "page" : undefined}>{n}</Link>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}
