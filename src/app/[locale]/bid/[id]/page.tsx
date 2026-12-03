import { CarFront, Gavel } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Countdown } from "@/components/commerce/Countdown";
import { Price } from "@/components/currency/Price";
import { BackButton } from "@/components/ui/BackButton";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ButtonLink } from "@/components/ui/Button";
import { Gallery } from "@/components/vehicles/Gallery";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import { getLot, getLots, inLocale, paragraphs } from "@/lib/commerce";
import { lotState } from "@/lib/content/records";
import { numberLocale } from "@/lib/currency";
import { pageMetadata } from "@/lib/seo";
import { formatNumber } from "@/lib/utils";

// Lots open and close over time; rebuild the page at most every hour.
export const revalidate = 3600;

export function generateStaticParams() {
  return getLots().map((lot) => ({ id: lot.id }));
}

type Props = { params: Promise<{ locale: Locale; id: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale, id } = await params;
  const lot = getLot(id);
  if (!lot) return {};
  const t = await getTranslations({ locale, namespace: "bid" });
  const image = lot.images[0];
  return pageMetadata({
    locale,
    path: `/bid/${id}`,
    title: `${t("lot", { id: lot.id })} · ${inLocale(lot.title, locale)}`,
    description: inLocale(lot.notes, locale).slice(0, 160) || t("metaDescription"),
    image: image ? { url: image.src, width: image.width, height: image.height, alt: image.alt } : undefined,
    noindex: Boolean(lot.sample) || Date.parse(lot.closesAt) <= Date.now(),
  });
}

/** One auction lot: photos, starting bid, time left and the bid button. */
export default async function LotPage({ params }: Props) {
  const { locale, id } = await params;
  const lot = getLot(id);
  if (!lot) notFound();
  const t = await getTranslations({ locale, namespace: "bid" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const title = inLocale(lot.title, locale);
  const notes = paragraphs(inLocale(lot.notes, locale));
  // Pages are rebuilt every hour (revalidate), so the state follows the clock.
  const state = lotState(lot);
  const chinaTime = (iso: string) => new Intl.DateTimeFormat(numberLocale(locale), { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Shanghai" }).format(Date.parse(iso));
  const facts = [
    { label: t("conditionLabel"), value: t(`condition.${lot.condition}`) },
    lot.year ? { label: t("year"), value: String(lot.year) } : null,
    lot.mileageKm != null ? { label: t("mileageLabel"), value: t("mileage", { km: formatNumber(locale, lot.mileageKm) }) } : null,
    { label: t("locationLabel"), value: inLocale(lot.location, locale) },
  ].filter((f): f is { label: string; value: string } => Boolean(f));

  return (
    <div className="bg-porcelain-100">
      <div className="border-b border-porcelain-300 bg-white">
        <div className="container-site flex items-center gap-5 py-4">
          <BackButton fallback="/bid" className="shrink-0" />
          <span aria-hidden="true" className="h-4 w-px shrink-0 bg-porcelain-300" />
          <Breadcrumbs tone="light" items={[{ label: nav("home"), href: "/" }, { label: nav("bid"), href: "/bid" }, { label: t("lot", { id: lot.id }) }]} />
        </div>
      </div>

      <div className="container-site grid gap-10 py-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:py-14">
        <div>
          {lot.images.length ? (
            <Gallery images={lot.images} />
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center rounded-sm bg-gradient-to-br from-porcelain-200 to-porcelain-300">
              <CarFront aria-hidden="true" strokeWidth={1} className="size-24 text-steel-400" />
            </div>
          )}
          {notes.length > 0 && (
            <section className="mt-10 rounded-sm border border-porcelain-300 bg-white p-7">
              <h2 className="text-xl font-semibold">{t("notesTitle")}</h2>
              <div className="mt-4 space-y-4 leading-7 text-ink-700">
                {notes.map((p, i) => (
                  <p key={i} className="whitespace-pre-line" dir="auto">{p}</p>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="h-fit lg:sticky lg:top-32">
          <div className="rounded-sm border border-porcelain-300 bg-white p-7 shadow-lift">
            <p className="label-mono text-signal-600">{t("lot", { id: lot.id })}</p>
            <h1 className="font-semi-expanded mt-3 text-display-md font-semibold tracking-tight">{title}</h1>
            {lot.sample && <p className="label-mono mt-3 inline-block rounded-xs bg-signal-100 px-2 py-1 text-signal-700">{t("sample")}</p>}
            <div className="mt-6 border-y border-porcelain-300 py-5">
              <p className="label-mono text-steel-500">{t("startingBid")}</p>
              <Price amount={lot.startingBid} size="lg" note className="mt-2" />
              <div className="mt-4">
                {state === "upcoming" ? <p className="text-sm font-medium text-ink-900">{t("opensOn", { date: chinaTime(lot.opensAt) })}</p> : <Countdown closesAt={lot.closesAt} />}
                {state !== "closed" && <p className="mt-1 text-xs text-steel-500">{t("closesOn", { date: chinaTime(lot.closesAt) })}</p>}
              </div>
            </div>
            <dl className="mt-5 divide-y divide-porcelain-200 text-sm">
              {facts.map((f) => (
                <div key={f.label} className="flex justify-between gap-6 py-2.5">
                  <dt className="text-steel-500">{f.label}</dt>
                  <dd className="text-end font-medium" dir="auto">{f.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 grid gap-3">
              {state === "open" ? (
                <ButtonLink href={{ pathname: "/contact", query: { type: "bid", lot: lot.id, vehicle: title } }}>
                  <Gavel aria-hidden="true" className="size-4" /> {t("placeBid")}
                </ButtonLink>
              ) : state === "closed" ? (
                <p className="rounded-xs bg-porcelain-100 p-4 text-sm text-ink-700">
                  {t("closedNotice")}{" "}
                  <Link href="/bid" className="text-signal-600 hover:underline">{t("backToLots")}</Link>
                </p>
              ) : (
                <ButtonLink href={{ pathname: "/contact", query: { type: "bid", lot: lot.id, vehicle: title } }} variant="outline">{t("notify")}</ButtonLink>
              )}
              {lot.vehicleSlug && (
                <ButtonLink href={`/vehicles/${lot.vehicleSlug}`} variant="outline">
                  <CarFront aria-hidden="true" className="size-4" /> {t("viewCar")}
                </ButtonLink>
              )}
            </div>
            <p className="mt-4 text-xs leading-5 text-steel-500">{t("rules")}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
