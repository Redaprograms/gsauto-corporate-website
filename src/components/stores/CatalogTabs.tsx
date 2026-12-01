import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** "Vehicles | Stores" switch shown under the catalog and stores headers. */
export async function CatalogTabs({ active }: { active: "vehicles" | "stores" }) {
  const nav = await getTranslations("nav");
  const tabs = [
    { key: "vehicles", href: "/vehicles", label: nav("vehicles") },
    { key: "stores", href: "/stores", label: nav("stores") },
  ] as const;
  return (
    <div className="border-b border-porcelain-300 bg-white">
      <nav aria-label={nav("vehicles")} className="container-site flex gap-8">
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={tab.key === active ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 py-4 text-base font-medium transition-colors",
              tab.key === active ? "border-signal-600 text-ink-900" : "border-transparent text-steel-500 hover:text-ink-900",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
