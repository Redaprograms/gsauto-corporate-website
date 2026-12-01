import { CarFront } from "lucide-react";
import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Price } from "@/components/currency/Price";
import { Arrow } from "@/components/ui/Arrow";
import { Link } from "@/i18n/navigation";
import { formatNumber } from "@/lib/utils";
import { brandName, vehicleName, vehicleTrim } from "@/lib/vehicles";
import { SaveButton } from "./SaveButton";
import type { Vehicle } from "@/types/vehicle";

export async function VehicleCard({ vehicle, priority }: { vehicle: Vehicle; priority?: boolean }) {
  const locale = await getLocale();
  const t = await getTranslations("common");
  const bt = await getTranslations("bodyTypes");
  const pt = await getTranslations("powertrains");
  const st = await getTranslations("stock");
  const image = vehicle.images[0];
  const stock = vehicle.stock;
  const name = vehicleName(vehicle, locale, { trim: !stock });
  const trim = stock ? vehicleTrim(vehicle, locale) : null;
  const electric = vehicle.powertrain === "bev" || vehicle.powertrain === "phev" || vehicle.powertrain === "erev";
  const facts = stock
    ? [vehicle.modelYear ? String(vehicle.modelYear) : null, stock.mileageKm != null ? st("km", { km: formatNumber(locale, stock.mileageKm) }) : null, st(`condition.${stock.condition}`)]
    : [bt(vehicle.bodyType)];
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-sm border border-porcelain-300 bg-white transition-[box-shadow,border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-ink-900/20 hover:shadow-lift">
      <div className="relative aspect-[4/3] overflow-hidden bg-porcelain-200">
        {image ? (
          <Image
            src={image.src}
            alt={image.alt}
            fill
            priority={priority}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-porcelain-200 to-porcelain-300 text-steel-400">
            <CarFront aria-hidden="true" strokeWidth={1.25} className="size-14" />
            <span className="text-xs font-medium uppercase tracking-wider">{t("noImage")}</span>
          </div>
        )}
        {image?.kind === "representative" && (
          <span className="absolute bottom-3 start-3 rounded-xs bg-ink-950/75 px-2 py-1 text-[0.6875rem] font-medium text-white backdrop-blur">{t("representativeImage")}</span>
        )}
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <span className="rounded-xs bg-ink-950/80 px-2 py-1 font-mono text-2xs uppercase tracking-wider text-white backdrop-blur">{brandName(vehicle, locale)}</span>
          {vehicle.powertrain && (
            <span className={`rounded-xs px-2 py-1 font-mono text-2xs uppercase tracking-wider backdrop-blur ${electric ? "bg-emerald-500/90 text-white" : "bg-white/90 text-ink-900"}`}>
              {pt(vehicle.powertrain)}
            </span>
          )}
        </div>
        <SaveButton slug={vehicle.slug} vehicle={name} className="absolute bottom-3 end-3" />
        {stock?.reserved && (
          <span className="absolute bottom-3 start-3 rounded-xs bg-signal-600 px-2 py-1 font-mono text-2xs uppercase tracking-wider text-white">{st("reserved")}</span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="label-mono text-steel-500">{facts.filter(Boolean).join(" · ")}</p>
        <h3 className="mt-2 text-xl font-semibold tracking-tight">
          <Link href={`/vehicles/${vehicle.slug}`} className="after:absolute after:inset-0">
            {name}
          </Link>
        </h3>
        {trim && <p className="mt-1 line-clamp-2 text-sm text-steel-500">{trim}</p>}
        <div aria-hidden="true" className="min-h-5 flex-1" />
        <div className="flex items-end justify-between gap-3 border-t border-porcelain-300 pt-4">
          <Price amount={vehicle.price?.amount} currency={vehicle.price?.currency} basis={vehicle.price?.basis} from={vehicle.price?.from} sample={vehicle.price?.sample} size="sm" />
          <span className="flex shrink-0 items-center gap-2 text-sm font-medium text-signal-600">
            <span className="sr-only">{t("viewDetails")}</span>
            <Arrow className="size-4" />
          </span>
        </div>
      </div>
    </article>
  );
}
