import Link from "next/link";
import { archivo } from "./fonts";

// Rendered for URLs outside any locale segment. Localized 404s live in app/[locale]/not-found.tsx.
export default function GlobalNotFound() {
  return (
    <html lang="en" className={archivo.variable}>
      <body className="bg-ink-900 text-white">
        <main className="container-site flex min-h-dvh flex-col justify-center py-24">
          <p className="label-mono text-signal-500">404</p>
          <h1 className="font-expanded mt-4 text-display-lg font-semibold">Page not found</h1>
          <p className="mt-4 max-w-lg text-steel-300">The page you are looking for may have moved since we launched our new website.</p>
          <Link href="/" className="mt-8 inline-flex w-fit items-center gap-2 border-b border-white/40 pb-1 font-medium hover:border-white">
            Go to the homepage
          </Link>
        </main>
      </body>
    </html>
  );
}
