import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export interface Crumb {
  label: string;
  href?: string;
}

export async function Breadcrumbs({ items, tone = "dark" }: { items: Crumb[]; tone?: "dark" | "light" }) {
  const t = await getTranslations("nav");
  return (
    <nav aria-label={t("breadcrumb")}>
      <ol className={cn("label-mono flex flex-wrap items-center gap-x-3 gap-y-1", tone === "dark" ? "text-steel-300" : "text-steel-500")}>
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-3">
            {i > 0 && <span aria-hidden="true" className="opacity-50">/</span>}
            {item.href ? (
              <Link href={item.href} className={cn("transition-colors", tone === "dark" ? "hover:text-white" : "hover:text-ink-900")}>
                <bdi>{item.label}</bdi>
              </Link>
            ) : (
              <span aria-current="page" className={tone === "dark" ? "text-white" : "text-ink-900"}>
                {/* <bdi>: a Latin name such as "Corolla E+" keeps its own direction in Arabic. */}
                <bdi>{item.label}</bdi>
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
