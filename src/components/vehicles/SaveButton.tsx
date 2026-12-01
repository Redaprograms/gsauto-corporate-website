"use client";

import { Heart } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { toggleSaved, useShortlist } from "./shortlist-store";

/**
 * Heart that adds a vehicle to the visitor's saved list.
 * - "card": round icon button over a vehicle card's photo.
 * - "page": outlined button with a label, on the vehicle page.
 */
export function SaveButton({ slug, vehicle, variant = "card", className }: { slug: string; vehicle: string; variant?: "card" | "page"; className?: string }) {
  const t = useTranslations("saved");
  const saved = useShortlist().includes(slug);
  const label = saved ? t("unsaveLabel", { vehicle }) : t("saveLabel", { vehicle });
  const heart = <Heart aria-hidden="true" className={cn("size-4 transition-colors", saved ? "fill-signal-600 text-signal-600" : "")} />;

  if (variant === "page") {
    return (
      <button
        type="button"
        onClick={() => toggleSaved(slug)}
        aria-pressed={saved}
        aria-label={label}
        className={cn("inline-flex items-center gap-2 text-sm font-medium text-ink-900 transition-colors hover:text-signal-600", className)}
      >
        {heart}
        {saved ? t("saved") : t("save")}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => toggleSaved(slug)}
      aria-pressed={saved}
      aria-label={label}
      title={label}
      className={cn(
        "z-10 flex size-9 items-center justify-center rounded-full bg-white/90 text-ink-900 shadow-lift backdrop-blur transition hover:scale-105 hover:bg-white",
        className,
      )}
    >
      {heart}
    </button>
  );
}
