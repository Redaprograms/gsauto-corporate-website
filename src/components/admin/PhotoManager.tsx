"use client";

import { Check, ImagePlus, Loader2, Star, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { api, Button, Notice, upload, type Message } from "./ui";

export type PhotoOwner = { car: string } | { store: string } | { news: string } | { lot: string } | { product: string };
export const ownerQuery = (owner: PhotoOwner) => {
  const [key, id] = Object.entries(owner)[0] as [string, string];
  return `${key}=${encodeURIComponent(id)}`;
};

/**
 * The photos of a car, news article, auction lot or mall product (in website
 * order, with a cover), or of a store (its "About" photos; the logo and cover
 * are set separately). `hint` replaces the explanation above the photos.
 */
export function PhotoManager({ owner, onChange, hint }: { owner: PhotoOwner; onChange?: () => void; hint?: React.ReactNode }) {
  // Everything but a store has a cover photo.
  const isCar = !("store" in owner);
  const query = ownerQuery(owner);
  const [photos, setPhotos] = useState<{ name: string; size: number; v: number }[] | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState<Message>(null);
  const [version, setVersion] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const list = (await api<{ photos: { name: string; size: number; v: number }[] }>(`/api/admin/photos?${query}`)).photos;
      setPhotos(isCar ? list : list.filter((p) => !/^(logo|cover|wechat)\./i.test(p.name)));
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    }
  }, [query, isCar]);
  useEffect(() => {
    const first = setTimeout(load, 0);
    return () => clearTimeout(first);
  }, [load]);

  async function act(run: () => Promise<unknown>, done: string) {
    setMessage(null);
    try {
      await run();
      setMessage({ ok: true, text: done });
      setVersion((v) => v + 1);
      await load();
      onChange?.();
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    }
  }

  async function send(files: FileList) {
    const form = new FormData();
    for (const file of Array.from(files)) form.append("files", file);
    setProgress(0);
    await act(() => upload(`/api/admin/photos?${query}`, form, setProgress), `已添加 ${files.length} 张照片，网站正在更新 · ${files.length} photo(s) added: the website is updating`);
    setProgress(null);
    if (input.current) input.current.value = "";
  }

  const q = (photo: string) => `${query}&name=${encodeURIComponent(photo)}`;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-xs leading-5 text-ink-700">
          {hint ?? <>
          {isCar ? "照片按顺序显示，“封面”显示在第一张。" : "显示在门店页面的“关于”部分（前 3 张）。"}请勿上传带车架号（VIN）的铭牌、人物或带文字的截图。苹果手机照片（HEIC）可直接上传，可一次选择多张。
          <br />
          {isCar ? "Photos show in this order, the cover first. " : "Shown in the store page's About section (first 3). "}Never add the nameplate with the VIN, people, or screenshots with text. iPhone photos (HEIC) are fine; select several at once.
          </>}
        </p>
        <Button tone="primary" onClick={() => input.current?.click()} disabled={progress !== null}>
          {progress !== null ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <ImagePlus aria-hidden="true" className="size-4" />}
          {progress !== null ? `上传中 ${progress}% · Uploading` : "添加照片 · Add photos"}
        </Button>
        <input ref={input} type="file" multiple accept="image/*,.heic,.heif" className="hidden" onChange={(e) => e.target.files?.length && send(e.target.files)} />
      </div>
      <div className="mt-3">
        <Notice message={message} />
      </div>

      {!photos ? (
        <p className="mt-6 flex items-center gap-2 text-steel-500">
          <Loader2 aria-hidden="true" className="size-4 animate-spin" /> 加载中… · Loading…
        </p>
      ) : !photos.length ? (
        <p className="mt-4 rounded-xs border border-dashed border-porcelain-300 p-6 text-center text-steel-500">还没有照片 · No photos yet</p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {photos.map((photo, i) => {
            const cover = isCar && /^cover/i.test(photo.name);
            return (
              <li key={photo.name} className="overflow-hidden rounded-xs border border-porcelain-300 bg-white">
                <div className="relative aspect-[4/3] bg-porcelain-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/admin/photos?${query}&thumb=${encodeURIComponent(photo.name)}&v=${photo.v}-${version}`} alt="" loading="lazy" className="size-full object-cover" />
                  <span className="absolute start-2 top-2 rounded-full bg-ink-950/70 px-2 py-0.5 text-xs text-white">{i + 1}</span>
                  {cover && (
                    <span className="absolute end-2 top-2 flex items-center gap-1 rounded-full bg-signal-600 px-2 py-0.5 text-xs text-white">
                      <Star aria-hidden="true" className="size-3" /> 封面 · Cover
                    </span>
                  )}
                </div>
                <div className={cn("flex items-center gap-2 p-2 text-xs", isCar ? "justify-between" : "justify-end")}>
                  {isCar &&
                    (cover ? (
                      <span className="flex items-center gap-1 text-emerald-700">
                        <Check aria-hidden="true" className="size-3.5" /> 封面 · Cover
                      </span>
                    ) : (
                      <button type="button" onClick={() => act(() => api(`/api/admin/photos?${q(photo.name)}`, { method: "PATCH" }), "已设为封面，网站正在更新 · Cover set: the website is updating")} className="flex items-center gap-1 text-signal-600 hover:underline">
                        <Star aria-hidden="true" className="size-3.5" /> 设为封面 · Cover
                      </button>
                    ))}
                  <button
                    type="button"
                    onClick={() => window.confirm(`删除这张照片？· Delete this photo?\n${photo.name}`) && act(() => api(`/api/admin/photos?${q(photo.name)}`, { method: "DELETE" }), "已删除，网站正在更新 · Deleted: the website is updating")}
                    className="flex items-center gap-1 text-red-700 hover:underline"
                  >
                    <Trash2 aria-hidden="true" className="size-3.5" /> 删除 · Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
