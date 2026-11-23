import { cn } from "@/lib/utils";

/**
 * Typographic placeholder wordmark.
 * TODO(company): replace with the official GSAUTO logo (SVG) — see docs/ASSETS.md.
 */
export function Wordmark({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  return (
    <span
      className={cn(
        "font-expanded inline-flex items-baseline gap-[0.18em] text-[1.25rem] leading-none font-bold tracking-[0.06em]",
        tone === "light" ? "text-white" : "text-ink-900",
        className,
      )}
      dir="ltr"
    >
      <span>GS</span>
      <span aria-hidden="true" className="inline-block h-[0.32em] w-[0.32em] translate-y-[-0.05em] bg-signal-600" />
      <span>AUTO</span>
    </span>
  );
}
