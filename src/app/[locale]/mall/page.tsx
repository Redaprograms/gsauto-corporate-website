import { PackageSearch } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { CategoryIcon } from "@/components/commerce/CategoryIcon";
import { ProductCard } from "@/components/commerce/ProductCard";
import { ButtonLink } from "@/components/ui/Button";
import { PageHero } from "@/components/ui/PageHero";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import { getMallCategories, getProducts } from "@/lib/commerce";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { MALL_CATEGORIES, type MallCategory } from "@/types/commerce";

export async function generateMetadata({ params, searchParams }: PageProps<"/[locale]/mall">) {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "mall" });
  const { category } = await searchParams;
  return pageMetadata({ locale, path: "/mall", title: t("metaTitle"), description: t("metaDescription"), noindex: Boolean(category) });
}

export default async function MallPage({ params, searchParams }: PageProps<"/[locale]/mall">) {
  const { locale } = (await params) as { locale: Locale };
  const raw = (await searchParams).category;
  const category = typeof raw === "string" && (MALL_CATEGORIES as readonly string[]).includes(raw) ? (raw as MallCategory) : undefined;
  const t = await getTranslations({ locale, namespace: "mall" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const categories = getMallCategories();
  const all = getProducts();
  const products = getProducts(category);
  const count = (c: MallCategory) => all.filter((p) => p.category === c).length;

  return (
    <div className="bg-porcelain-100">
      <PageHero
        eyebrow={t("eyebrow")}
        title={t("title")}
        lead={t("lead")}
        image="/images/vehicles/byd-seagull/3.jpg"
        breadcrumbs={[{ label: nav("home"), href: "/" }, { label: nav("mall") }]}
      />

      <section className="container-site -mt-10 relative z-10">
        <ul className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3", categories.length > 6 ? "lg:grid-cols-4 xl:grid-cols-7" : "lg:grid-cols-6")}>
          {categories.map((c) => (
            <li key={c}>
              <Link
                href={category === c ? "/mall" : `/mall?category=${c}`}
                scroll={false}
                aria-current={category === c ? "true" : undefined}
                className={cn(
                  "group flex h-full flex-col gap-5 rounded-sm border p-5 shadow-lift transition-colors",
                  category === c ? "border-signal-600 bg-signal-600 text-white" : "border-porcelain-300 bg-white hover:border-ink-900",
                )}
              >
                <CategoryIcon category={c} className={cn("size-7", category === c ? "text-white" : "text-signal-600")} />
                <span>
                  <span className="block font-semibold leading-snug">{t(`categories.${c}.title`)}</span>
                  <span className={cn("mt-1 block text-xs", category === c ? "text-signal-100" : "text-steel-500")}>{t("productCount", { count: count(c) })}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="container-site py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-display-md font-semibold">{category ? t(`categories.${category}.title`) : t("allProducts")}</h2>
            <p className="mt-2 text-steel-500">{category ? t(`categories.${category}.body`) : t("allLead")}</p>
          </div>
          {category && <Link href="/mall" scroll={false} className="text-sm text-signal-600 hover:underline">{t("showAll")}</Link>}
        </div>
        {products.length > 0 ? (
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => <ProductCard key={p.sku} product={p} />)}
          </div>
        ) : (
          <div className="mt-8 flex flex-col items-start gap-6 rounded-sm border border-dashed border-porcelain-300 bg-white p-10 md:flex-row md:items-center md:justify-between">
            <div className="flex gap-5">
              <PackageSearch aria-hidden="true" strokeWidth={1.25} className="size-10 shrink-0 text-steel-400" />
              <div>
                <h3 className="text-xl font-semibold">{t("emptyTitle")}</h3>
                <p className="mt-2 max-w-xl text-steel-500">{t("emptyBody")}</p>
              </div>
            </div>
            <ButtonLink href={{ pathname: "/contact", query: { type: "parts" } }} className="shrink-0">{t("requestPart")}</ButtonLink>
          </div>
        )}
      </section>

      <section className="border-t border-porcelain-300 bg-white py-16">
        <div className="container-site grid gap-10 md:grid-cols-3">
          {(["sourcing", "wholesale", "shipping"] as const).map((key) => (
            <div key={key}>
              <p className="label-mono text-signal-600">{t(`points.${key}.label`)}</p>
              <h3 className="mt-4 text-xl font-semibold">{t(`points.${key}.title`)}</h3>
              <p className="mt-2 leading-7 text-steel-500">{t(`points.${key}.body`)}</p>
            </div>
          ))}
        </div>
        <div className="container-site mt-12">
          <ButtonLink href={{ pathname: "/contact", query: { type: "parts" } }}>{t("requestPart")}</ButtonLink>
        </div>
      </section>
    </div>
  );
}
