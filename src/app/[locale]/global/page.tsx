import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/ui/Button";
import type { Locale } from "@/i18n/locales";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "global" });
  return pageMetadata({ locale, path: "/global", title: t("metaTitle"), description: t("metaDescription") });
}

export default async function GlobalPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "global" });
  const countries = ["JO","AE","SA","IL","IR","EG","DJ","ET","KE","GH","GM","KZ","UZ","TJ","AM","BY","MK","CO","CR"];
  return (
    <div className="bg-porcelain-100">
      <header className="border-b border-porcelain-300 bg-ink-900 py-16 text-white lg:py-20">
        <div className="container-site"><p className="label-mono text-signal-500">{t("eyebrow")}</p><h1 className="mt-5 max-w-4xl text-display-xl font-semibold">{t("title")}</h1><p className="mt-6 max-w-3xl text-lg leading-8 text-steel-300">{t("lead")}</p></div>
      </header>
      <section className="container-site py-section">
        <h2 className="text-display-md font-semibold">{t("boardTitle")}</h2>
        <p className="mt-3 text-sm text-steel-500">{t("boardNote")}</p>
        <div className="mt-8 grid gap-px border border-porcelain-300 bg-porcelain-300 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {countries.map((code) => <div key={code} className="flex items-center gap-3 bg-white p-5"><span className="label-mono text-signal-600">{code}</span><span>{t(`countries.${code}`)}</span></div>)}
        </div>
      </section>
      <section className="border-t border-porcelain-300 bg-white py-section">
        <div className="container-site">
          <h2 className="text-display-md font-semibold">{t("routesTitle")}</h2>
          <div className="mt-8 grid gap-px border border-porcelain-300 bg-porcelain-300 md:grid-cols-3">
            {["sea","land","multimodal"].map((route) => <article key={route} className="bg-porcelain-100 p-7"><h3 className="text-xl font-semibold">{t(`routes.${route}.title`)}</h3><p className="mt-3 leading-7 text-steel-500">{t(`routes.${route}.body`)}</p></article>)}
          </div>
          <ButtonLink href="/contact" className="mt-8">{t("ctaButton")}</ButtonLink>
        </div>
      </section>
    </div>
  );
}
