/**
 * What the tracking page shows for a shipment: the route on the map, the
 * ship's estimated position, the days left; and the example shipment.
 */
import { project } from "./geo.ts";
import { alongRoute, findPort, PORTS, routeKm, seaRoute, type RoutePoint } from "./ports.ts";
import { SHIPMENT_STEPS, type HistoryEntry, type PublicShipment, type ShipmentStep } from "./records.ts";

const DAY = 24 * 3600 * 1000;
const dayNumber = (date: string) => Math.floor(Date.parse(`${date.slice(0, 10)}T00:00:00Z`) / DAY);
const dateOf = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);

/** Today in China (YYYY-MM-DD). */
export const todayInChina = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(now);

export interface MapData {
  /** The route in map units. */
  route: [number, number][];
  from: { name: string; at: [number, number] };
  to: { name: string; at: [number, number] };
  /** The ship's estimated position (null: not at sea, or no dates to estimate it). */
  ship: [number, number] | null;
}

export interface TrackingView {
  map: MapData | null;
  /** The last place the ship has passed (a key of track.places), estimated from the dates. */
  passed: string | null;
  /** Days until the estimated arrival (sailing only). */
  daysLeft: number | null;
}

const shortName = (name: string) => name.split(/[,，]/)[0]!.trim();

/** Share of the voyage done today, from the dates (null when they are missing). */
function voyageFraction(s: Pick<PublicShipment, "status" | "departure" | "eta">, today: string): number | null {
  const step = SHIPMENT_STEPS.indexOf(s.status);
  if (step < SHIPMENT_STEPS.indexOf("sailing")) return 0;
  if (step > SHIPMENT_STEPS.indexOf("sailing")) return 1;
  if (!s.departure || !s.eta) return null;
  const total = dayNumber(s.eta) - dayNumber(s.departure);
  if (total <= 0) return 0.5;
  return Math.max(0.03, Math.min(0.97, (dayNumber(today) - dayNumber(s.departure)) / total));
}

export function trackingView(s: PublicShipment, today: string): TrackingView {
  const from = findPort(s.from);
  const to = findPort(s.to);
  const fraction = voyageFraction(s, today);
  const daysLeft = s.status === "sailing" && s.eta ? dayNumber(s.eta) - dayNumber(today) : null;
  if (!from || !to || from.id === to.id) return { map: null, passed: null, daysLeft };

  const route = seaRoute(from, to);
  const position = fraction === null ? null : alongRoute(route, fraction);
  const xy = (p: RoutePoint["at"]) => project(p[0], p[1]);
  return {
    map: {
      route: route.map((p) => xy(p.at)),
      from: { name: shortName(s.from ?? from.name), at: xy(route[0]!.at) },
      to: { name: shortName(s.to ?? to.name), at: xy(route.at(-1)!.at) },
      ship: s.status === "sailing" && position ? xy(position.at) : null,
    },
    passed: s.status === "sailing" ? (position?.passed ?? null) : null,
    daysLeft,
  };
}

// ---------------------------------------------------------------- example

/** The example shown to visitors (no real shipment has this number). */
export const EXAMPLE_CODE = "GS-EXAMPLE";

export const isExampleCode = (typed: string) => ["GSEXAMPLE", "EXAMPLE"].includes(typed.toUpperCase().replace(/[^A-Z]/g, ""));

export interface ExampleText {
  from: string;
  to: string;
  yard: string;
  port: string;
  departed: string;
  /** The name of a place at sea, from its key. */
  place: (key: string) => string;
}

/**
 * A shipment from our yard to Dubai, always mid-voyage: its dates move with
 * today's date, and its history lists the places passed so far.
 */
export function exampleShipment(today: string, text: ExampleText): PublicShipment {
  const t = dayNumber(today);
  const from = PORTS.find((p) => p.id === "nansha")!;
  const to = PORTS.find((p) => p.id === "jebelali")!;
  const departure = t - 9;
  const eta = t + 13;
  const route = seaRoute(from, to);
  const total = routeKm(route);

  const history: HistoryEntry[] = [
    { date: dateOf(t - 16), status: "preparing", location: text.yard },
    { date: dateOf(t - 10), status: "loaded", location: text.port },
    { date: dateOf(departure), status: "sailing", location: text.departed },
  ];
  // The day each named place on the way is passed, until today.
  let km = 0;
  let last = "";
  for (let i = 1; i < route.length; i++) {
    km += routeKm([route[i - 1]!, route[i]!]);
    const place = route[i]!.place;
    if (!place || place === last) continue;
    last = place;
    const day = departure + Math.round((km / total) * (eta - departure));
    if (day > t) break;
    if (day > departure) history.push({ date: dateOf(day), status: "sailing", location: text.place(place) });
  }
  const steps: Partial<Record<ShipmentStep, string>> = { preparing: dateOf(t - 16), loaded: dateOf(t - 10), sailing: dateOf(departure) };

  return {
    code: EXAMPLE_CODE,
    status: "sailing",
    steps,
    cars: "6 × BYD Song Plus DM-i",
    vessel: null,
    imo: null,
    container: null,
    billOfLading: null,
    from: text.from,
    to: text.to,
    departure: dateOf(departure),
    eta: dateOf(eta),
    location: null,
    history,
    note: null,
    language: "en",
    updatedAt: `${today}T08:00:00.000Z`,
  };
}
