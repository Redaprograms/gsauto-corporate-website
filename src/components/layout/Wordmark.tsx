import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * GSAUTO logo: the round GS mark (public/images/site/logo-mark.png, built
 * from the company's logo by scripts/build-logo.mjs) followed by the name.
 * Sizes follow the font size of `className` (the mark is 1.75em).
 */
export function Wordmark({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  return (
    <span
      className={cn(
        "font-expanded inline-flex items-center gap-[0.5em] text-[1.25rem] leading-none font-bold tracking-[0.06em]",
        tone === "light" ? "text-white" : "text-ink-900",
        className,
      )}
      dir="ltr"
    >
      <Image src="/images/site/logo-mark.png" alt="" width={512} height={512} priority className="size-[1.75em] shrink-0" />
      <span className="inline-flex items-baseline gap-[0.18em]">
        <span>GS</span>
        <span aria-hidden="true" className={cn("inline-block h-[0.32em] w-[0.32em] translate-y-[-0.05em]", tone === "light" ? "bg-signal-500" : "bg-signal-600")} />
        <span>AUTO</span>
      </span>
    </span>
  );
}
