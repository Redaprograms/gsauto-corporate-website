import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Background mosaic of vehicle photography behind the home hero. Purely
 * decorative (empty alt), slowly drifting unless reduced motion is preferred.
 */
export function HeroMosaic({ images }: { images: string[] }) {
  // Twelve tiles in a 4 × 3 grid with a few wide tiles for rhythm.
  const tiles = Array.from({ length: 12 }, (_, i) => images[i % Math.max(images.length, 1)]).filter(Boolean) as string[];
  const wide = new Set([0, 5, 10]);
  return (
    <div aria-hidden="true" className="absolute inset-0 -z-20 overflow-hidden">
      <div className="animate-drift absolute -inset-[6%] grid grid-cols-3 grid-rows-4 gap-1.5 opacity-60 md:grid-cols-5 md:grid-rows-3">
        {tiles.map((src, i) => (
          <div key={i} className={cn("relative overflow-hidden bg-ink-800", wide.has(i) && "md:col-span-2")}>
            <Image src={src} alt="" fill sizes="(max-width: 768px) 34vw, 28vw" className="object-cover grayscale-[35%]" priority={i < 4} />
          </div>
        ))}
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(7_9_13/0.55)_0%,rgb(7_9_13/0.88)_60%,rgb(7_9_13/0.97)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink-950 to-transparent" />
    </div>
  );
}
