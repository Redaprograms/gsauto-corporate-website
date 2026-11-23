"use client";

import { Mail, Phone, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { company } from "@/content/company";
import { Link, usePathname } from "@/i18n/navigation";
import { whatsappLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { CurrencySwitcher } from "@/components/currency/CurrencySwitcher";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { NAV_ITEMS } from "./nav-items";

/** Full-screen mobile navigation dialog with focus management and Escape to close. */
export function MobileMenu() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  // Close when the route changes (a link was followed).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel?.querySelector<HTMLElement>("a, button")?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close();
      if (e.key !== "Tab" || !panel) return;
      // Keep focus inside the dialog.
      const focusables = [...panel.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")];
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={t("openMenu")}
        className="-me-2 flex h-11 items-center gap-3 px-2 text-white xl:hidden"
      >
        <span className="label-mono">{t("menu")}</span>
        <span aria-hidden="true" className="flex w-5 flex-col gap-[5px]">
          <span className="h-px w-full bg-current" />
          <span className="h-px w-full bg-current" />
        </span>
      </button>

      {/* Rendered into <body>: the header's backdrop blur would otherwise make
          it the containing block for this fixed panel and clip it to the bar. */}
      {open &&
        createPortal(
      <div
        id="mobile-menu"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={t("menu")}
        className="fixed inset-0 z-[60] overflow-y-auto bg-ink-950 text-white xl:hidden"
      >
        <div className="container-site flex min-h-full flex-col pt-[max(env(safe-area-inset-top),0.75rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)]">
          <div className="flex h-16 items-center justify-between">
            <Link href="/" aria-label={`GSAUTO — ${t("home")}`} className="text-white">
              <span className="font-expanded text-lg font-bold tracking-[0.06em]">GSAUTO</span>
            </Link>
            <button
              type="button"
              onClick={close}
              aria-label={t("closeMenu")}
              className="-me-2 flex size-11 items-center justify-center"
            >
              <X aria-hidden="true" className="size-6" strokeWidth={1.5} />
            </button>
          </div>

          <nav aria-label={t("primary")} className="mt-8">
            <ul className="divide-y divide-white/10 border-y border-white/10">
              {NAV_ITEMS.map((item, i) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.key}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "font-semi-expanded flex items-baseline justify-between py-3.5 text-[1.5rem] font-semibold tracking-[-0.02em]",
                        active ? "text-white" : "text-steel-200",
                      )}
                    >
                      {t(item.key)}
                      <span className="label-mono text-steel-400">{String(i + 1).padStart(2, "0")}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <Link
            href="/contact"
            onClick={() => setOpen(false)}
            className="mt-8 flex h-14 items-center justify-center rounded-xs bg-signal-600 font-medium text-white"
          >
            {t("requestQuote")}
          </Link>

          <div className="mt-10">
            <p className="label-mono mb-3 text-steel-400">{t("language")}</p>
            <LanguageSwitcher variant="menu" />
          </div>

          <div className="mt-8">
            <p className="label-mono mb-3 text-steel-400">{t("currency")}</p>
            <CurrencySwitcher variant="menu" />
          </div>

          <ul className="mt-auto space-y-3 pt-10 text-steel-200">
            <li>
              <a href={whatsappLink(company.contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3">
                <WhatsAppIcon className="size-4" />
                <span dir="ltr">{company.contact.whatsappDisplay}</span>
              </a>
            </li>
            <li>
              <a href={`tel:${company.contact.phone}`} className="flex items-center gap-3">
                <Phone aria-hidden="true" className="size-4" />
                <span dir="ltr">{company.contact.phoneDisplay}</span>
              </a>
            </li>
            <li>
              <a href={`mailto:${company.contact.email}`} className="flex items-center gap-3 break-all">
                <Mail aria-hidden="true" className="size-4 shrink-0" />
                {company.contact.email}
              </a>
            </li>
          </ul>
        </div>
      </div>,
          document.body,
        )}
    </>
  );
}
