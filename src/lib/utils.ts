/** Join class names, skipping falsy values. */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

/** "BYD Song PLUS DM-i" style display name. */
export function vehicleName(v: { brand: string; model: string }): string {
  // Avoid "MG MG4 EV" — some model names already contain the brand.
  return v.model.toLowerCase().startsWith(v.brand.toLowerCase()) ? v.model : `${v.brand} ${v.model}`;
}

/** URL-safe slug: "Mercedes-Benz" → "mercedes-benz", "GAC Aion" → "gac-aion". */
export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Short, human-readable reference code for a vehicle, e.g. "GS-11001785". */
export function vehicleReference(v: { legacyId?: string; reference?: string; slug: string; stock?: { id: string } }): string {
  if (v.stock) return v.stock.id;
  if (v.reference) return v.reference;
  return v.legacyId ? `GS-${v.legacyId}` : `GS-${v.slug.toUpperCase().slice(0, 12)}`;
}

/**
 * Locale-aware number, e.g. 5000 → "5,000" (en), "5 000" (fr, ru).
 * Arabic keeps Western digits, matching the phone numbers and model names.
 */
export function formatNumber(locale: string, value: number): string {
  return new Intl.NumberFormat(locale === "ar" ? "ar-u-nu-latn" : locale).format(value);
}
