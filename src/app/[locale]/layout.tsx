import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { archivo, plexArabic, plexMono, plexSans } from "@/app/fonts";
import { ContactDock } from "@/components/layout/ContactDock";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { NavigationTracker } from "@/components/ui/BackButton";
import { JsonLd } from "@/components/seo/JsonLd";
import { localeMeta, type Locale } from "@/i18n/locales";
import { routing } from "@/i18n/routing";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo";
import { isIndexable, siteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/**
 * Only the 5 languages exist: any other first part of the address (bots try
 * /xmlrpc.php, /wp-login.php…) is "not found" at once, instead of rendering
 * a page with an unknown language, which failed with an error.
 */
export const dynamicParams = false;

export const viewport: Viewport = {
  themeColor: "#0c1016",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: new URL(siteUrl),
    title: { default: t("defaultTitle"), template: t("titleTemplate") },
    description: t("defaultDescription"),
    applicationName: "GSAUTO",
    formatDetection: { telephone: false, email: false, address: false },
    robots: isIndexable ? { index: true, follow: true } : { index: false, follow: false },
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
        { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
      ],
      apple: "/apple-touch-icon.png",
    },
    manifest: "/manifest.webmanifest",
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const meta = localeMeta[locale as Locale];
  const messages = await getMessages();
  const t = await getTranslations({ locale, namespace: "nav" });

  return (
    <html
      lang={meta.hreflang}
      dir={meta.dir}
      // The CSS scrolls smoothly (in-page links, "Back to top"); this tells
      // Next.js to jump instantly to the top when a new page opens instead.
      data-scroll-behavior="smooth"
      className={cn(archivo.variable, plexMono.variable, locale === "ar" && plexArabic.variable, locale === "ru" && plexSans.variable)}
    >
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only z-[100] bg-signal-600 px-4 py-3 font-medium text-white focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
        >
          {t("skipToContent")}
        </a>
        <NextIntlClientProvider messages={pickClientMessages(messages)}>
          {/* Remembers the pages visited, for the "Back" buttons. Reads the URL, hence the Suspense boundary. */}
          <Suspense fallback={null}>
            <NavigationTracker />
          </Suspense>
          <Header />
          <main id="main" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <Footer />
          <ContactDock />
        </NextIntlClientProvider>
        <JsonLd data={[organizationJsonLd(), websiteJsonLd(locale as Locale)]} />
      </body>
    </html>
  );
}

/** Only ship the namespaces client components need (keeps the HTML payload small). */
const CLIENT_NAMESPACES = ["nav", "common", "topbar", "form", "catalog", "vehicle", "bodyTypes", "powertrains", "price", "bid", "dock", "saved", "maps"] as const;
function pickClientMessages(messages: Record<string, unknown>) {
  return Object.fromEntries(CLIENT_NAMESPACES.filter((ns) => ns in messages).map((ns) => [ns, messages[ns]]));
}
