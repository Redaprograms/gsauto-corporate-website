"use client";

import { Check, ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { CURRENCIES } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { setCurrency, useCurrency } from "./currency-store";

/** Currency selector: a disclosure button in the header, a grid in the mobile menu. */
export function CurrencySwitcher({ variant = "header" }: { variant?: "header" | "menu" }) {
  const t = useTranslations("price");
  const current = useCurrency();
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
      <div className="grid grid-cols-4 gap-2" role="group" aria-label={t("currency")}>
        {CURRENCIES.map((code) => (
          <button
            key={code}
            type="button"
            aria-pressed={code === current}
            onClick={() => setCurrency(code)}
            className={cn(
              "h-11 rounded-xs border font-mono text-sm transition-colors",
              code === current ? "border-white text-white" : "border-white/15 text-steel-200 hover:border-white/40",
            )}
          >
            {code}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={t("changeCurrency", { currency: current })}
        onClick={() => setOpen((o) => !o)}
        className="flex h-8 items-center gap-2 text-steel-200 transition-colors hover:text-white"
      >
        <span className="label-mono !tracking-[0.1em]">{current}</span>
        <ChevronDown aria-hidden="true" className={cn("size-3 transition-transform", open && "rotate-180")} />
      </button>
      <ul id={listId} hidden={!open} className="absolute end-0 top-full z-50 mt-2 min-w-40 rounded-xs border border-white/10 bg-ink-850 p-1.5 shadow-lift">
        {CURRENCIES.map((code) => (
          <li key={code}>
            <button
              type="button"
              aria-pressed={code === current}
              onClick={() => {
                setCurrency(code);
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center justify-between gap-6 rounded-xs px-3 py-2 text-sm transition-colors",
                code === current ? "bg-white/5 text-white" : "text-steel-200 hover:bg-white/5 hover:text-white",
              )}
            >
              <span className="font-mono">{code}</span>
              <span className="text-xs text-steel-400">{t(`names.${code}`)}</span>
              {code === current && <Check aria-hidden="true" className="size-3.5" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
