"use client";

import { Heart, Trash2 } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Price } from "@/components/currency/Price";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { company } from "@/content/company";
import { Link } from "@/i18n/navigation";
import { whatsappLink } from "@/lib/whatsapp";
import type { VehiclePrice } from "@/types/vehicle";
import { clearSaved, removeSaved, useShortlist } from "./shortlist-store";

export interface SavedItem {
  slug: string;
  name: string;
  trim: string | null;
  /** Name in English for the WhatsApp message to the sales team. */
  englishName: string;
  ref: string;
  facts: string;
  image: { src: string; alt: string } | null;
  price: Omit<VehiclePrice, "updatedAt"> | null;
}

/** The saved vehicles, with one quote request (form or WhatsApp) for all of them. */
export function SavedList({ items }: { items: SavedItem[] }) {
  const t = useTranslations("saved");
  const slugs = useShortlist();
  const bySlug = new Map(items.map((item) => [item.slug, item]));
  // Vehicles sold since they were saved are simply no longer listed.
  const saved = slugs.map((slug) => bySlug.get(slug)).filter((item): item is SavedItem => Boolean(item));

  if (saved.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-5 py-10 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-white text-signal-600 shadow-lift">
          <Heart aria-hidden="true" className="size-6" />
        </span>
        <p className="text-steel-500">{t("empty")}</p>
        <ButtonLink href="/vehicles">{t("browse")}</ButtonLink>
      </div>
    );
  }

  const ids = saved.map((item) => item.ref);
  const subject = `${t("title")}: ${ids.join(", ")}`.slice(0, 160);
  const message = t("whatsappMessage", { list: saved.map((item) => `• ${item.englishName} (${item.ref})`).join("\n") });

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <ul className="divide-y divide-porcelain-300 overflow-hidden rounded-sm border border-porcelain-300 bg-white">
        {saved.map((item) => (
          <li key={item.slug} className="flex items-center gap-4 p-4 sm:gap-6">
            <Link href={`/vehicles/${item.slug}`} className="relative aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-xs bg-porcelain-200 sm:w-40">
              {item.image && <Image src={item.image.src} alt={item.image.alt} fill sizes="160px" className="object-cover" />}
            </Link>
            <div className="min-w-0 flex-1">
              <p className="label-mono text-steel-500">{[item.facts, item.ref].filter(Boolean).join(" · ")}</p>
              <Link href={`/vehicles/${item.slug}`} dir="auto" className="mt-1 block truncate text-lg rtl:text-right font-semibold hover:text-signal-600">
                {item.name}
              </Link>
              {item.trim && <p dir="auto" className="truncate text-sm text-steel-500 rtl:text-right">{item.trim}</p>}
              <Price amount={item.price?.amount} currency={item.price?.currency} basis={item.price?.basis} from={item.price?.from} sample={item.price?.sample} size="sm" className="mt-2" />
              {/* Under the text, so the floating contact buttons never cover it on phones. */}
              <button
                type="button"
                onClick={() => removeSaved(item.slug)}
                aria-label={`${t("remove")}: ${item.name}`}
                className="mt-2 inline-flex items-center gap-1.5 text-xs text-steel-500 transition-colors hover:text-ink-900"
              >
                <Trash2 aria-hidden="true" className="size-3.5" />
                {t("remove")}
              </button>
            </div>
          </li>
        ))}
      </ul>

      <aside className="h-fit rounded-sm border border-porcelain-300 bg-white p-6 shadow-lift lg:sticky lg:top-32">
        <p className="text-2xl font-semibold">{t("count", { count: saved.length })}</p>
        <p className="mt-2 font-mono text-xs text-steel-500">{ids.join(" · ")}</p>
        <div className="mt-6 grid gap-3">
          <ButtonLink href={{ pathname: "/contact", query: { vehicle: subject } }} className="w-full">
            {t("quote")}
          </ButtonLink>
          <ButtonAnchor href={whatsappLink(company.contact.whatsapp, message)} target="_blank" rel="noopener noreferrer" variant="outline" className="w-full">
            <WhatsAppIcon className="size-4 text-[#1da851]" />
            {t("whatsapp")}
          </ButtonAnchor>
        </div>
        <button type="button" onClick={clearSaved} className="mt-5 text-sm text-steel-500 underline-offset-4 hover:text-ink-900 hover:underline">
          {t("clear")}
        </button>
      </aside>
    </div>
  );
}
