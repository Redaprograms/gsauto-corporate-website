"use client";

import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { cn } from "@/lib/utils";

interface GalleryImage {
  src: string;
  alt: string;
}

/** A horizontal swipe of at least this many pixels changes the photo. */
const SWIPE = 40;

/**
 * Main image with thumbnails, arrow buttons, keyboard navigation and swipe.
 * Clicking the photo opens it full screen (a native <dialog>: Esc closes it,
 * focus stays inside), with the same arrows, keys and swipe.
 */
export function Gallery({ images, badge }: { images: GalleryImage[]; badge?: string }) {
  const t = useTranslations("vehicle");
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const swipeStart = useRef<number | null>(null);
  // A swipe ends with a click: it must not also open the full-screen view.
  const justSwiped = useRef(false);
  const count = images.length;
  const go = (delta: number) => setIndex((i) => (i + delta + count) % count);
  const current = images[index];

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const rtl = document.documentElement.dir === "rtl";
    if (event.key === "ArrowRight") go(rtl ? -1 : 1);
    if (event.key === "ArrowLeft") go(rtl ? 1 : -1);
  }
  // Swipe left shows the next photo (the previous one in right-to-left pages).
  const onPointerDown = (event: PointerEvent) => {
    justSwiped.current = false;
    if (event.pointerType !== "mouse") swipeStart.current = event.clientX;
  };
  const onPointerUp = (event: PointerEvent) => {
    if (swipeStart.current === null) return;
    const dx = event.clientX - swipeStart.current;
    swipeStart.current = null;
    if (Math.abs(dx) < SWIPE || count < 2) return;
    const rtl = document.documentElement.dir === "rtl";
    justSwiped.current = true;
    go((dx < 0) !== rtl ? 1 : -1);
  };
  const swipe = { onPointerDown, onPointerUp, onPointerCancel: () => (swipeStart.current = null) };

  const open = () => {
    if (justSwiped.current) {
      justSwiped.current = false;
      return;
    }
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();
  // The photo is letterboxed inside a full-screen frame: a click on the dark
  // area around the visible picture closes the view, a click on it does not.
  const closeOutsidePhoto = (event: MouseEvent<HTMLDivElement>) => {
    if (justSwiped.current || (event.target as HTMLElement).closest("button")) return;
    const img = event.currentTarget.querySelector("img");
    if (!img?.naturalWidth) return close();
    const box = img.getBoundingClientRect();
    const scale = Math.min(box.width / img.naturalWidth, box.height / img.naturalHeight);
    const width = img.naturalWidth * scale;
    const height = img.naturalHeight * scale;
    const left = box.left + (box.width - width) / 2;
    const top = box.top + (box.height - height) / 2;
    if (event.clientX < left || event.clientX > left + width || event.clientY < top || event.clientY > top + height) close();
  };

  if (!current) return <div className="aspect-[4/3] rounded-sm bg-porcelain-200" />;

  const arrows = (tone: "light" | "dark") =>
    count > 1 && (
      <>
        <button type="button" onClick={() => go(-1)} aria-label={t("previousImage")} className={cn("absolute start-4 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full shadow-lift transition-opacity", tone === "light" ? "bg-white/90 text-ink-900 opacity-0 focus-visible:opacity-100 group-hover:opacity-100" : "bg-white/15 text-white hover:bg-white/25")}>
          <ChevronLeft aria-hidden="true" className="flip-rtl size-5" />
        </button>
        <button type="button" onClick={() => go(1)} aria-label={t("nextImage")} className={cn("absolute end-4 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full shadow-lift transition-opacity", tone === "light" ? "bg-white/90 text-ink-900 opacity-0 focus-visible:opacity-100 group-hover:opacity-100" : "bg-white/15 text-white hover:bg-white/25")}>
          <ChevronRight aria-hidden="true" className="flip-rtl size-5" />
        </button>
      </>
    );

  return (
    <div role="region" aria-roledescription="carousel" aria-label={t("gallery")} onKeyDown={onKeyDown}>
      <div className="group relative aspect-[4/3] touch-pan-y overflow-hidden rounded-sm bg-porcelain-200" {...swipe}>
        <button type="button" onClick={open} aria-label={t("fullscreen")} className="absolute inset-0 cursor-zoom-in">
          {images.map((image, i) => (
            <Image
              key={image.src}
              src={image.src}
              alt={image.alt}
              fill
              priority={i === 0}
              sizes="(max-width: 1024px) 100vw, 62vw"
              aria-hidden={i !== index}
              draggable={false}
              className={cn("object-cover transition-opacity duration-500", i === index ? "opacity-100" : "opacity-0")}
            />
          ))}
        </button>
        {badge && <span className="pointer-events-none absolute start-4 top-4 rounded-xs bg-ink-950/80 px-2.5 py-1 text-xs text-white backdrop-blur">{badge}</span>}
        <span aria-hidden="true" className="pointer-events-none absolute end-4 top-4 flex size-9 items-center justify-center rounded-full bg-ink-950/60 text-white backdrop-blur">
          <Expand className="size-4" />
        </span>
        {count > 1 && (
          <span className="pointer-events-none absolute bottom-4 end-4 rounded-full bg-ink-950/70 px-3 py-1 font-mono text-xs text-white backdrop-blur" aria-live="polite">
            {t("galleryImage", { index: index + 1, total: count })}
          </span>
        )}
        {arrows("light")}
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

      {/* Full screen. Clicking the dark area outside the photo closes it. */}
      <dialog
        ref={dialog}
        aria-label={t("gallery")}
        // Arrow keys reach the gallery's own handler (the dialog is inside it).
        onClick={(event) => event.target === event.currentTarget && close()}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-ink-950/95 p-0 text-white backdrop:bg-ink-950/80 open:flex open:flex-col"
      >
        <div className="flex items-center justify-between px-5 py-4">
          <span className="font-mono text-sm text-steel-300" aria-live="polite">
            {count > 1 && t("galleryImage", { index: index + 1, total: count })}
          </span>
          <button type="button" onClick={close} aria-label={t("closeFullscreen")} className="flex size-11 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20" autoFocus>
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
        <div className="relative min-h-0 flex-1 touch-pan-y" {...swipe} onClick={closeOutsidePhoto}>
          <Image key={current.src} src={current.src} alt={current.alt} fill sizes="100vw" quality={85} className="object-contain" draggable={false} />
          {arrows("dark")}
        </div>
        {count > 1 && (
          <div className="flex gap-2 overflow-x-auto px-5 py-4">
            {images.map((image, i) => (
              <button
                key={image.src}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={t("showImage", { index: i + 1 })}
                aria-current={i === index ? "true" : undefined}
                className={cn("relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-xs ring-2 transition", i === index ? "ring-white" : "ring-transparent opacity-50 hover:opacity-100")}
              >
                <Image src={image.src} alt="" fill sizes="80px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </dialog>
    </div>
  );
}
