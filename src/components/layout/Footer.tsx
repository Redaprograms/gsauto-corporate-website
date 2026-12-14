import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { MapLink } from "@/components/ui/MapLink";
import { getTranslations } from "next-intl/server";
import { WeChatIcon } from "@/components/ui/WeChatIcon";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { company } from "@/content/company";
import { Link } from "@/i18n/navigation";
import { whatsappLink } from "@/lib/whatsapp";
import { BUY_ITEMS, COMPANY_ITEMS } from "./nav-items";
import { Wordmark } from "./Wordmark";

/** Credit line at the very bottom of every page. */
const WEBSITE_AUTHOR = {
  name: "Mohamed Reda Abbassi",
  url: "https://www.linkedin.com/in/mohamedredaabbassi/",
};

export async function Footer() {
  const t = await getTranslations("footer");
  const nav = await getTranslations("nav");
  const tb = await getTranslations("topbar");
  const dock = await getTranslations("dock");
  const year = new Date().getFullYear();
  const { contact, address } = company;
  return (
    <footer className="relative overflow-hidden bg-ink-950 text-white print:hidden">
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 end-[-10%] size-[36rem] rounded-full bg-signal-600/10 blur-3xl" />
      <div className="container-site relative grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-12 lg:py-20">
        <div className="lg:col-span-4">
          <Link href="/" aria-label="GSAUTO"><Wordmark className="text-[1.6rem]" /></Link>
          <p className="mt-6 max-w-sm text-sm leading-7 text-steel-300">{t("tagline")}</p>
          <a
            href={whatsappLink(contact.whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-flex items-center gap-3 rounded-full border border-white/15 px-5 py-3 text-sm transition-colors hover:border-[#25D366] hover:text-[#25D366]"
          >
            <WhatsAppIcon className="size-4" />
            <span dir="ltr">{contact.whatsappDisplay}</span>
          </a>
        </div>
        <FooterColumn title={t("buy")} className="lg:col-span-2 lg:col-start-6">
          {[...BUY_ITEMS.slice(0, 1), { key: "stores", href: "/stores" } as const, ...BUY_ITEMS.slice(1)].map((item) => (
            <li key={item.key}><Link href={item.href} className="text-sm text-steel-200 transition-colors hover:text-white">{nav(item.key)}</Link></li>
          ))}
        </FooterColumn>
        <FooterColumn title={t("company")} className="lg:col-span-2">
          {COMPANY_ITEMS.map((item) => (
            <li key={item.key}><Link href={item.href} className="text-sm text-steel-200 transition-colors hover:text-white">{nav(item.key)}</Link></li>
          ))}
        </FooterColumn>
        <FooterColumn title={t("contact")} className="lg:col-span-3">
          <li className="flex gap-3 text-sm leading-6 text-steel-200"><MapPin aria-hidden="true" className="mt-1 size-4 shrink-0 text-signal-500" /><MapLink tone="dark">{`${address.street}, ${address.district}, ${address.city}, ${address.region}`}</MapLink></li>
          <li><a href={`tel:${contact.phone}`} className="flex gap-3 text-sm text-steel-200 hover:text-white"><Phone aria-hidden="true" className="size-4 shrink-0 text-signal-500" /><span dir="ltr">{contact.phoneDisplay}</span></a></li>
          <li><a href={`mailto:${contact.email}`} className="flex gap-3 break-all text-sm text-steel-200 hover:text-white"><Mail aria-hidden="true" className="size-4 shrink-0 text-signal-500" />{contact.email}</a></li>
          {contact.wechatId && (
            <li className="flex gap-3 text-sm text-steel-200"><WeChatIcon className="size-4 shrink-0 text-signal-500" /><span>{dock("wechat")}: <span dir="ltr" className="whitespace-nowrap">{contact.wechatId}</span></span></li>
          )}
          <li className="flex gap-3 text-sm text-steel-200"><Clock aria-hidden="true" className="size-4 shrink-0 text-signal-500" />{tb("hours")}</li>
        </FooterColumn>
      </div>
      <div className="relative border-t border-white/10">
        {/* pe-20: room for the floating contact buttons, which sit over the page's end edge. */}
        <div className="container-site flex flex-col gap-4 py-6 text-xs text-steel-400 max-[1600px]:pe-20 sm:flex-row sm:items-center sm:justify-between">
          <p>{t("rights", { year, company: company.legalName.replace(/\.$/, "") /* the message adds its own full stop */ })}</p>
          <div className="flex gap-6">
            <Link href="/privacy" className="hover:text-white">{t("privacy")}</Link>
            <Link href="/credits" className="hover:text-white">{t("imageCredits")}</Link>
          </div>
        </div>
      </div>
      <div className="relative border-t border-white/5">
        <p className="container-site py-4 text-xs text-steel-500 max-sm:pe-20 sm:text-center">
          <a href={WEBSITE_AUTHOR.url} target="_blank" rel="noopener" className="transition-colors hover:text-white">
            {t.rich("madeBy", {
              name: WEBSITE_AUTHOR.name,
              // <bdi>: a Latin name inside Arabic text keeps its own direction.
              author: (chunks) => <bdi className="font-medium text-steel-300">{chunks}</bdi>,
            })}
          </a>
        </p>
      </div>
    </footer>
  );
}

function FooterColumn({ title, className, children }: { title: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <p className="label-mono text-steel-400">{title}</p>
      <ul className="mt-6 space-y-3.5">{children}</ul>
    </div>
  );
}
