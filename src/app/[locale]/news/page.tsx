import { Newspaper } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { NewsCard } from "@/components/news/NewsCard";
import { PageHero } from "@/components/ui/PageHero";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import { getNews } from "@/lib/commerce";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { NEWS_CATEGORIES, type NewsCategory } from "@/types/commerce";

export async function generateMetadata({ params, searchParams }: PageProps<"/[locale]/news">) {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "news" });
  const { category } = await searchParams;
  return pageMetadata({ locale, path: "/news", title: t("metaTitle"), description: t("metaDescription"), noindex: Boolean(category) });
}

/** News articles, newest first, with a filter by category. */
export default async function NewsPage({ params, searchParams }: PageProps<"/[locale]/news">) {
  const { locale } = (await params) as { locale: Locale };
  const raw = (await searchParams).category;
  const category = typeof raw === "string" && (NEWS_CATEGORIES as readonly string[]).includes(raw) ? (raw as NewsCategory) : undefined;
  const t = await getTranslations({ locale, namespace: "news" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const all = getNews();
  const posts = getNews(category);
  const used = NEWS_CATEGORIES.filter((c) => all.some((p) => p.category === c));

  return (
    <div className="bg-porcelain-100">
      <PageHero eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} breadcrumbs={[{ label: nav("home"), href: "/" }, { label: nav("news") }]} />
      <div className="container-site py-section">
        {used.length > 1 && (
          <nav aria-label={t("eyebrow")} className="mb-8 flex flex-wrap gap-2">
            {[undefined, ...used].map((c) => (
              <Link
                key={c ?? "all"}
                href={c ? `/news?category=${c}` : "/news"}
                scroll={false}
                aria-current={category === c ? "true" : undefined}
                className={cn("rounded-full border px-4 py-2 text-sm", category === c ? "border-ink-900 bg-ink-900 text-white" : "border-porcelain-300 bg-white hover:border-ink-900")}
              >
                {t(`categories.${c ?? "all"}`)}
              </Link>
            ))}
          </nav>
        )}
        {posts.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post, i) => <NewsCard key={post.slug} post={post} large={i === 0 && !category && posts.length > 2} />)}
          </div>
        ) : (
          <div className="flex items-center gap-5 rounded-sm border border-dashed border-porcelain-300 bg-white p-10">
            <Newspaper aria-hidden="true" strokeWidth={1.25} className="size-10 shrink-0 text-steel-400" />
            <h2 className="text-xl font-semibold">{all.length ? t("empty") : t("noneYet")}</h2>
          </div>
        )}
      </div>
    </div>
  );
}
