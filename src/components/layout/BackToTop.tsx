"use client";

import { ArrowUp } from "lucide-react";
import { useTranslations } from "next-intl";

export function BackToTop() {
  const t = useTranslations("nav");
  return (
    <button
      type="button"
      aria-label={t("backToTop")}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className="fixed bottom-20 end-5 z-40 hidden size-11 items-center justify-center border border-ink-900/10 bg-white text-ink-900 shadow-lift hover:bg-porcelain-200 aria-[current]:flex"
    >
      <ArrowUp className="size-4" />
    </button>
  );
}
