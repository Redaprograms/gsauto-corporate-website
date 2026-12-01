import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { legacyRedirects } from "./src/lib/legacy-redirects";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Do not write instruction files for code tools (AGENTS.md) into the project.
  agentRules: false,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85],
    deviceSizes: [420, 640, 828, 1080, 1280, 1600, 2048],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // 301 redirects from the legacy auto.gs.cn URL structure, so existing search
  // rankings, bookmarks and shared links keep working after the switch-over.
  async redirects() {
    return legacyRedirects();
  },
};

export default withNextIntl(nextConfig);
