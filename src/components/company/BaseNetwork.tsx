import { Building2, MapPin } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { company } from "@/content/company";
import { cn } from "@/lib/utils";

/** GSAUTO bases in China and abroad, grouped by region. */
export async function BaseNetwork({ tone = "light" }: { tone?: "light" | "dark" }) {
  const t = await getTranslations("bases");
  const dark = tone === "dark";
  const groups = (["china", "international"] as const).map((region) => ({
    region,
    bases: company.bases.filter((b) => b.region === region),
  }));
  return (
    <div className="grid gap-10 lg:grid-cols-[3fr_2fr]">
      {groups.map(({ region, bases }) => (
        <div key={region}>
          <p className={cn("label-mono", dark ? "text-steel-400" : "text-steel-500")}>
            {t(`regions.${region}`)} · {bases.length}
          </p>
          <ul className={cn("mt-4 grid gap-px overflow-hidden rounded-sm border sm:grid-cols-2", dark ? "border-white/10 bg-white/10" : "border-porcelain-300 bg-porcelain-300")}>
            {bases.map((base, index) => {
              const hq = "headquarters" in base && base.headquarters;
              // Let the last card fill the row when the two-column grid would leave a gap.
              const others = bases.filter((b) => !("headquarters" in b && b.headquarters)).length;
              const fill = index === bases.length - 1 && others % 2 === 1;
              return (
                <li key={base.key} className={cn("flex gap-4 p-5", (hq || fill) && "sm:col-span-2", hq ? "bg-signal-600 text-white" : dark ? "bg-ink-950/80" : "bg-white")}>
                  {hq ? (
                    <Building2 aria-hidden="true" strokeWidth={1.5} className="mt-0.5 size-5 shrink-0" />
                  ) : (
                    <MapPin aria-hidden="true" strokeWidth={1.5} className="mt-0.5 size-5 shrink-0 text-signal-500" />
                  )}
                  <div>
                    <p className="font-semibold">{t(`items.${base.key}.name`)}</p>
                    <p className={cn("mt-1 text-sm", hq ? "text-signal-100" : dark ? "text-steel-300" : "text-steel-500")}>
                      {hq ? `${t("headquarters")} · ` : ""}
                      {t(`items.${base.key}.note`)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** "THE BEST · VISION 愿景" statement, as on the wall of the Guangzhou headquarters. */
export async function VisionStatement({ className }: { className?: string }) {
  const t = await getTranslations("bases");
  const current = await getLocale();
  // The motto is shown in the visitor's language, with the original Chinese
  // (or, for Chinese visitors, the original English) underneath.
  const original = current === "zh" ? company.vision.en.toUpperCase() : company.vision.zh;
  return (
    <div className={cn("relative", className)}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <p className="flex items-center gap-2 font-mono text-sm font-semibold uppercase tracking-[0.2em] text-signal-500">
          <span aria-hidden="true" className="inline-block size-0 border-y-[6px] border-s-[9px] border-y-transparent border-s-signal-500 rtl:-scale-x-100" />
          {t("theBest")}
        </p>
        <p className="label-mono text-steel-400">
          {t("visionLabel")} <span lang="zh">愿景</span>
        </p>
      </div>
      <p className="font-semi-expanded mt-6 max-w-4xl text-display-lg font-semibold tracking-[-0.02em]">{t("vision")}</p>
      <p lang={current === "zh" ? "en" : "zh"} className="mt-5 text-lg tracking-wide text-steel-300">
        {original}
      </p>
    </div>
  );
}
