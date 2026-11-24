import type { MetadataRoute } from "next";

/** Web app manifest: name and icons when the site is added to a phone's home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GSAUTO — Guangsheng Automobile Supply Chain",
    short_name: "GSAUTO",
    start_url: "/",
    display: "browser",
    background_color: "#ffffff",
    theme_color: "#1f4f85",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
