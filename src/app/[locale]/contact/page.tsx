import { Mail, MapPin, Phone } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { InquiryForm } from "@/components/inquiry/InquiryForm";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { company } from "@/content/company";
import type { Locale } from "@/i18n/locales";
import { pageMetadata } from "@/lib/seo";
import { whatsappLink } from "@/lib/whatsapp";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return pageMetadata({ locale, path: "/contact", title: t("metaTitle"), description: t("metaDescription") });
}

export default async function ContactPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  const param = (key: string) => (typeof query[key] === "string" ? query[key] : undefined);
  const preselected = param("vehicle") ?? "";
  // Set by /api/inquiry when the form was submitted without JavaScript.
  const outcome = { inquiry: param("inquiry"), ref: param("ref") };
  const t = await getTranslations({ locale, namespace: "contact" });
  return (
    <div className="bg-porcelain-100">
      <header className="border-b border-porcelain-300 bg-white py-16 lg:py-20">
        <div className="container-site"><p className="label-mono text-signal-600">{t("eyebrow")}</p><h1 className="mt-5 text-display-xl font-semibold">{t("title")}</h1><p className="mt-5 max-w-2xl text-lg leading-8 text-steel-500">{t("lead")}</p></div>
      </header>
      <div className="container-site grid gap-10 py-section lg:grid-cols-[0.65fr_1.35fr]">
        <aside>
          <h2 className="text-2xl font-semibold">{t("detailsTitle")}</h2>
          <dl className="mt-6 space-y-6">
            <div className="flex gap-4"><MapPin className="size-5 shrink-0 text-signal-600" /><div><dt className="font-medium">{t("address")}</dt><dd className="mt-1 text-sm leading-6 text-steel-500">{company.address.street}<br />{company.address.district}, {company.address.city}, {company.address.region}</dd></div></div>
            <div className="flex gap-4"><Phone className="size-5 shrink-0 text-signal-600" /><div><dt className="font-medium">{t("detailsTitle")}</dt><dd className="mt-1"><a className="text-sm hover:underline" href={`tel:${company.contact.phone}`}>{company.contact.phoneDisplay}</a></dd></div></div>
            <div className="flex gap-4"><Mail className="size-5 shrink-0 text-signal-600" /><div><dt className="font-medium">{t("detailsTitle")}</dt><dd className="mt-1"><a className="text-sm hover:underline" href={`mailto:${company.contact.email}`}>{company.contact.email}</a></dd></div></div>
            <div className="flex gap-4"><WhatsAppIcon className="size-5 shrink-0 text-signal-600" /><div><dt className="font-medium">WhatsApp</dt><dd className="mt-1"><a className="text-sm hover:underline" href={whatsappLink(company.contact.whatsapp)} target="_blank" rel="noreferrer">{company.contact.whatsappDisplay}</a></dd></div></div>
          </dl>
        </aside>
        <div><InquiryForm preselected={preselected} outcome={outcome} /></div>
      </div>
    </div>
  );
}
