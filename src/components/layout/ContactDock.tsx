"use client";

import { ArrowUp, Mail, Phone, X } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { WeChatIcon } from "@/components/ui/WeChatIcon";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { company } from "@/content/company";
import { cn } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";

function subscribeScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

/** Contacts the dock offers; a missing one is not shown. */
export interface DockContact {
  phone?: string | null;
  phoneDisplay?: string | null;
  email?: string | null;
  whatsapp?: string | null;
  wechatId?: string | null;
  wechatQr?: string | null;
}

/**
 * Floating contact buttons on the page edge, plus back-to-top after scrolling.
 * GSAUTO's contacts on every page; a store's page shows its own dock with the
 * store's contacts (`store`), which hides the site-wide one.
 */
export function ContactDock({ contact = company.contact, store = false }: { contact?: DockContact; store?: boolean }) {
  const t = useTranslations("dock");
  const scrolled = useSyncExternalStore(subscribeScroll, () => window.scrollY > 700, () => false);
  const [wechatOpen, setWechatOpen] = useState(false);
  const hasWechat = Boolean(contact.wechatQr || contact.wechatId);

  return (
    <div {...(store ? { "data-store-dock": "" } : { "data-site-dock": "" })} className="fixed bottom-5 end-4 z-40 flex flex-col items-end gap-2.5 sm:end-5 print:hidden">
      {hasWechat && wechatOpen && (
        <div role="dialog" aria-label={t("wechat")} className="mb-1 w-64 rounded-sm border border-porcelain-300 bg-white p-4 text-center shadow-lift">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">{t("wechat")}</p>
            <button type="button" onClick={() => setWechatOpen(false)} aria-label={t("close")} className="text-steel-500 hover:text-ink-900"><X className="size-4" /></button>
          </div>
          {contact.wechatQr && <Image src={contact.wechatQr} alt={t("wechatQr")} width={600} height={600} sizes="224px" className="mt-3 w-full" />}
          {contact.wechatId && (
            <p className="mt-2 text-xs leading-5 text-steel-500">
              {contact.wechatQr ? (store ? t("storeWechatHint") : t("wechatHint")) : t("storeWechatIdHint")}
              <br />
              <span className="whitespace-nowrap font-mono text-sm font-medium text-ink-900 select-all" dir="ltr">{contact.wechatId}</span>
            </p>
          )}
          {contact.wechatQr && <p className="mt-2 text-[0.6875rem] leading-4 text-steel-400 sm:hidden">{t("wechatPhoneHint")}</p>}
        </div>
      )}

      {(contact.phone || contact.email || hasWechat) && (
      <div className="flex flex-col overflow-hidden rounded-full border border-porcelain-300 bg-white/95 shadow-lift backdrop-blur">
        {contact.phone && (
          <DockLink href={`tel:${contact.phone}`} label={t("call")} detail={contact.phoneDisplay ?? contact.phone}>
            <Phone className="size-[1.1rem]" />
          </DockLink>
        )}
        {contact.email && (
          <DockLink href={`mailto:${contact.email}`} label={t("email")} detail={contact.email}>
            <Mail className="size-[1.1rem]" />
          </DockLink>
        )}
        {hasWechat && (
          <button type="button" onClick={() => setWechatOpen((o) => !o)} aria-expanded={wechatOpen} aria-label={t("wechat")} className="flex size-12 items-center justify-center text-ink-900 transition-colors hover:bg-porcelain-200">
            <WeChatIcon className="size-5 text-[#07c160]" />
          </button>
        )}
      </div>
      )}

      {contact.whatsapp && (
      <a
        href={whatsappLink(contact.whatsapp)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("whatsapp")}
        className="group relative flex size-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_10px_30px_-8px_rgb(37_211_102/0.7)] transition-transform hover:scale-105"
      >
        <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full bg-[#25D366] opacity-20 [animation-duration:2.4s]" />
        <WhatsAppIcon className="relative size-6" />
        <span className="pointer-events-none absolute end-full me-3 hidden whitespace-nowrap rounded-xs bg-ink-900 px-3 py-1.5 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 sm:block">
          {store ? t("storeWhatsappTip") : t("whatsappTip")}
        </span>
      </a>
      )}

      <button
        type="button"
        aria-label={t("backToTop")}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className={cn(
          "flex size-11 items-center justify-center rounded-full border border-porcelain-300 bg-white text-ink-900 shadow-lift transition-all hover:bg-porcelain-200",
          scrolled ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0",
        )}
        tabIndex={scrolled ? 0 : -1}
      >
        <ArrowUp aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}

function DockLink({ href, label, detail, children }: { href: string; label: string; detail: string; children: ReactNode }) {
  return (
    <a href={href} aria-label={`${label}: ${detail}`} className="group relative flex size-12 items-center justify-center text-ink-900 transition-colors hover:bg-porcelain-200">
      {children}
      <span className="pointer-events-none absolute end-full me-3 hidden whitespace-nowrap rounded-xs bg-ink-900 px-3 py-1.5 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 sm:block" dir="ltr">
        {detail}
      </span>
    </a>
  );
}
