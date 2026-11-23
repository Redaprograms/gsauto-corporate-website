import { Archivo, IBM_Plex_Mono, IBM_Plex_Sans, IBM_Plex_Sans_Arabic } from "next/font/google";

/** Display & UI — variable weight and width (the width axis gives the expanded display style). */
export const archivo = Archivo({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  display: "swap",
  variable: "--font-archivo",
});

/** Technical labels, specification figures. */
export const plexMono = IBM_Plex_Mono({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-plex-mono",
});

/** Arabic. Only preloaded on Arabic pages (see [locale]/layout.tsx). */
export const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-plex-arabic",
  preload: false,
});

/** Cyrillic. Archivo has no Cyrillic glyphs. Only preloaded on Russian pages. */
export const plexSans = IBM_Plex_Sans({
  subsets: ["latin", "cyrillic"],
  axes: ["wdth"],
  display: "swap",
  variable: "--font-plex-sans",
  preload: false,
});
