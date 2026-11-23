import { getTranslations } from "next-intl/server";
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
  return (
    <div className="bg-porcelain-100">
      <header className="border-b border-porcelain-300 bg-white py-16 lg:py-20"><div className="container-site"><p className="label-mono text-signal-600">{t("eyebrow")}</p><h1 className="mt-5 text-display-xl font-semibold">{t("title")}</h1><p className="mt-5 max-w-2xl text-lg text-steel-500">{t("lead")}</p></div></header>
      <div className="container-site py-section"><div className="border border-porcelain-300 bg-white p-10"><h2 className="text-2xl font-semibold">{t("empty")}</h2></div></div>
    </div>
  );
}
