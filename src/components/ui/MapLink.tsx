"use client";

import { ExternalLink, MapPinned, Smartphone } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { company } from "@/content/company";
import { geoLink, mapLink, type MapApp, type MapPlace } from "@/lib/maps";
import { cn } from "@/lib/utils";

/**
 * An address that opens in the visitor's map app. Clicking it shows a short
 * menu (Apple Maps, Google Maps, Baidu Maps, Amap; on Android also the phone's
 * own choice of installed map apps). Chinese visitors see the Chinese apps first.
 */
export function MapLink({
  children,
  place = company.address.map,
  tone = "light",
  className,
}: {
  children: ReactNode;
  /** The place to open. Defaults to the GSAUTO base. */
  place?: MapPlace;
  tone?: "light" | "dark";
  className?: string;
}) {
  const t = useTranslations("maps");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const menuId = useId();

  // Android phones also get their own map-app chooser (false while rendering on the server).
  const android = useSyncExternalStore(noop, () => /android/i.test(navigator.userAgent), () => false);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const apps: MapApp[] = locale === "zh" ? ["amap", "baidu", "apple", "google"] : ["google", "apple", "baidu", "amap"];
  const dark = tone === "dark";
  const item = cn("flex items-center justify-between gap-6 rounded-xs px-3 py-2.5 text-sm transition-colors", dark ? "text-steel-200 hover:bg-white/10 hover:text-white" : "text-ink-900 hover:bg-porcelain-100");

  return (
    <span ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t("label", { place: typeof children === "string" ? children : "GSAUTO" })}
        className={cn("text-start underline decoration-dotted underline-offset-4 transition-colors", dark ? "decoration-white/40 hover:text-white" : "decoration-steel-400 hover:text-signal-600", className)}
      >
        {children}
      </button>
      <span
        id={menuId}
        role="menu"
        hidden={!open}
        className={cn(
          "absolute start-0 top-full z-50 mt-2 w-64 rounded-xs border p-1.5 shadow-lift",
          dark ? "border-white/10 bg-ink-850" : "border-porcelain-300 bg-white",
        )}
      >
        <span className={cn("label-mono block px-3 pb-1 pt-2", dark ? "text-steel-400" : "text-steel-500")}>{t("openIn")}</span>
        {android && (
          <a role="menuitem" href={geoLink(place)} onClick={() => setOpen(false)} className={item}>
            <span className="flex items-center gap-2.5">
              <Smartphone aria-hidden="true" className="size-4" />
              {t("phoneApp")}
            </span>
          </a>
        )}
        {apps.map((app) => (
          <a key={app} role="menuitem" href={mapLink(app, place)} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)} className={item}>
            <span className="flex items-center gap-2.5">
              <MapPinned aria-hidden="true" className="size-4" />
              {t(app)}
            </span>
            <ExternalLink aria-hidden="true" className="size-3.5 text-steel-400" />
          </a>
        ))}
      </span>
    </span>
  );
}

const noop = () => () => {};
