"use client";

import { Check, ChevronDown, Globe } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { localeMeta, locales, type Locale } from "@/i18n/locales";
import { cn } from "@/lib/utils";

/**
 * Language selector: a disclosure button that reveals real links (crawlable,
 * work without JS state, middle-click friendly) to the same page in each language.
 */
export function LanguageSwitcher({ variant = "header" }: { variant?: "header" | "menu" }) {
  const t = useTranslations("nav");
  const current = useLocale() as Locale;
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (variant === "menu") {
    return (
      <ul className="grid grid-cols-2 gap-2" aria-label={t("language")}>
        {locales.map((l) => (
          <li key={l}>
            <Link
              href={pathname}
              locale={l}
              lang={localeMeta[l].hreflang}
              aria-current={l === current ? "true" : undefined}
              className={cn(
                "flex h-12 items-center justify-between rounded-xs border px-4 text-base transition-colors",
                l === current ? "border-white text-white" : "border-white/15 text-steel-200 hover:border-white/40",
              )}
            >
              {localeMeta[l].nativeName}
              {l === current && <Check aria-hidden="true" className="size-4" />}
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${t("changeLanguage")} — ${t("currentLanguage", { language: localeMeta[current].nativeName })}`}
        onClick={() => setOpen((o) => !o)}
        className="flex h-8 items-center gap-2 text-steel-200 transition-colors hover:text-white"
      >
        <Globe aria-hidden="true" className="size-3.5" />
        <span className="label-mono !tracking-[0.1em]">{current.toUpperCase()}</span>
        <ChevronDown aria-hidden="true" className={cn("size-3 transition-transform", open && "rotate-180")} />
      </button>
      <ul
        id={listId}
        hidden={!open}
        className="absolute end-0 top-full z-50 mt-2 min-w-48 rounded-xs border border-white/10 bg-ink-850 p-1.5 shadow-lift"
      >
        {locales.map((l) => (
          <li key={l}>
            <Link
              href={pathname}
              locale={l}
              lang={localeMeta[l].hreflang}
              aria-current={l === current ? "true" : undefined}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center justify-between gap-6 rounded-xs px-3 py-2.5 text-sm transition-colors",
                l === current ? "bg-white/5 text-white" : "text-steel-200 hover:bg-white/5 hover:text-white",
              )}
            >
              <span>{localeMeta[l].nativeName}</span>
              <span className="label-mono text-steel-400">{l.toUpperCase()}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
