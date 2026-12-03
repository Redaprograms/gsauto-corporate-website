import type { Metadata } from "next";
import type { ReactNode } from "react";
import { archivo, plexMono } from "@/app/fonts";

export const metadata: Metadata = {
  title: "GSAUTO 网站管理 · Website admin",
  robots: { index: false, follow: false },
};

/** The admin page has its own document (Chinese first, English second). */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-Hans" className={`${archivo.variable} ${plexMono.variable}`}>
      <body className="min-h-dvh bg-porcelain-100 text-ink-900 antialiased">{children}</body>
    </html>
  );
}
