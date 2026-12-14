import { Anchor, CalendarCheck, CalendarDays, Clock, Container, ExternalLink, FileCheck2, Info, MapPin, Navigation, Package, Search, Ship, Truck, Waves } from "lucide-react";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { PrintButton } from "@/components/shipment/PrintButton";
import { TrackMap } from "@/components/shipment/TrackMap";
import { ButtonLink } from "@/components/ui/Button";
import { PageHero } from "@/components/ui/PageHero";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { company } from "@/content/company";
import { localeMeta, locales, type Locale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import { rateLimit } from "@/lib/inquiry/rate-limit";
import { pageMetadata } from "@/lib/seo";
import { COUNTRY_LABELS } from "@/lib/shipment/country-labels";
import { liveShipLink, normalizeCode, publicView, SHIPMENT_STEPS, type PublicShipment, type ShipmentStep } from "@/lib/shipment/records";
import { findShipment } from "@/lib/shipment/store";
import { EXAMPLE_CODE, exampleShipment, isExampleCode, todayInChina, trackingView } from "@/lib/shipment/view";
import { cn } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";

/** Searches per visitor in 10 minutes (stops anyone trying numbers one after another). */
const SEARCH_LIMIT = 20;

export async function generateMetadata({ params, searchParams }: { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "track" });
  // A page with a tracking number is one buyer's: never in search engines.
  const searched = (await searchParams).code !== undefined;
  return pageMetadata({ locale, path: "/track", title: t("metaTitle"), description: t("metaDescription"), noindex: searched });
}

type Result = { kind: "none" } | { kind: "found"; shipment: PublicShipment; example: boolean } | { kind: "invalid" | "notFound" | "rateLimited"; typed: string };

async function lookUp(typed: string | undefined, today: string, t: T): Promise<Result> {
  if (typed === undefined || typed.trim() === "") return { kind: "none" };
  typed = typed.slice(0, 40);
  if (isExampleCode(typed)) {
    const example = exampleShipment(today, { from: t("exampleFrom"), to: t("exampleTo"), yard: t("exampleYard"), port: t("examplePort"), departed: t("exampleDeparted"), place: (key) => placeName(t, key) });
    return { kind: "found", shipment: example, example: true };
  }
  const code = normalizeCode(typed);
  if (!code) return { kind: "invalid", typed };
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!rateLimit(`track:${ip}`, Date.now(), SEARCH_LIMIT).allowed) return { kind: "rateLimited", typed };
  const shipment = await findShipment(code);
  return shipment ? { kind: "found", shipment: publicView(shipment), example: false } : { kind: "notFound", typed: code };
}

type T = Awaited<ReturnType<typeof getTranslations<"track">>>;

/** A place at sea in the visitor's language. */
const placeName = (t: T, key: string) => (t.has(`places.${key}`) ? t(`places.${key}` as "places.southChinaSea") : key);

const STEP_ICONS: Record<ShipmentStep, typeof Ship> = { preparing: Package, loaded: Ship, sailing: Waves, arrived: Anchor, customs: FileCheck2, delivered: Truck };
const STATUS_TONES: Record<ShipmentStep, string> = {
  preparing: "bg-porcelain-200 text-ink-700",
  loaded: "bg-signal-100 text-signal-700",
  sailing: "bg-amber-100 text-amber-800",
  arrived: "bg-sky-100 text-sky-800",
  customs: "bg-violet-100 text-violet-800",
  delivered: "bg-emerald-100 text-emerald-800",
};

/**
 * Shipment tracking: the buyer types the tracking number our team sent them
 * (GS-XXXX-XXXX) and sees the status the staff keep up to date on the admin
 * page, the route on a map with the ship's estimated position, and the
 * history. GS-EXAMPLE shows an example. Works without JavaScript.
 */
