import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/locales";
import { company } from "@/content/company";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "privacy" });
  return pageMetadata({ locale, path: "/privacy", title: t("metaTitle"), description: t("metaDescription"), noindex: true });
}

export default async function PrivacyPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "privacy" });
  return (
    <div className="container-site py-section">
      <div className="mx-auto max-w-3xl">
        <p className="label-mono text-signal-600">{t("draftNotice")}</p>
        <h1 className="mt-5 text-display-lg font-semibold">{t("title")}</h1>
        {["who","what","why","where","retention","rights","cookies"].map((key) => (
          <section key={key} className="mt-10"><h2 className="text-xl font-semibold">{t(`sections.${key}.title`)}</h2><p className="mt-3 leading-8 text-steel-500">{key === "rights" ? t(`sections.${key}.body`, { email: company.contact.email }) : t(`sections.${key}.body`)}</p></section>
        ))}
      </div>
    </div>
  );
}
