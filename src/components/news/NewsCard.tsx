import { Newspaper } from "lucide-react";
import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { inLocale } from "@/lib/commerce";
import { numberLocale } from "@/lib/currency";
import type { NewsPost } from "@/types/commerce";

export function newsDate(locale: string, date: string): string {
  return new Intl.DateTimeFormat(numberLocale(locale), { dateStyle: "long", timeZone: "UTC" }).format(Date.parse(`${date}T00:00:00Z`));
}

/** A news article in a list: cover, date, category, title and summary. */
export async function NewsCard({ post, large = false }: { post: NewsPost; large?: boolean }) {
  const t = await getTranslations("news");
  const locale = await getLocale();
  const image = post.images[0];
  const title = inLocale(post.title, locale);
  return (
    <article className={`group relative flex flex-col overflow-hidden rounded-sm border border-porcelain-300 bg-white transition-shadow hover:shadow-lift ${large ? "md:col-span-2 md:flex-row" : ""}`}>
      <div className={`relative overflow-hidden bg-porcelain-200 ${large ? "aspect-[16/10] md:aspect-auto md:w-3/5" : "aspect-[16/10]"}`}>
        {image ? (
          <Image src={image.src} alt={image.alt} fill sizes={large ? "(max-width: 768px) 100vw, 60vw" : "(max-width: 768px) 100vw, 33vw"} className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
        ) : (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-porcelain-200 to-porcelain-300">
            <Newspaper aria-hidden="true" strokeWidth={1} className="size-16 text-steel-400" />
          </div>
        )}
      </div>
      <div className={`flex flex-1 flex-col p-6 ${large ? "md:justify-center md:p-10" : ""}`}>
        <p className="label-mono text-steel-500">
          <span className="text-signal-600">{t(`categories.${post.category}`)}</span> · <time dateTime={post.date}>{newsDate(locale, post.date)}</time>
        </p>
        <h3 className={`mt-3 font-semibold leading-snug tracking-tight ${large ? "text-2xl md:text-3xl" : "text-xl"}`}>
          <Link href={`/news/${post.slug}`} className="after:absolute after:inset-0">{title}</Link>
        </h3>
        {post.summary && <p className={`mt-3 leading-7 text-steel-500 ${large ? "" : "line-clamp-3 text-sm leading-6"}`}>{inLocale(post.summary, locale)}</p>}
        <p className="mt-5 text-sm font-medium text-signal-600 group-hover:underline">{t("readMore")}</p>
      </div>
    </article>
  );
}
