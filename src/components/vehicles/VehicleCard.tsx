import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Price } from "@/components/currency/Price";
import { Arrow } from "@/components/ui/Arrow";
import { Link } from "@/i18n/navigation";
import type { Vehicle } from "@/types/vehicle";

export async function VehicleCard({ vehicle, priority }: { vehicle: Vehicle; priority?: boolean }) {
  const t = await getTranslations("common");
  const bt = await getTranslations("bodyTypes");
  const pt = await getTranslations("powertrains");
  const image = vehicle.images[0];
  const name = `${vehicle.brand} ${vehicle.model}${vehicle.variant ? ` ${vehicle.variant}` : ""}`;
  const electric = vehicle.powertrain === "bev" || vehicle.powertrain === "phev" || vehicle.powertrain === "erev";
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
          <div className="flex h-full items-center justify-center text-sm text-steel-500">{t("noImage")}</div>
        )}
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <span className="rounded-xs bg-ink-950/80 px-2 py-1 font-mono text-2xs uppercase tracking-wider text-white backdrop-blur">{vehicle.brand}</span>
          {vehicle.powertrain && (
            <span className={`rounded-xs px-2 py-1 font-mono text-2xs uppercase tracking-wider backdrop-blur ${electric ? "bg-emerald-500/90 text-white" : "bg-white/90 text-ink-900"}`}>
              {pt(vehicle.powertrain)}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="label-mono text-steel-500">{bt(vehicle.bodyType)}</p>
        <h3 className="mt-2 text-xl font-semibold tracking-tight">
          <Link href={`/vehicles/${vehicle.slug}`} className="after:absolute after:inset-0">
            {name}
          </Link>
        </h3>
        <div aria-hidden="true" className="min-h-5 flex-1" />
        <div className="flex items-end justify-between gap-3 border-t border-porcelain-300 pt-4">
          <Price amount={vehicle.price?.amount} basis={vehicle.price?.basis} from={vehicle.price?.from} sample={vehicle.price?.sample} size="sm" />
          <span className="flex shrink-0 items-center gap-2 text-sm font-medium text-signal-600">
            <span className="sr-only">{t("viewDetails")}</span>
            <Arrow className="size-4" />
          </span>
        </div>
      </div>
    </article>
  );
}
