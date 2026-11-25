"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { numberLocale } from "@/lib/currency";

/**
 * Time left until an auction closes. The server renders the closing date;
 * after hydration it becomes a live "2d 4h 12m" countdown.
 */
export function Countdown({ closesAt, tone = "light" }: { closesAt: string; tone?: "light" | "dark" }) {
  const t = useTranslations("bid");
  const locale = useLocale();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  const end = Date.parse(closesAt);
  const muted = tone === "dark" ? "text-steel-300" : "text-steel-500";

  if (now == null) {
    const date = new Intl.DateTimeFormat(numberLocale(locale), { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Shanghai" }).format(end);
    return <p className={`text-sm ${muted}`}>{t("closesOn", { date })}</p>;
  }

  const left = end - now;
  if (left <= 0) return <p className="text-sm font-medium text-danger-600">{t("closed")}</p>;
  const days = Math.floor(left / 86_400_000);
  const hours = Math.floor((left % 86_400_000) / 3_600_000);
  const minutes = Math.floor((left % 3_600_000) / 60_000);
  const urgent = left < 86_400_000;
  return (
    <p className={`flex items-baseline gap-2 text-sm ${muted}`}>
      <span>{t("closesIn")}</span>
      <span className={`font-mono font-medium tabular-nums ${urgent ? (tone === "dark" ? "text-signal-500" : "text-signal-600") : tone === "dark" ? "text-white" : "text-ink-900"}`} dir="ltr">
        {t("timeLeft", { days, hours, minutes })}
      </span>
    </p>
  );
}
