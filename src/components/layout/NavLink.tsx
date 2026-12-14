"use client";

import type { ReactNode } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** Header nav link with an active indicator (route prefix match). */
export function NavLink({ href, children }: { href: string; children: ReactNode }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative whitespace-nowrap py-2 text-[0.9375rem] font-medium transition-colors duration-200",
        "after:absolute after:inset-x-0 after:-bottom-px after:h-px after:origin-left after:scale-x-0 after:bg-signal-500 after:transition-transform after:duration-300 hover:after:scale-x-100 rtl:after:origin-right",
        active ? "text-white after:scale-x-100" : "text-steel-200 hover:text-white",
      )}
    >
      {children}
    </Link>
  );
}
