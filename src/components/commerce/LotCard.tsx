import { Gavel, MapPin } from "lucide-react";
import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Price } from "@/components/currency/Price";
import { ButtonLink } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import { inLocale } from "@/lib/commerce";
import { formatNumber } from "@/lib/utils";
import type { AuctionLot } from "@/types/commerce";
import { Countdown } from "./Countdown";

export async function LotCard({ lot }: { lot: AuctionLot }) {
  const t = await getTranslations("bid");
  const locale = await getLocale();
  const image = lot.images[0];
  const title = inLocale(lot.title, locale);
  const facts = [
    t(`condition.${lot.condition}`),
    lot.year ? String(lot.year) : null,
    lot.mileageKm != null ? t("mileage", { km: formatNumber(locale, lot.mileageKm) }) : null,
  ].filter(Boolean);
  return (
    <article className="group flex flex-col overflow-hidden rounded-sm border border-porcelain-300 bg-white">
      <div className="relative aspect-[16/10] overflow-hidden bg-porcelain-200">
        {image && (
          <Link href={`/bid/${lot.id}`} tabIndex={-1} aria-hidden="true">
            <Image src={image.src} alt={image.alt} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
          </Link>
        )}
        <div className="absolute inset-x-0 top-0 flex justify-between p-3">
          <span className="rounded-xs bg-ink-950/85 px-2 py-1 font-mono text-2xs uppercase tracking-wider text-white">{t("lot", { id: lot.id })}</span>
          {lot.sample && <span className="label-mono rounded-xs bg-signal-100 px-2 py-1 text-signal-700">{t("sample")}</span>}
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950/90 to-transparent p-4 pt-10">
          <Countdown closesAt={lot.closesAt} tone="dark" />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="label-mono text-steel-500">{facts.join(" · ")}</p>
        <h3 className="mt-2 text-xl font-semibold tracking-tight">
          <Link href={`/bid/${lot.id}`} className="hover:underline">{title}</Link>
        </h3>
        <p className="mt-2 flex items-center gap-2 text-sm text-steel-500"><MapPin aria-hidden="true" className="size-3.5" />{inLocale(lot.location, locale)}</p>
        {lot.notes && <p className="mt-3 line-clamp-3 text-sm leading-6 text-steel-500">{inLocale(lot.notes, locale)}</p>}
        <div aria-hidden="true" className="min-h-5 flex-1" />
        <div className="flex items-end justify-between gap-4 border-t border-porcelain-300 pt-4">
          <div>
            <p className="label-mono text-steel-500">{t("startingBid")}</p>
            <Price amount={lot.startingBid} size="sm" className="mt-1" />
          </div>
          <ButtonLink
            href={{ pathname: "/contact", query: { type: "bid", lot: lot.id, vehicle: title } }}
            size="sm"
            className="shrink-0"
          >
            <Gavel aria-hidden="true" className="size-4" />
            {t("placeBid")}
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}
