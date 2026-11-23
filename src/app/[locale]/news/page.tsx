import { getTranslations } from "next-intl/server";
import { PageHero } from "@/components/ui/PageHero";
import type { Locale } from "@/i18n/locales";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "news" });
  return pageMetadata({ locale, path: "/news", title: t("metaTitle"), description: t("metaDescription") });
}

export default async function NewsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "news" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  return (
    <div className="bg-porcelain-100">
      <PageHero eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} breadcrumbs={[{ label: nav("home"), href: "/" }, { label: nav("news") }]} />
      <div className="container-site py-section"><div className="border border-porcelain-300 bg-white p-10"><h2 className="text-2xl font-semibold">{t("empty")}</h2></div></div>
    </div>
  );
}
