"use client";

import { Heart } from "lucide-react";
import { useTranslations } from "next-intl";
import { useShortlist } from "@/components/vehicles/shortlist-store";
import { Link } from "@/i18n/navigation";

/** Header link to the saved vehicles, shown once the visitor has saved one. */
export function SavedLink() {
  const t = useTranslations("saved");
  const count = useShortlist().length;
  if (count === 0) return null;
  return (
    <Link href="/saved" aria-label={t("headerLink", { count })} title={t("title")} className="relative flex size-10 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10">
      <Heart aria-hidden="true" className="size-5" />
      <span aria-hidden="true" className="absolute -end-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-signal-500 px-1 text-[0.6875rem] font-semibold leading-5 text-white">
        {count}
      </span>
    </Link>
  );
}
