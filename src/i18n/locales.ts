/**
 * Locale registry. Pure data (no Next.js imports) so it can be used anywhere,
 * including Node tests.
 */
export const locales = ["en", "zh", "fr", "ar", "ru"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export interface LocaleMeta {
  /** Name in its own language (shown in the language selector). */
  nativeName: string;
  /** English name (for screen-reader hints and docs). */
  englishName: string;
  dir: "ltr" | "rtl";
  /** BCP 47 tag used for <html lang> and hreflang. */
  hreflang: string;
  /** Open Graph locale. */
  ogLocale: string;
  /**
   * Translation review status.
   * - `source`  original copy (English)
   * - `draft`   complete draft translation awaiting native-speaker review
   * - `reviewed` approved by a native speaker on behalf of GSAUTO
   */
  status: "source" | "draft" | "reviewed";
}

export const localeMeta: Record<Locale, LocaleMeta> = {
  en: { nativeName: "English", englishName: "English", dir: "ltr", hreflang: "en", ogLocale: "en_US", status: "source" },
  zh: { nativeName: "简体中文", englishName: "Simplified Chinese", dir: "ltr", hreflang: "zh-Hans", ogLocale: "zh_CN", status: "draft" },
  fr: { nativeName: "Français", englishName: "French", dir: "ltr", hreflang: "fr", ogLocale: "fr_FR", status: "draft" },
  ar: { nativeName: "العربية", englishName: "Arabic", dir: "rtl", hreflang: "ar", ogLocale: "ar_AR", status: "draft" },
  ru: { nativeName: "Русский", englishName: "Russian", dir: "ltr", hreflang: "ru", ogLocale: "ru_RU", status: "draft" },
};

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}
