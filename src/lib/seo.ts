import type { Metadata } from "next";
import { company } from "@/content/company";
import { localeMeta, locales, type Locale } from "@/i18n/locales";
import { absoluteUrl, isIndexable, languageAlternates, localizedPath, siteUrl } from "@/lib/site";

interface PageMetaInput {
  locale: Locale;
  /** Route path without locale prefix, e.g. "/vehicles/byd-han-ev". */
  path: string;
  title: string;
  description: string;
  /** Absolute or root-relative image path for Open Graph. */
  image?: { url: string; width?: number; height?: number; alt?: string };
  type?: "website" | "article";
  publishedTime?: string;
  /** Force noindex (e.g. filtered catalog pages, previews). */
  noindex?: boolean;
  /** Use the title as-is (skip the "· GSAUTO" template). */
  absoluteTitle?: boolean;
}

export function pageMetadata(input: PageMetaInput): Metadata {
  const { locale, path, title, description, image, type = "website" } = input;
  const url = absoluteUrl(localizedPath(locale, path));
  const ogImage = image
    ? { ...image, url: image.url.startsWith("http") ? image.url : absoluteUrl(image.url) }
    : undefined;
  const index = isIndexable && !input.noindex;

  return {
    title: input.absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: url, languages: languageAlternates(path) },
    openGraph: {
      type,
      url,
      title,
      description,
      siteName: "GSAUTO",
      locale: localeMeta[locale].ogLocale,
      alternateLocale: locales.filter((l) => l !== locale).map((l) => localeMeta[l].ogLocale),
      ...(ogImage ? { images: [ogImage] } : {}),
      ...(input.publishedTime ? { publishedTime: input.publishedTime } : {}),
    },
    twitter: { card: "summary_large_image", title, description, ...(ogImage ? { images: [ogImage.url] } : {}) },
    robots: index ? { index: true, follow: true } : { index: false, follow: false, nocache: true },
  };
}

// ---------------------------------------------------------------------------
// Structured data (schema.org JSON-LD)
// ---------------------------------------------------------------------------

export function organizationJsonLd() {
  const { contact, address } = company;
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteUrl}/#organization`,
    name: company.legalName,
    alternateName: [company.brand, company.shortName],
    url: siteUrl,
    logo: `${siteUrl}/icon-512.png`,
    email: contact.email,
    telephone: contact.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: address.street,
      addressLocality: `${address.city}, ${address.district}`,
      addressRegion: address.region,
      postalCode: address.postalCode,
      addressCountry: address.countryCode,
    },
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "sales",
        telephone: contact.phone,
        email: contact.email,
        availableLanguage: ["English", "Chinese"],
        hoursAvailable: {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: [...contact.hours.days],
          opens: contact.hours.opens,
          closes: contact.hours.closes,
        },
      },
    ],
  };
}

export function websiteJsonLd(locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    url: siteUrl,
    name: "GSAUTO",
    inLanguage: localeMeta[locale].hreflang,
    publisher: { "@id": `${siteUrl}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: `${absoluteUrl(localizedPath(locale, "/vehicles"))}?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbJsonLd(locale: Locale, items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(localizedPath(locale, item.path)),
    })),
  };
}
