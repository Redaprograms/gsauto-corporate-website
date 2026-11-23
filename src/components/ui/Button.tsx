import type { ComponentProps, ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type Variant = "primary" | "dark" | "light" | "outline" | "outline-light" | "text" | "text-light";
type Size = "md" | "lg" | "sm";

const base =
  "group/btn inline-flex items-center justify-center gap-3 font-medium tracking-[-0.005em] transition-[background-color,color,border-color,box-shadow] duration-200 ease-out disabled:pointer-events-none disabled:opacity-50 select-none";

const variants: Record<Variant, string> = {
  primary: "bg-signal-600 text-white hover:bg-signal-700 rounded-xs",
  dark: "bg-ink-900 text-white hover:bg-ink-700 rounded-xs",
  light: "bg-white text-ink-900 hover:bg-porcelain-200 rounded-xs",
  outline: "border border-ink-900/25 text-ink-900 hover:border-ink-900 hover:bg-ink-900 hover:text-white rounded-xs",
  "outline-light": "border border-white/30 text-white hover:border-white hover:bg-white hover:text-ink-900 rounded-xs",
  text: "text-ink-900 underline-offset-[6px] decoration-1 hover:underline !gap-2 !px-0",
  "text-light": "text-white underline-offset-[6px] decoration-1 hover:underline !gap-2 !px-0",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-12 px-6 text-[0.9375rem]",
  lg: "h-14 px-8 text-base",
};

export function buttonClasses(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

interface CommonProps {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
}

/** Internal, locale-aware link styled as a button. */
export function ButtonLink({
  variant,
  size,
  className,
  children,
  ...props
}: CommonProps & Omit<ComponentProps<typeof Link>, "className" | "children">) {
  return (
    <Link className={buttonClasses(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}

/** External link (WhatsApp, mailto, tel…) styled as a button. */
export function ButtonAnchor({
  variant,
  size,
  className,
  children,
  ...props
}: CommonProps & Omit<ComponentProps<"a">, "className" | "children">) {
  return (
    <a className={buttonClasses(variant, size, className)} {...props}>
      {children}
    </a>
  );
}

export function Button({
  variant,
  size,
  className,
  children,
  ...props
}: CommonProps & Omit<ComponentProps<"button">, "className" | "children">) {
  return (
    <button className={buttonClasses(variant, size, className)} {...props}>
      {children}
    </button>
  );
}
