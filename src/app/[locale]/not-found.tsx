import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function LocalNotFound() {
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: "notFound" });
  return (
    <main className="container-site flex min-h-[60vh] flex-col justify-center py-24">
      <p className="label-mono text-signal-600">404</p>
      <h1 className="mt-5 text-display-lg font-semibold">{t("title")}</h1>
      <p className="mt-4 max-w-lg text-steel-500">{t("body")}</p>
      <div className="mt-8 flex gap-6"><Link href="/" className="border-b border-ink-900 pb-1 font-medium">{t("home")}</Link><Link href="/vehicles" className="border-b border-ink-900 pb-1 font-medium">{t("catalog")}</Link></div>
    </main>
  );
}
