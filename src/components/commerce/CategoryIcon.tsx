import { CarFront, Cog, Cpu, Lightbulb, PlugZap, Sofa, Wrench, type LucideIcon } from "lucide-react";
import type { MallCategory } from "@/types/commerce";

const ICONS: Record<MallCategory, LucideIcon> = {
  "ev-charging": PlugZap,
  "spare-parts": Cog,
  "tyres-wheels": CarFront,
  maintenance: Wrench,
  "body-lighting": Lightbulb,
  interior: Sofa,
  electronics: Cpu,
};

export function CategoryIcon({ category, className }: { category: MallCategory; className?: string }) {
  const Icon = ICONS[category];
  return <Icon aria-hidden="true" strokeWidth={1.25} className={className} />;
}
