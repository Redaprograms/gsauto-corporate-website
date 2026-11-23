import type { ReactNode } from "react";
import "@/styles/globals.css";

// The real root layout lives in app/[locale]/layout.tsx (it owns <html lang dir>).
// This pass-through exists so app/not-found.tsx can render for non-locale URLs.
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
