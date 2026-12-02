import { BadgeCheck, CalendarDays, CarFront, MapPin } from "lucide-react";
import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { localized, storeInitials, type Store } from "@/lib/stores";
import { cn } from "@/lib/utils";

/** The store's logo in a circle (logos are round emblems), or its initials. */
export function StoreLogo({ store, className }: { store: Store; className?: string }) {
  return (
    <span className={cn("relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white shadow-lift ring-1 ring-porcelain-300", className)}>
      {store.logo ? (
        <Image src={store.logo} alt="" fill sizes="128px" className="object-cover" />
      ) : (
        <span aria-hidden="true" className="flex size-full items-center justify-center bg-signal-600 font-mono text-xl font-semibold tracking-wider text-white">
          {storeInitials(store)}
        </span>
      )}
    </span>
  );
}

/** Name with its Verified / Example badges. */
export async function StoreTitle({ store, as: Tag = "h2", className }: { store: Store; as?: "h1" | "h2"; className?: string }) {
  const t = await getTranslations("stores");
  const locale = await getLocale();
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Tag className={className}>{localized(store.name, locale)}</Tag>
      {store.verified && (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-medium text-white">
          <BadgeCheck aria-hidden="true" className="size-3.5" />
          {t("verified")}
        </span>
      )}
      {store.exampleBrands && <span className="rounded-full bg-porcelain-200 px-2.5 py-0.5 text-xs font-medium text-steel-500">{t("example")}</span>}
    </div>
  );
}

/** "Since 2015 · Guangzhou · 438 cars listed". */
export async function StoreFacts({ store, count, className }: { store: Store; count: number; className?: string }) {
  const t = await getTranslations("stores");
  const locale = await getLocale();
  const facts = [
    store.since ? { icon: CalendarDays, text: t("since", { year: store.since }) } : null,
    store.city ? { icon: MapPin, text: localized(store.city, locale) } : null,
    { icon: CarFront, text: t("listed", { count }) },
  ].filter(Boolean) as { icon: typeof MapPin; text: string }[];
  return (
    <ul className={cn("flex flex-wrap gap-x-6 gap-y-2 text-sm text-steel-500", className)}>
      {facts.map(({ icon: Icon, text }) => (
        <li key={text} className="flex items-center gap-1.5">
          <Icon aria-hidden="true" className="size-4" />
          {text}
        </li>
      ))}
    </ul>
  );
}