export default async function TrackPage({ params, searchParams }: { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await params;
  const query = await searchParams;
  const t = await getTranslations({ locale, namespace: "track" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const today = todayInChina();
  const result = await lookUp(typeof query.code === "string" ? query.code : undefined, today, t);
  const typed = result.kind === "found" ? result.shipment.code : result.kind === "none" ? "" : result.typed;

  return (
    <div className="bg-porcelain-100">
      <PageHero eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} breadcrumbs={[{ label: nav("home"), href: "/" }, { label: t("title") }]} className="print:hidden">
        <form method="get" role="search" className="mt-9 flex max-w-2xl flex-col gap-3 rounded-sm bg-white p-2 shadow-lg sm:flex-row">
          <label className="sr-only" htmlFor="tracking-code">{t("label")}</label>
          <input
            id="tracking-code"
            name="code"
            defaultValue={typed}
            required
            maxLength={40}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder={t("placeholder")}
            dir="ltr"
            className="h-14 w-full min-w-0 rounded-xs bg-white px-4 font-mono text-lg tracking-wider text-ink-900 outline-none placeholder:font-sans placeholder:text-base placeholder:tracking-normal placeholder:text-steel-400 sm:flex-1"
          />
          <button type="submit" className="inline-flex h-14 items-center justify-center gap-2 rounded-xs bg-signal-600 px-8 font-medium text-white transition-colors hover:bg-signal-700">
            <Search aria-hidden="true" className="size-5" /> {t("submit")}
          </button>
        </form>
        <p className="mt-4 max-w-2xl text-sm text-steel-300">
          {t("help")}{" "}
          {!(result.kind === "found" && result.example) && (
            <Link href={{ pathname: "/track", query: { code: EXAMPLE_CODE } }} className="whitespace-nowrap font-medium text-white underline underline-offset-4 hover:text-signal-100">
              {t("tryExample")}
            </Link>
          )}
        </p>
      </PageHero>

      <div className="container-site pb-section pt-8">
        <div className="mx-auto max-w-5xl">
          {result.kind === "found" ? (
            <ShipmentView shipment={result.shipment} example={result.example} locale={locale} today={today} t={t} languageLabel={nav("language")} />
          ) : result.kind !== "none" ? (
            <div role="alert" className="rounded-sm border border-amber-300 bg-amber-50 p-6 text-amber-950">
              <p className="font-semibold">{t(result.kind)}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a href={whatsappLink(company.contact.whatsapp, t("whatsappMessage", { code: result.typed }))} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xs bg-ink-900 px-5 text-sm font-medium text-white hover:bg-ink-700">
                  <WhatsAppIcon className="size-4" /> {t("whatsapp")}
                </a>
                <ButtonLink href="/contact" variant="outline" size="sm" className="h-11">{t("contact")}</ButtonLink>
              </div>
            </div>
          ) : (
            <ol className="grid gap-px overflow-hidden rounded-sm border border-porcelain-300 bg-porcelain-300 sm:grid-cols-2 lg:grid-cols-3">
              {SHIPMENT_STEPS.map((step, i) => {
                const Icon = STEP_ICONS[step];
                return (
                  <li key={step} className="bg-white p-6">
                    <div className="flex items-center justify-between">
                      <span className="flex size-11 items-center justify-center rounded-full bg-signal-100 text-signal-700"><Icon aria-hidden="true" strokeWidth={1.6} className="size-5" /></span>
                      <span className="font-expanded text-3xl font-semibold text-porcelain-300">0{i + 1}</span>
                    </div>
                    <h2 className="mt-5 text-lg font-semibold">{t(`steps.${step}.title`)}</h2>
                    <p className="mt-2 text-sm leading-6 text-steel-500">{t(`steps.${step}.body`)}</p>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}

function ShipmentView({ shipment: s, example, locale, today, t, languageLabel }: { shipment: PublicShipment; example: boolean; locale: Locale; today: string; t: T; languageLabel: string }) {
  const day = (iso: string | null | undefined) => (iso ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${iso.slice(0, 10)}T00:00:00Z`)) : null);
  const reached = SHIPMENT_STEPS.indexOf(s.status);
  const view = trackingView(s, today);
  const live = liveShipLink(s);
  const location = s.location ?? (view.passed ? t("estimatedNear", { place: placeName(t, view.passed) }) : null);
  const banner =
    s.status === "sailing" && view.daysLeft !== null
      ? view.daysLeft > 0
        ? t("arrivingIn", { days: view.daysLeft })
        : t("arrivingNow")
      : s.status === "delivered" && s.steps.delivered
        ? t("deliveredOn", { date: day(s.steps.delivered) ?? "" })
        : t(`steps.${s.status}.body`);
  const facts = [
    { icon: MapPin, tone: "text-signal-600", label: t("from"), value: s.from },
    { icon: Anchor, tone: "text-emerald-600", label: t("to"), value: s.to },
    { icon: CalendarDays, tone: "text-orange-500", label: t("departure"), value: day(s.departure) },
    { icon: Clock, tone: "text-violet-600", label: t("eta"), value: day(s.eta) },
  ];
  const history = [...s.history].reverse();

  return (
    <div className="grid gap-6">
      {/* The site's language menu does not keep the tracking number: these links do. */}
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <span className="text-steel-500">{languageLabel}:</span>
          {locales.map((l) => (
            <Link key={l} href={{ pathname: "/track", query: { code: s.code } }} locale={l} lang={localeMeta[l].hreflang} aria-current={l === locale ? "true" : undefined} className={l === locale ? "font-semibold text-ink-900" : "text-signal-600 hover:underline"}>
              {localeMeta[l].nativeName}
            </Link>
          ))}
        </p>
        <PrintButton label={t("downloadPdf")} />
      </div>

      <p className="hidden text-sm print:block">GSAUTO · {t("title")} · {day(today)}</p>

      {example && (
        <p className="flex gap-3 rounded-sm border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <span>
            <strong>{t("example")}.</strong> {t("exampleNote")}
          </span>
        </p>
      )}

      {/* Summary */}
      <section aria-labelledby="shipment-title" className="rounded-sm border border-porcelain-300 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="label-mono text-steel-500">{t("trackingNumber")}</p>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <h2 id="shipment-title" className="font-mono text-2xl font-semibold tracking-wider sm:text-3xl" dir="ltr">{s.code}</h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
                <span aria-hidden="true" className="size-2 rounded-full bg-emerald-500" /> {t("updated", { date: day(s.updatedAt) ?? "" })}
              </span>
            </div>
            {s.cars && <p className="mt-2 text-ink-700">{s.cars}</p>}
            {s.vessel && (
              <p className="mt-1 flex items-center gap-2 text-steel-500">
                <Ship aria-hidden="true" className="size-4" /> {s.vessel}
                {s.imo && <span className="text-xs">· IMO {s.imo}</span>}
              </p>
            )}
          </div>
          <p className={cn("rounded-full px-4 py-1.5 text-sm font-semibold", STATUS_TONES[s.status])}>{t(`steps.${s.status}.title`)}</p>
        </div>

        <dl className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {facts.map(({ icon: Icon, tone, label, value }) => (
            <div key={label}>
              <dt className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-steel-500">
                <Icon aria-hidden="true" className={cn("size-4", tone)} /> {label}
              </dt>
              <dd className="mt-1.5 text-lg font-semibold">{value ?? "—"}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-7 flex items-center gap-3 rounded-sm border border-emerald-200 bg-emerald-50 px-5 py-4 font-medium text-emerald-900">
          <CalendarCheck aria-hidden="true" className="size-5 shrink-0" /> {banner}
        </p>
        {location && (
          <p className="mt-3 flex items-center gap-3 rounded-sm bg-porcelain-100 px-5 py-4 text-ink-700">
            <MapPin aria-hidden="true" className="size-5 shrink-0 text-emerald-700" />
            <span>
              <span className="font-medium">{t("currentLocation")}:</span> {location}
            </span>
          </p>
        )}

        {(s.container || s.billOfLading || live) && (
          <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-porcelain-300 pt-6 text-sm">
            {s.container && (
              <p className="flex items-center gap-2">
                <Container aria-hidden="true" className="size-4 text-steel-500" /> <span className="text-steel-500">{t("container")}</span> <span className="font-mono font-semibold" dir="ltr">{s.container}</span>
              </p>
            )}
            {s.billOfLading && (
              <p className="flex items-center gap-2">
                <FileCheck2 aria-hidden="true" className="size-4 text-steel-500" /> <span className="text-steel-500">{t("billOfLading")}</span> <span className="font-mono font-semibold" dir="ltr">{s.billOfLading}</span>
              </p>
            )}
            {live && (
              <a href={live} target="_blank" rel="noopener noreferrer" className="ms-auto inline-flex items-center gap-2 font-medium text-signal-600 hover:underline print:hidden">
                <Ship aria-hidden="true" className="size-4" /> {t("liveShip")} <ExternalLink aria-hidden="true" className="size-3.5 rtl:-scale-x-100" />
              </a>
            )}
          </div>
        )}

        {s.note && (
          <div className="mt-6 border-s-4 border-signal-600 bg-signal-100/40 p-5">
            <p className="text-sm font-semibold">{t("noteTitle")}</p>
            <p className="mt-2 whitespace-pre-wrap leading-7 text-ink-700">{s.note}</p>
          </div>
        )}
      </section>

      {/* Map */}
      {view.map && (
        <section aria-labelledby="map-title" className="overflow-hidden rounded-sm border border-porcelain-300 bg-white shadow-sm print:break-inside-avoid">
          <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4">
            <h2 id="map-title" className="flex items-center gap-2 text-lg font-semibold">
              <Navigation aria-hidden="true" className="size-5 text-signal-600" /> {t("mapTitle")}
            </h2>
            {view.map.ship && <p className="text-sm text-steel-500">{t("mapEstimated")}</p>}
          </div>
          <TrackMap
            data={view.map}
            labels={COUNTRY_LABELS.map(({ x, y, rank, names }) => ({ x, y, rank, name: names[locale] ?? names.en! }))}
            text={{ zoomIn: t("zoomIn"), zoomOut: t("zoomOut"), ship: t("vessel") }}
          />
          {view.map.ship && <p className="px-6 py-3 text-xs text-steel-500">{t("mapNote")}</p>}
        </section>
      )}

      {/* Timeline and history */}
      <section aria-labelledby="progress-title" className="rounded-sm border border-porcelain-300 bg-white p-6 shadow-sm sm:p-8 print:break-inside-avoid">
        <h2 id="progress-title" className="flex items-center gap-2 text-lg font-semibold">
          <MapPin aria-hidden="true" className="size-5 text-signal-600" /> {t("progress")}
        </h2>
        <ol className="mt-7">
          {SHIPMENT_STEPS.map((step, i) => {
            const Icon = STEP_ICONS[step];
            const done = i < reached || (i === reached && step === "delivered");
            const current = i === reached && !done;
            return (
              <li key={step} className="relative flex gap-5 pb-8 last:pb-0" aria-current={current ? "step" : undefined}>
                {i < SHIPMENT_STEPS.length - 1 && <span aria-hidden="true" className={cn("absolute start-[23px] top-12 h-[calc(100%-3rem)] w-0.5", i < reached ? "bg-emerald-500" : "bg-porcelain-300")} />}
                <span
                  aria-hidden="true"
                  className={cn(
                    "relative flex size-12 shrink-0 items-center justify-center rounded-full",
                    done ? "bg-emerald-600 text-white" : current ? "bg-emerald-700 text-white ring-[6px] ring-emerald-100" : "bg-porcelain-100 text-steel-400",
                  )}
                >
                  <Icon className="size-5" strokeWidth={1.8} />
                </span>
                <div className="min-w-0 pt-1">
                  <p className={cn("flex flex-wrap items-center gap-2 text-lg font-semibold", done || current ? "text-emerald-800" : "text-steel-400")}>
                    {t(`steps.${step}.title`)}
                    {current && <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">{t("now")}</span>}
                    {s.steps[step] && i <= reached && <span className="text-sm font-normal text-steel-500">· {day(s.steps[step])}</span>}
                  </p>
                  <p className={cn("mt-1 text-sm leading-6", done || current ? "text-steel-500" : "text-steel-400/80")}>{t(`steps.${step}.body`)}</p>
                  {current && location && (
                    <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                      <MapPin aria-hidden="true" className="size-4" /> {location}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        {history.length > 0 && (
          <>
            <h3 className="label-mono mt-10 border-t border-porcelain-300 pt-6 text-steel-500">{t("history")}</h3>
            <ul className="mt-4 space-y-3">
              {history.map((h, i) => (
                <li key={`${h.date}-${i}`} className="flex gap-3 text-sm">
                  <span aria-hidden="true" className={cn("mt-1.5 size-2 shrink-0 rounded-full", i === 0 ? "bg-emerald-500" : "bg-porcelain-300")} />
                  <span>
                    <span className="font-medium">{t(`steps.${h.status}.title`)}</span>
                    {h.location && <span className="text-steel-500"> — {h.location}</span>}
                    <span className="ms-2 text-steel-400">{day(h.date)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="flex flex-col items-start justify-between gap-5 rounded-sm bg-ink-900 p-6 text-white sm:flex-row sm:items-center sm:p-8 print:hidden">
        <h2 className="text-lg font-semibold">{t("question")}</h2>
        <div className="flex flex-wrap gap-3">
          <a href={whatsappLink(company.contact.whatsapp, t("whatsappMessage", { code: s.code }))} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xs bg-[#25D366] px-5 text-sm font-medium text-ink-950 hover:brightness-95">
            <WhatsAppIcon className="size-4" /> {t("whatsapp")}
          </a>
          <ButtonLink href="/contact" variant="outline-light" size="sm" className="h-11">{t("contact")}</ButtonLink>
        </div>
      </section>
    </div>
  );
}
