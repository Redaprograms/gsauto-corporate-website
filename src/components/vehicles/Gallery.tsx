"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

interface GalleryImage {
  src: string;
  alt: string;
}

/** Main image with thumbnails, arrow buttons and keyboard navigation. */
export function Gallery({ images, badge }: { images: GalleryImage[]; badge?: string }) {
  const t = useTranslations("vehicle");
  const [index, setIndex] = useState(0);
  const count = images.length;
  const go = (delta: number) => setIndex((i) => (i + delta + count) % count);
  const current = images[index];

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const rtl = document.documentElement.dir === "rtl";
    if (event.key === "ArrowRight") go(rtl ? -1 : 1);
    if (event.key === "ArrowLeft") go(rtl ? 1 : -1);
  }

  if (!current) return <div className="aspect-[4/3] rounded-sm bg-porcelain-200" />;

  return (
    <div role="region" aria-roledescription="carousel" aria-label={t("gallery")} onKeyDown={onKeyDown}>
      <div className="group relative aspect-[4/3] overflow-hidden rounded-sm bg-porcelain-200">
        {images.map((image, i) => (
          <Image
            key={image.src}
            src={image.src}
            alt={image.alt}
            fill
            priority={i === 0}
            sizes="(max-width: 1024px) 100vw, 62vw"
            aria-hidden={i !== index}
            className={cn("object-cover transition-opacity duration-500", i === index ? "opacity-100" : "opacity-0")}
          />
        ))}
        {badge && <span className="absolute start-4 top-4 rounded-xs bg-ink-950/80 px-2.5 py-1 text-xs text-white backdrop-blur">{badge}</span>}
        {count > 1 && (
          <>
            <span className="absolute bottom-4 end-4 rounded-full bg-ink-950/70 px-3 py-1 font-mono text-xs text-white backdrop-blur" aria-live="polite">
              {t("galleryImage", { index: index + 1, total: count })}
            </span>
            <button type="button" onClick={() => go(-1)} aria-label={t("previousImage")} className="absolute start-4 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink-900 opacity-0 shadow-lift transition-opacity focus-visible:opacity-100 group-hover:opacity-100">
              <ChevronLeft aria-hidden="true" className="flip-rtl size-5" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label={t("nextImage")} className="absolute end-4 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink-900 opacity-0 shadow-lift transition-opacity focus-visible:opacity-100 group-hover:opacity-100">
              <ChevronRight aria-hidden="true" className="flip-rtl size-5" />
            </button>
          </>
        )}
      </div>
      {count > 1 && (
        <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-6">
          {images.map((image, i) => (
            <button
              key={image.src}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={t("showImage", { index: i + 1 })}
              aria-current={i === index ? "true" : undefined}
              className={cn("relative aspect-[4/3] overflow-hidden rounded-xs ring-2 ring-offset-2 ring-offset-porcelain-100 transition", i === index ? "ring-signal-600" : "ring-transparent opacity-70 hover:opacity-100")}
            >
              <Image src={image.src} alt="" fill sizes="120px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
