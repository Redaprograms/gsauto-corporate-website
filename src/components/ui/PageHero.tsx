import Image from "next/image";
import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "@/components/ui/Breadcrumbs";
import { cn } from "@/lib/utils";

interface Props {
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  image?: string;
  breadcrumbs?: Crumb[];
  children?: ReactNode;
  className?: string;
}

/** Dark page header with optional background photo, used by inner pages. */
export function PageHero({ eyebrow, title, lead, image, breadcrumbs, children, className }: Props) {
  return (
    <header className={cn("relative isolate overflow-hidden bg-ink-950 text-white", className)}>
      {image && (
        <>
          <Image src={image} alt="" fill priority sizes="100vw" className="-z-20 object-cover opacity-40" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink-950 via-ink-950/85 to-ink-950/30 rtl:bg-gradient-to-l" />
        </>
      )}
      {!image && (
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_85%_20%,rgb(191_58_32/0.22),transparent_45%)]" />
      )}
      <div className="container-site py-14 lg:py-20">
        {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
        <p className={cn("label-mono text-signal-500", breadcrumbs && "mt-10")}>{eyebrow}</p>
        <h1 className="font-semi-expanded mt-5 max-w-4xl text-display-xl font-semibold tracking-[-0.025em]">{title}</h1>
        {lead && <p className="mt-6 max-w-2xl text-lg leading-8 text-steel-300">{lead}</p>}
        {children}
      </div>
    </header>
  );
}
