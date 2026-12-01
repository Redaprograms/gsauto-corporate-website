"use client";

import { ArrowLeft } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/**
 * In-site browsing history, so "Back" can return to the page the visitor came
 * from. Entries are pages without their language prefix: switching language
 * on a page does not count as a new page.
 */
interface Entry {
  path: string;
  locale: string;
  /** The language changed while on this page: the browser's previous entry is the same page. */
  switchedLanguage: boolean;
}
const visited: Entry[] = [];

function record(path: string, locale: string) {
  const current = visited.at(-1);
  if (current?.path === path) {
    if (current.locale !== locale) Object.assign(current, { locale, switchedLanguage: true });
    return;
  }
  // The browser's own Back button (or ours) returned to the previous page.
  if (visited.at(-2)?.path === path) {
    visited.pop();
    const previous = visited.at(-1)!;
    if (previous.locale !== locale) Object.assign(previous, { locale, switchedLanguage: true });
    return;
  }
  visited.push({ path, locale, switchedLanguage: false });
}

/** Mounted once in the layout: records each page the visitor opens. */
export function NavigationTracker() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const locale = useLocale();
  useEffect(() => {
    record(search ? `${pathname}?${search}` : pathname, locale);
  }, [pathname, search, locale]);
  return null;
}

/**
 * "Back" link. Returns to the previous page of this site like the browser's
 * Back button (keeping the catalog's filters and scroll position). A visitor
 * who arrived directly, from a search engine or a shared link, goes to
 * `fallback` instead of leaving the site. Without JavaScript it is a plain
 * link to `fallback`.
 */
export function BackButton({ fallback, className }: { fallback: string; className?: string }) {
  const t = useTranslations("common");
  const router = useRouter();
  return (
    <Link
      href={fallback}
      onClick={(event) => {
        const previous = visited.at(-2);
        if (!previous || event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        // After a language switch the browser's previous entry is this same
        // page in the other language, so open the previous page instead.
        if (visited.at(-1)?.switchedLanguage) router.push(previous.path);
        else router.back();
      }}
      className={cn("group inline-flex items-center gap-2 text-sm font-medium text-ink-900 transition-colors hover:text-signal-600", className)}
    >
      <ArrowLeft aria-hidden="true" className="size-4 transition-transform group-hover:-translate-x-0.5 rtl:rotate-180 rtl:group-hover:translate-x-0.5" />
      {t("back")}
    </Link>
  );
}
