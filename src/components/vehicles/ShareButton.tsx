"use client";

import { Check, Share2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Shares the vehicle page: the phone's own share sheet (WhatsApp, WeChat,
 * email…) where there is one, otherwise copies the link.
 */
export function ShareButton({ title, url, className }: { title: string; url: string; className?: string }) {
  const t = useTranslations("vehicle");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function share() {
    // The address as visited (also correct before the site's final domain is live).
    const link = window.location.href.split("#")[0] || url;
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title, url: link });
        return;
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      window.prompt(t("share"), link);
    }
  }

  return (
    <button type="button" onClick={share} className={cn("inline-flex items-center gap-2 text-sm font-medium text-ink-900 transition-colors hover:text-signal-600", className)}>
      {copied ? <Check aria-hidden="true" className="size-4 text-emerald-600" /> : <Share2 aria-hidden="true" className="size-4" />}
      <span aria-live="polite">{copied ? t("linkCopied") : t("share")}</span>
    </button>
  );
}
