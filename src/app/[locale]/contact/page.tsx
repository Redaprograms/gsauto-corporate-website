import { Mail, MapPin, Phone } from "lucide-react";
import { MapLink } from "@/components/ui/MapLink";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { PageHero } from "@/components/ui/PageHero";
import { InquiryForm, type InquiryPreset } from "@/components/inquiry/InquiryForm";
import { INQUIRY_TYPES, type InquiryType } from "@/lib/inquiry/schema";
import { WeChatIcon } from "@/components/ui/WeChatIcon";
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
  const type = param("type");
  const preset: InquiryPreset = {
    inquiryType: type && (INQUIRY_TYPES as readonly string[]).includes(type) ? (type as InquiryType) : undefined,
    subject: param("vehicle")?.slice(0, 160),
    lotId: param("lot")?.match(/^[A-Za-z0-9-]{1,40}$/)?.[0],
    productSku: param("sku")?.match(/^[A-Za-z0-9-]{1,40}$/)?.[0],
  };
  // Set by /api/inquiry when the form was submitted without JavaScript.
  const outcome = { inquiry: param("inquiry"), ref: param("ref") };
  const t = await getTranslations({ locale, namespace: "contact" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const tb = await getTranslations({ locale, namespace: "topbar" });
  const dock = await getTranslations({ locale, namespace: "dock" });
  const { wechatId, wechatQr } = company.contact;
  return (
    <div className="bg-porcelain-100">
      <PageHero eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} breadcrumbs={[{ label: nav("home"), href: "/" }, { label: nav("contact") }]} />
      <div className="container-site grid gap-10 py-section lg:grid-cols-[0.65fr_1.35fr]">
        <aside>
          <h2 className="text-2xl font-semibold">{t("detailsTitle")}</h2>
          <dl className="mt-6 space-y-6">
            <div className="flex gap-4"><MapPin className="size-5 shrink-0 text-signal-600" /><div><dt className="font-medium">{t("address")}</dt><dd className="mt-1 text-sm leading-6 text-steel-500"><MapLink>{`${company.address.street}, ${company.address.district}, ${company.address.city}, ${company.address.region}`}</MapLink></dd></div></div>
            <div className="flex gap-4"><Phone className="size-5 shrink-0 text-signal-600" /><div><dt className="font-medium">{tb("phone")}</dt><dd className="mt-1"><a className="text-sm hover:underline" dir="ltr" href={`tel:${company.contact.phone}`}>{company.contact.phoneDisplay}</a></dd></div></div>
            <div className="flex gap-4"><Mail className="size-5 shrink-0 text-signal-600" /><div><dt className="font-medium">{tb("email")}</dt><dd className="mt-1"><a className="text-sm hover:underline" href={`mailto:${company.contact.email}`}>{company.contact.email}</a></dd></div></div>
            <div className="flex gap-4"><WhatsAppIcon className="size-5 shrink-0 text-signal-600" /><div><dt className="font-medium">WhatsApp</dt><dd className="mt-1"><a className="text-sm hover:underline" dir="ltr" href={whatsappLink(company.contact.whatsapp)} target="_blank" rel="noreferrer">{company.contact.whatsappDisplay}</a></dd></div></div>
            {wechatId && (
              <div className="flex gap-4"><WeChatIcon className="size-5 shrink-0 text-signal-600" /><div><dt className="font-medium">{dock("wechat")}</dt><dd className="mt-1 text-sm select-all" dir="ltr">{wechatId}</dd></div></div>
            )}
          </dl>
          {wechatQr && (
            <section aria-labelledby="wechat-title" className="mt-8 flex flex-col items-center rounded-sm border border-porcelain-300 bg-white px-6 py-8 text-center">
              <h3 id="wechat-title" className="flex items-center gap-2 font-semibold">
                <WeChatIcon className="size-5 text-[#07c160]" />
                {dock("wechatAdd")}
              </h3>
              <Image src={wechatQr} alt={dock("wechatQr")} width={600} height={600} sizes="200px" className="mt-5 size-[200px]" />
              <p className="mt-4 text-sm text-steel-500">{dock("wechatScan")}</p>
              <p className="mt-2 max-w-[260px] text-xs leading-5 text-steel-500 lg:hidden">{dock("wechatPhoneHint")}</p>
            </section>
          )}
        </aside>
        <div><InquiryForm preset={preset} outcome={outcome} /></div>
      </div>
    </div>
  );
}
