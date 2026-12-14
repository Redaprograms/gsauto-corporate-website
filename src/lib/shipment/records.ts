/**
 * Shipment tracking: what the staff enter on the admin page (发货 · Shipments)
 * and what a buyer sees on /track with their tracking number.
 *
 * Pure data and checks (no Node or Next.js imports), so the admin page, the
 * public page and the tests can all use it.
 */

/** The steps of a shipment, in order. */
export const SHIPMENT_STEPS = ["preparing", "loaded", "sailing", "arrived", "customs", "delivered"] as const;
export type ShipmentStep = (typeof SHIPMENT_STEPS)[number];

export interface Shipment {
  /** Tracking number given to the buyer, e.g. GS-7KQ2-M9XP. */
  code: string;
  status: ShipmentStep;
  /** The date (YYYY-MM-DD) each step was reached. */
  steps: Partial<Record<ShipmentStep, string>>;
  /** Who the shipment is for. Staff only: never shown on the website. */
  customer: string | null;
  /** What is shipped, e.g. "2 × BYD Song Plus 2024". Shown to the buyer. */
  cars: string | null;
  vessel: string | null;
  /** The ship's IMO number (7 digits), for the live position link. */
  imo: string | null;
  container: string | null;
  billOfLading: string | null;
  from: string | null;
  to: string | null;
  /** YYYY-MM-DD. */
  departure: string | null;
  /** Estimated arrival, YYYY-MM-DD. */
  eta: string | null;
  /** Where the shipment is now, as staff last wrote it (e.g. "Singapore, transshipment"). Shown to the buyer. */
  location: string | null;
  /** Every change of status or location, oldest first (dates YYYY-MM-DD). Shown to the buyer. */
  history: HistoryEntry[];
  /** A message for the buyer, shown on the tracking page. */
  note: string | null;
  /** Staff only: never shown on the website. */
  internalNote: string | null;
  /** The buyer's language: the tracking link sent to them opens in it. */
  language: string;
  createdAt: string;
  updatedAt: string;
}

export interface HistoryEntry {
  date: string;
  status: ShipmentStep;
  location: string | null;
}

/** What the tracking page may show: never the customer's name or the staff notes. */
export type PublicShipment = Omit<Shipment, "customer" | "internalNote" | "createdAt">;

export function publicView(shipment: Shipment): PublicShipment {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { customer, internalNote, createdAt, ...shown } = shipment;
  return shown;
}

// ------------------------------------------------------------ tracking numbers

/** No 0/O or 1/I, so a number read out on the phone cannot be mistyped. */
export const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const CODE = /^GS-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/;

export const isCode = (value: string) => CODE.test(value);

/** A new random tracking number (8 characters: about a trillion possibilities). */
export function newCode(randomBytes: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  const chars = [...randomBytes(8)].map((b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
  return `GS-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

/**
 * Reads a tracking number as a buyer may type it ("gs 7kq2 m9xp",
 * "7KQ2M9XP", "GS-7KQ2-M9XP"); null when it cannot be one.
 */
export function normalizeCode(input: string): string | null {
  let chars = input.toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (chars.length === 10 && chars.startsWith("GS")) chars = chars.slice(2);
  if (chars.length !== 8 || [...chars].some((c) => !CODE_ALPHABET.includes(c))) return null;
  return `GS-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

// ------------------------------------------------------------------- checks

/** An IMO ship number: 7 digits, the last one a check digit. */
export function validImo(value: string): boolean {
  if (!/^\d{7}$/.test(value)) return false;
  const digits = [...value].map(Number);
  const sum = digits.slice(0, 6).reduce((total, d, i) => total + d * (7 - i), 0);
  return sum % 10 === digits[6];
}

const CONTAINER_LETTERS: Record<string, number> = (() => {
  const values: Record<string, number> = {};
  let v = 10;
  for (const letter of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
    if (v % 11 === 0) v++;
    values[letter] = v++;
  }
  return values;
})();

/** A container number (ISO 6346): 4 letters, 6 digits and a check digit, e.g. CSQU3054383. */
export function validContainer(value: string): boolean {
  if (!/^[A-Z]{3}[UJZ]\d{7}$/.test(value)) return false;
  const sum = [...value.slice(0, 10)].reduce((total, c, i) => total + (CONTAINER_LETTERS[c] ?? Number(c)) * 2 ** i, 0);
  return (sum % 11) % 10 === Number(value[10]);
}

/** Text that contains what looks like a VIN (17 letters and digits): never shown on the website. */
export function containsVin(text: string): boolean {
  return (text.toUpperCase().match(/\b[A-HJ-NPR-Z0-9]{17}\b/g) ?? []).some((word) => /\d/.test(word) && /[A-Z]/.test(word));
}

/**
 * The dates of the steps after a status change: the new step gets today's
 * date (unless it has one), later steps lose theirs.
 */
export function stepDates(previous: Shipment["steps"], status: ShipmentStep, today: string): Shipment["steps"] {
  const reached = SHIPMENT_STEPS.indexOf(status);
  const steps: Shipment["steps"] = {};
  SHIPMENT_STEPS.forEach((step, i) => {
    if (i < reached && previous[step]) steps[step] = previous[step];
  });
  steps[status] = previous[status] ?? today;
  return steps;
}

/**
 * The history after a save: a new line when the status or the location
 * changes (or on the first save). At most 60 lines are kept.
 */
export function nextHistory(previous: Shipment | undefined, status: ShipmentStep, location: string | null, today: string): HistoryEntry[] {
  const history = previous?.history ?? [];
  const last = history.at(-1);
  if (last && last.status === status && last.location === location) return history;
  return [...history, { date: today, status, location }].slice(-60);
}

/** A page showing the ship's live position (free, no account needed). */
export function liveShipLink(shipment: Pick<Shipment, "vessel" | "imo">): string | null {
  if (shipment.imo) return `https://www.vesselfinder.com/vessels/details/${shipment.imo}`;
  if (shipment.vessel) return `https://www.vesselfinder.com/vessels?name=${encodeURIComponent(shipment.vessel)}`;
  return null;
}
