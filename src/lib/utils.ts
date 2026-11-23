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
export function vehicleReference(v: { legacyId?: string; slug: string }): string {
  return v.legacyId ? `GS-${v.legacyId}` : `GS-${v.slug.toUpperCase().slice(0, 12)}`;
}
