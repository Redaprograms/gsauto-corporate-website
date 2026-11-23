import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Arrow } from "@/components/ui/Arrow";
import { Link } from "@/i18n/navigation";
import type { Vehicle } from "@/types/vehicle";

export async function VehicleCard({ vehicle }: { vehicle: Vehicle }) {
  const t = await getTranslations("common");
  const av = await getTranslations("availability");
  const image = vehicle.images[0];
  return (
    <article className="group overflow-hidden border border-porcelain-300 bg-white">
      <Link href={`/vehicles/${vehicle.slug}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-porcelain-200">
          {image ? (
            <Image src={image.src} alt={image.alt} fill sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-steel-500">{t("noImage")}</div>
          )}
          <span className="absolute start-3 top-3 bg-ink-900 px-2 py-1 font-mono text-2xs uppercase tracking-wider text-white">{vehicle.brand}</span>
        </div>
        <div className="p-5">
          <p className="text-xs uppercase tracking-[0.12em] text-steel-500">{vehicle.model}{vehicle.variant ? ` ${vehicle.variant}` : ""}</p>
          <h3 className="mt-2 text-xl font-semibold">{vehicle.brand} {vehicle.model}</h3>
          <p className="mt-3 text-sm text-steel-500">{av(vehicle.availability)}</p>
          <span className="mt-5 flex items-center gap-2 text-sm font-medium text-signal-600">{t("viewDetails")}<Arrow className="size-4" /></span>
        </div>
      </Link>
    </article>
  );
}
