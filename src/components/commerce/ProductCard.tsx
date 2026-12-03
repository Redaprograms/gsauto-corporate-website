import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Price } from "@/components/currency/Price";
import { Link } from "@/i18n/navigation";
import { inLocale } from "@/lib/commerce";
import type { MallProduct } from "@/types/commerce";
import { CategoryIcon } from "./CategoryIcon";

export async function ProductCard({ product }: { product: MallProduct }) {
  const t = await getTranslations("mall");
  const locale = await getLocale();
  const image = product.images[0];
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-sm border border-porcelain-300 bg-white transition-shadow hover:shadow-lift">
      <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-gradient-to-br from-porcelain-100 to-porcelain-200">
        {image ? (
          <Image src={image.src} alt={image.alt} fill sizes="(max-width: 768px) 50vw, 25vw" className="object-contain p-4 transition-transform duration-500 group-hover:scale-[1.03]" />
        ) : (
          <CategoryIcon category={product.category} className="size-14 text-steel-400 transition-transform duration-500 group-hover:scale-110" />
        )}
        {product.sample && <span className="label-mono absolute start-3 top-3 rounded-xs bg-signal-100 px-2 py-1 text-signal-700">{t("sample")}</span>}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="label-mono text-steel-500">{t(`categories.${product.category}.title`)}</p>
        <h3 className="mt-2 font-semibold leading-snug">
          <Link href={`/mall/${product.sku}`} className="after:absolute after:inset-0">
            {inLocale(product.name, locale)}
          </Link>
        </h3>
        {product.fits && <p className="mt-1.5 text-xs leading-5 text-steel-500">{t("fits", { models: product.fits })}</p>}
        <div aria-hidden="true" className="min-h-4 flex-1" />
        <div className="flex items-end justify-between gap-2 border-t border-porcelain-300 pt-3">
          <Price amount={product.price} size="sm" />
          {product.moq && <span className="label-mono text-steel-500">{t("moq", { count: product.moq })}</span>}
        </div>
      </div>
    </article>
  );
}
