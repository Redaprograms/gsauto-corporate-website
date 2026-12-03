import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { NewsCard, newsDate } from "@/components/news/NewsCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { BackButton } from "@/components/ui/BackButton";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Gallery } from "@/components/vehicles/Gallery";
import { company } from "@/content/company";
import type { Locale } from "@/i18n/locales";
import { getNews, getNewsPost, inLocale, paragraphs } from "@/lib/commerce";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl, localizedPath } from "@/lib/site";

export function generateStaticParams() {
  return getNews().map((post) => ({ slug: post.slug }));
}

type Props = { params: Promise<{ locale: Locale; slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  const post = getNewsPost(slug);
  if (!post) return {};
  const image = post.images[0];
  return pageMetadata({
    locale,
    path: `/news/${slug}`,
    title: inLocale(post.title, locale),
    description: (inLocale(post.summary, locale) || inLocale(post.body, locale)).slice(0, 160),
    image: image ? { url: image.src, width: image.width, height: image.height, alt: image.alt } : undefined,
    type: "article",
    publishedTime: post.date,
  });
}

/** A news article: title, date, cover photo, text and the other photos. */
export default async function NewsArticlePage({ params }: Props) {
  const { locale, slug } = await params;
  const post = getNewsPost(slug);
  if (!post) notFound();
  const t = await getTranslations({ locale, namespace: "news" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const title = inLocale(post.title, locale);
  const summary = inLocale(post.summary, locale);
  const [cover, ...more] = post.images;
  const related = getNews().filter((p) => p.slug !== slug).slice(0, 3);

  return (
    <div className="bg-porcelain-100">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "NewsArticle",
            headline: title,
            datePublished: post.date,
            ...(cover ? { image: [absoluteUrl(cover.src)] } : {}),
            publisher: { "@type": "Organization", name: company.legalName },
            mainEntityOfPage: absoluteUrl(localizedPath(locale, `/news/${slug}`)),
          },
        ]}
      />
      <div className="border-b border-porcelain-300 bg-white">
        <div className="container-site flex items-center gap-5 py-4">
          <BackButton fallback="/news" className="shrink-0" />
          <span aria-hidden="true" className="h-4 w-px shrink-0 bg-porcelain-300" />
          <Breadcrumbs tone="light" items={[{ label: nav("home"), href: "/" }, { label: nav("news"), href: "/news" }, { label: title }]} />
        </div>
      </div>

      <article className="bg-white pb-16">
        <header className="container-site max-w-3xl pt-12">
          <p className="label-mono text-steel-500">
            <span className="text-signal-600">{t(`categories.${post.category}`)}</span> · {t("published")} <time dateTime={post.date}>{newsDate(locale, post.date)}</time>
          </p>
          <h1 className="font-semi-expanded mt-4 text-display-lg font-semibold tracking-tight" dir="auto">{title}</h1>
          {summary && <p className="mt-5 text-lg leading-8 text-steel-500" dir="auto">{summary}</p>}
        </header>
        {cover && (
          <div className="container-site mt-10 max-w-5xl">
            <div className="relative aspect-[16/9] overflow-hidden rounded-sm bg-porcelain-200">
              <Image src={cover.src} alt={cover.alt} fill priority sizes="(max-width: 1024px) 100vw, 1024px" className="object-cover" />
            </div>
          </div>
        )}
        <div className="container-site mt-10 max-w-3xl space-y-5 text-[1.0625rem] leading-8 text-ink-700">
          {paragraphs(inLocale(post.body, locale)).map((p, i) => (
            <p key={i} className="whitespace-pre-line" dir="auto">{p}</p>
          ))}
        </div>
        {more.length > 0 && (
          <div className="container-site mt-12 max-w-4xl">
            <Gallery images={more} />
          </div>
        )}
      </article>

      {related.length > 0 && (
        <section className="container-site py-14">
          <h2 className="text-2xl font-semibold">{t("related")}</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {related.map((p) => <NewsCard key={p.slug} post={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}
