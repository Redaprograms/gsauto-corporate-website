"use client";

import { useTransition, type FormEvent, type ReactNode } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";

/**
 * Catalog filter form. Without JavaScript it is a plain GET form; with
 * JavaScript it applies filters as soon as a checkbox or select changes,
 * using client-side navigation so the page does not reload.
 */
export function FilterForm({ action, className, children }: { action: string; className?: string; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  function apply(form: HTMLFormElement) {
    const data = new FormData(form);
    const query: Record<string, string> = {};
    for (const [key, value] of data.entries()) {
      const v = String(value).trim();
      if (!v) continue;
      query[key] = query[key] ? `${query[key]},${v}` : v;
    }
    startTransition(() => router.replace({ pathname, query }, { scroll: false }));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    apply(event.currentTarget);
  }

  function onChange(event: FormEvent<HTMLFormElement>) {
    const target = event.target as HTMLInputElement;
    if (target.type === "checkbox" || target.type === "radio" || target.tagName === "SELECT") apply(event.currentTarget);
  }

  return (
    <form action={action} method="get" onSubmit={onSubmit} onChange={onChange} aria-busy={pending} className={className} data-pending={pending || undefined}>
      {children}
    </form>
  );
}
