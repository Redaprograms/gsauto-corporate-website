import { PackageSearch } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { CategoryIcon } from "@/components/commerce/CategoryIcon";
import { ProductCard } from "@/components/commerce/ProductCard";
import { Price } from "@/components/currency/Price";
import { BackButton } from "@/components/ui/BackButton";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { Gallery } from "@/components/vehicles/Gallery";
import { company } from "@/content/company";
import type { Locale } from "@/i18n/locales";
import { getProduct, getProducts, inLocale, paragraphs } from "@/lib/commerce";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl, localizedPath } from "@/lib/site";
import { formatNumber } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";

export function generateStaticParams() {
  return getProducts().map((p) => ({ sku: p.sku }));
}

type Props = { params: Promise<{ locale: Locale; sku: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale, sku } = await params;
  const product = getProduct(sku);
  if (!product) return {};
  const t = await getTranslations({ locale, namespace: "mall" });
  const image = product.images[0];
  return pageMetadata({
    locale,
    path: `/mall/${sku}`,
    title: inLocale(product.name, locale),
    description: inLocale(product.description, locale).slice(0, 160) || t(`categories.${product.category}.body`),
    image: image ? { url: image.src, width: image.width, height: image.height, alt: image.alt } : undefined,
    noindex: Boolean(product.sample),
  });
}

/** A mall product: photos, price, details and how to order it. */
export default async function ProductPage({ params }: Props) {
  const { locale, sku } = await params;
  const product = getProduct(sku);
  if (!product) notFound();
  const t = await getTranslations({ locale, namespace: "mall" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const name = inLocale(product.name, locale);
  const description = paragraphs(inLocale(product.description, locale));
  const url = absoluteUrl(localizedPath(locale, `/mall/${sku}`));
  const others = getProducts(product.category).filter((p) => p.sku !== sku).slice(0, 4);
  const facts = [
    { label: t("productNo"), value: product.sku },
    product.partNumber ? { label: t("partNumber"), value: product.partNumber } : null,
    product.brand ? { label: t("brand"), value: product.brand } : null,
    product.fits ? { label: t("fitsLabel"), value: product.fits } : null,
    product.moq ? { label: t("minimumOrder"), value: formatNumber(locale, product.moq) } : null,
  ].filter((f): f is { label: string; value: string } => Boolean(f));

  return (
    <div className="bg-porcelain-100">
      <div className="border-b border-porcelain-300 bg-white">
        <div className="container-site flex items-center gap-5 py-4">
          <BackButton fallback="/mall" className="shrink-0" />
          <span aria-hidden="true" className="h-4 w-px shrink-0 bg-porcelain-300" />
          <Breadcrumbs tone="light" items={[{ label: nav("home"), href: "/" }, { label: nav("mall"), href: "/mall" }, { label: name }]} />
        </div>
      </div>

      <div className="container-site grid gap-10 py-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:py-14">
        {product.images.length ? (
          <Gallery images={product.images} />
        ) : (
          <div className="flex aspect-[4/3] flex-col items-center justify-center gap-4 rounded-sm bg-gradient-to-br from-porcelain-200 to-porcelain-300 p-8 text-center text-steel-500">
            <CategoryIcon category={product.category} className="size-24 text-steel-400" />
            <p className="font-medium text-ink-900">{t("noImage")}</p>
          </div>
        )}

        <aside className="h-fit lg:sticky lg:top-32">
          <div className="rounded-sm border border-porcelain-300 bg-white p-7 shadow-lift">
            <p className="label-mono text-signal-600">{t(`categories.${product.category}.title`)}</p>
            <h1 className="font-semi-expanded mt-3 text-display-md font-semibold tracking-tight">{name}</h1>
            {product.sample && <p className="label-mono mt-3 inline-block rounded-xs bg-signal-100 px-2 py-1 text-signal-700">{t("sample")}</p>}
            <div className="mt-6 border-y border-porcelain-300 py-5">
              <p className="label-mono text-steel-500">{t("unitPrice")}</p>
              <Price amount={product.price} size="lg" note className="mt-2" />
            </div>
            <dl className="mt-5 divide-y divide-porcelain-200 text-sm">
              {facts.map((f) => (
                <div key={f.label} className="flex justify-between gap-6 py-2.5">
                  <dt className="text-steel-500">{f.label}</dt>
                  <dd className="text-end font-medium" dir="auto">{f.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 grid gap-3">
              <ButtonLink href={{ pathname: "/contact", query: { type: "parts", sku: product.sku, vehicle: name } }}>{t("askProduct")}</ButtonLink>
              <ButtonAnchor href={whatsappLink(company.contact.whatsapp, t("askProductMessage", { product: name, sku: product.sku, url }))} target="_blank" rel="noreferrer" variant="outline">
                <WhatsAppIcon className="size-4" /> WhatsApp
              </ButtonAnchor>
            </div>
            <p className="mt-4 text-xs leading-5 text-steel-500">{t("allLead")}</p>
          </div>
        </aside>
      </div>

      {description.length > 0 && (
        <section className="border-t border-porcelain-300 bg-white py-14">
          <div className="container-site max-w-3xl">
            <h2 className="text-2xl font-semibold">{t("description")}</h2>
            <div className="mt-5 space-y-4 leading-7 text-ink-700">
              {description.map((p, i) => (
                <p key={i} className="whitespace-pre-line" dir="auto">{p}</p>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="container-site py-14">
        {others.length > 0 ? (
          <>
            <h2 className="text-2xl font-semibold">{t("related")}</h2>
            <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {others.map((p) => <ProductCard key={p.sku} product={p} />)}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-start gap-6 rounded-sm border border-dashed border-porcelain-300 bg-white p-8 md:flex-row md:items-center md:justify-between">
            <div className="flex gap-5">
              <PackageSearch aria-hidden="true" strokeWidth={1.25} className="size-10 shrink-0 text-steel-400" />
              <p className="max-w-xl text-steel-500">{t("emptyBody")}</p>
            </div>
            <ButtonLink href="/mall" variant="outline" className="shrink-0">{t("showAll")}</ButtonLink>
          </div>
        )}
      </section>
    </div>
  );
}
