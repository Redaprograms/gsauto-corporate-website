import { cn } from "@/lib/utils";

/** Long, thin arrow used across CTAs. Mirrors automatically in RTL. */
export function Arrow({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 12"
      fill="none"
      className={cn(
        "flip-rtl h-3 w-6 shrink-0 transition-transform duration-300 ease-out group-hover/btn:translate-x-1 group-hover:translate-x-1 rtl:group-hover/btn:-translate-x-1 rtl:group-hover:-translate-x-1",
        className,
      )}
    >
      <path d="M0 6h22M17 1l5 5-5 5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
