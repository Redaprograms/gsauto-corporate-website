import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

/**
 * Next.js 16 "proxy" (formerly middleware): resolves the locale from the URL
 * and rewrites/redirects accordingly.
 */
export default createMiddleware(routing);

export const config = {
  // Skip API routes, the admin page, Next internals, Vercel internals and files with an extension.
  matcher: ["/((?!api|admin|_next|_vercel|.*\\..*).*)"],
};
