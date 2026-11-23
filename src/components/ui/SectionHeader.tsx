import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Props {
  index?: string;
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  action?: ReactNode;
  tone?: "light" | "dark";
  as?: "h1" | "h2";
  className?: string;
  id?: string;
}

/**
 * Editorial section header: numbered mono eyebrow over a hairline, an
 * expanded display title, optional lead paragraph and right-aligned action.
 */
export function SectionHeader({ index, eyebrow, title, lead, action, tone = "light", as = "h2", className, id }: Props) {
  const Heading = as;
  const dark = tone === "dark";
  return (
    <header className={cn("grid gap-x-12 gap-y-6 lg:grid-cols-12", className)}>
      <div className={cn("flex items-center gap-4 border-t pt-4 lg:col-span-12", dark ? "border-white/15" : "hairline")}>
        {index && <span className={cn("label-mono", dark ? "text-signal-500" : "text-signal-600")}>{index}</span>}
        <span className={cn("label-mono", dark ? "text-steel-300" : "text-steel-500")}>{eyebrow}</span>
      </div>
      <Heading
        id={id}
        className={cn(
          "font-semi-expanded text-display-lg font-semibold tracking-[-0.02em] lg:col-span-7",
          dark ? "text-white" : "text-ink-900",
        )}
      >
        {title}
      </Heading>
      {(lead || action) && (
        <div className="flex flex-col items-start justify-end gap-6 lg:col-span-4 lg:col-start-9">
          {lead && <p className={cn("text-[1.0625rem] leading-relaxed", dark ? "text-steel-300" : "text-steel-500")}>{lead}</p>}
          {action}
        </div>
      )}
    </header>
  );
}
