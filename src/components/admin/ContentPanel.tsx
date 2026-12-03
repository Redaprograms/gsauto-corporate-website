"use client";

import { ArrowLeft, EyeOff, ExternalLink, ImageOff, Plus, Save, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import type { ContentKind } from "@/lib/content/records";
import { LANGS, type Lang, type LocalizedText } from "@/lib/stock/records";
import { cn } from "@/lib/utils";
import { PhotoManager, type PhotoOwner } from "./PhotoManager";
import { api, Button, Card, Field, inputClass, Loading, Notice, useApi, type Message } from "./ui";

/**
 * The News, Bids and Mall tabs of the admin page: a list, and an editor with
 * the item's texts (Chinese and English, other languages optional), its
 * fields and its photos. Each tab is a `ContentConfig` (./ContentTabs.tsx).
 */

export type Photo = { name: string; v: number };
export type Item = { id: string; hidden?: boolean; photos: Photo[] } & Record<string, unknown>;

export interface ContentConfig<F> {
  kind: ContentKind;
  /** The photo owner's key in /api/admin/photos (?news=, ?lot=, ?product=). */
  photoKey: "news" | "lot" | "product";
  title: string;
  en: string;
  add: string;
  intro: React.ReactNode;
  /** The item's page on the website (Chinese version). */
  sitePath: (id: string) => string;
  photoHint: React.ReactNode;
  toForm: (item: Item | null) => F;
  toPayload: (form: F) => unknown;
  /** The item's line in the list. */
  row: (item: Item) => { title: string; details: React.ReactNode; badge?: React.ReactNode };
  Fields: React.ComponentType<{ form: F; setForm: React.Dispatch<React.SetStateAction<F>>; extra: Record<string, unknown> }>;
  /** e.g. "删除这条新闻？· Delete this article?" */
  confirmDelete: string;
}

export const LANG_NAMES: Record<Lang, string> = { zh: "中文", en: "English", fr: "Français", ar: "العربية", ru: "Русский" };
const OTHERS = LANGS.filter((l) => l !== "zh" && l !== "en");

/** A text in Chinese and English, with French, Arabic and Russian under "Other languages". */
export function LocalizedField({
  title,
  en,
  value,
  onChange,
  max,
  rows,
  required,
  hint,
}: {
  title: string;
  en: string;
  value: LocalizedText;
  onChange: (next: LocalizedText) => void;
  max: number;
  /** Lines of a multi-line text. */
  rows?: number;
  required?: boolean;
  hint?: React.ReactNode;
}) {
  const input = (lang: Lang) => (
    <Field key={lang} label={LANG_NAMES[lang]} en={lang.toUpperCase()} required={required && (lang === "zh" || lang === "en")}>
      {rows ? (
        <textarea dir={lang === "ar" ? "rtl" : undefined} rows={rows} className={cn(inputClass, "h-auto py-2 leading-6")} value={value[lang] ?? ""} onChange={(e) => onChange({ ...value, [lang]: e.target.value })} maxLength={max} />
      ) : (
        <input dir={lang === "ar" ? "rtl" : undefined} className={inputClass} value={value[lang] ?? ""} onChange={(e) => onChange({ ...value, [lang]: e.target.value })} maxLength={max} />
      )}
    </Field>
  );
  return (
    <div>
      <h3 className="font-semibold">
        {title} <span className="font-normal text-steel-500">· {en}</span>
      </h3>
      {hint && <p className="mt-1 text-xs leading-5 text-steel-500">{hint}</p>}
      <div className="mt-2 grid gap-4 sm:grid-cols-2">{(["zh", "en"] as const).map(input)}</div>
      <details className="mt-3">
        <summary className="cursor-pointer text-sm text-signal-600">其他语言 · Other languages</summary>
        <div className={cn("mt-2 grid gap-4", rows ? "" : "sm:grid-cols-3")}>{OTHERS.map(input)}</div>
      </details>
    </div>
  );
}

export function Thumb({ photoKey, item, className }: { photoKey: string; item: Item; className?: string }) {
  const photo = item.photos[0];
  return (
    <span className={cn("flex shrink-0 items-center justify-center overflow-hidden rounded-xs bg-porcelain-200 text-steel-400", className ?? "h-14 w-20")}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/admin/photos?${photoKey}=${encodeURIComponent(item.id)}&thumb=${encodeURIComponent(photo.name)}&v=${photo.v}`} alt="" className="size-full object-cover" />
      ) : (
        <ImageOff aria-hidden="true" className="size-5" />
      )}
    </span>
  );
}

export function ContentPanel<F>({ config, onSaved }: { config: ContentConfig<F>; onSaved: () => void }) {
  const { data, error, reload } = useApi<{ items: Item[] } & Record<string, unknown>>(`/api/admin/content/${config.kind}`);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [flash, setFlash] = useState<Message>(null);
  const [filter, setFilter] = useState("");

  if (error) return <Notice message={{ ok: false, text: error }} />;
  if (!data) return <Loading />;

  const changed = async (id: string | null, note: Message) => {
    await reload();
    onSaved();
    setFlash(note);
    setEditing(id);
  };

  if (editing) {
    const item = editing === "new" ? null : data.items.find((i) => i.id === editing) ?? null;
    return <Editor key={editing} config={config} item={item} extra={data} flash={flash} onClose={() => { setFlash(null); setEditing(null); }} onChanged={changed} />;
  }

  const words = filter.trim().toLowerCase();
  const shown = words ? data.items.filter((i) => JSON.stringify(i).toLowerCase().includes(words)) : data.items;

  return (
    <Card
      title={config.title}
      en={config.en}
      actions={
        <Button tone="primary" onClick={() => setEditing("new")}>
          <Plus aria-hidden="true" className="size-4" /> {config.add}
        </Button>
      }
    >
      <div className="text-sm text-ink-700">{config.intro}</div>
      {data.items.length > 8 && (
        <input type="search" placeholder="搜索 · Search" value={filter} onChange={(e) => setFilter(e.target.value)} className={cn(inputClass, "mt-4 max-w-sm")} />
      )}
      <ul className="mt-4 divide-y divide-porcelain-300 overflow-hidden rounded-xs border border-porcelain-300">
        {shown.map((item) => {
          const row = config.row(item);
          return (
            <li key={item.id}>
              <button type="button" onClick={() => setEditing(item.id)} className="flex w-full items-center gap-4 p-3 text-start hover:bg-porcelain-50">
                <Thumb photoKey={config.photoKey} item={item} />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 font-medium">
                    {row.title}
                    {row.badge}
                    {item.hidden && (
                      <span className="flex items-center gap-1 rounded-full bg-porcelain-200 px-2 py-0.5 text-xs font-normal text-ink-700">
                        <EyeOff aria-hidden="true" className="size-3" /> 未显示 · Hidden
                      </span>
                    )}
                  </span>
                  <span className="block truncate text-sm text-steel-500">{row.details}</span>
                </span>
              </button>
            </li>
          );
        })}
        {!shown.length && <li className="p-4 text-sm text-steel-500">{words ? "没有找到 · Nothing found" : "还没有内容 · Nothing yet"}</li>}
      </ul>
    </Card>
  );
}

function Editor<F>({ config, item, extra, flash, onClose, onChanged }: { config: ContentConfig<F>; item: Item | null; extra: Record<string, unknown>; flash: Message; onClose: () => void; onChanged: (id: string | null, message: Message) => void }) {
  const initial = useMemo(() => config.toForm(item), [config, item]);
  const [form, setForm] = useState<F>(initial);
  const [message, setMessage] = useState<Message>(item ? flash : { ok: true, text: "填写信息后点击“保存”，然后添加照片。· Fill in the form, press Save, then add photos." });
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const { Fields } = config;
  const owner = item ? ({ [config.photoKey]: item.id } as PhotoOwner) : null;

  function close() {
    if (!dirty || window.confirm("有未保存的修改，确定离开？· Leave without saving your changes?")) onClose();
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const url = `/api/admin/content/${config.kind}${item ? `?id=${encodeURIComponent(item.id)}` : ""}`;
      const saved = await api<{ item: { id: string } }>(url, { method: item ? "PUT" : "POST", json: config.toPayload(form) });
      const done = { ok: true, text: item ? "已保存，网站正在更新（约 2–4 分钟）· Saved: the website is updating (2–4 minutes)" : "已添加！现在可以在下方添加照片。· Added! Now add photos below." };
      setMessage(done);
      onChanged(saved.item.id, done);
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!item || !window.confirm(`${config.confirmDelete}\n\n${config.row(item).title}\n\n如只想暂时不显示，请勾选“暂不在网站显示”。· To hide it for a while, tick “Hidden” instead.`)) return;
    setBusy(true);
    try {
      await api(`/api/admin/content/${config.kind}?id=${encodeURIComponent(item.id)}`, { method: "DELETE" });
      onChanged(null, null);
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6">
      <Card
        title={item ? `编辑 · ${config.row(item).title}` : config.add.split(" · ")[0]!}
        en={item ? `Edit · ${item.id}` : config.add.split(" · ")[1] ?? ""}
        actions={
          <div className="flex flex-wrap gap-2">
            {item && !item.hidden && (
              <a href={config.sitePath(item.id)} target="_blank" rel="noopener" className="flex h-11 items-center gap-2 rounded-xs px-3 text-sm text-signal-600 hover:underline">
                <ExternalLink aria-hidden="true" className="size-4" /> 在网站上查看 · View on site
              </a>
            )}
            <Button tone="quiet" onClick={close}>
              <ArrowLeft aria-hidden="true" className="size-4" /> 返回列表 · Back to the list
            </Button>
          </div>
        }
      >
        <form onSubmit={save} className="grid gap-6">
          <p className="rounded-xs bg-porcelain-100 p-3 text-xs leading-5 text-ink-700">
            请至少填写中文和英文。法语、阿拉伯语、俄语可以不填，网站会显示英文。
            <br />
            Fill in at least Chinese and English. French, Arabic and Russian are optional: the website shows English instead.
          </p>
          <Fields form={form} setForm={setForm} extra={extra} />

          <label className="flex max-w-md items-start gap-3 rounded-xs border border-porcelain-300 p-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-4" checked={Boolean((form as { hidden?: boolean }).hidden)} onChange={(e) => setForm((f) => ({ ...f, hidden: e.target.checked }))} />
            <span>
              暂不在网站显示 <span className="text-steel-500">· Hidden</span>
              <span className="block text-xs text-steel-500">保存但不在网站上显示（草稿）· Saved, but not shown on the website (a draft)</span>
            </span>
          </label>

          <Notice message={message} />

          <div className="sticky bottom-0 -mx-5 flex flex-wrap items-center justify-between gap-3 border-t border-porcelain-300 bg-white/95 px-5 py-3 backdrop-blur sm:-mx-7 sm:px-7">
            <div className="flex gap-2">
              <Button tone="primary" type="submit" disabled={busy || (!!item && !dirty)} className="min-w-36">
                <Save aria-hidden="true" className="size-4" /> {busy ? "保存中… · Saving…" : "保存 · Save"}
              </Button>
              <Button tone="quiet" onClick={close}>
                取消 · Cancel
              </Button>
            </div>
            {item && (
              <Button tone="danger" onClick={remove} disabled={busy}>
                <Trash2 aria-hidden="true" className="size-4" /> 删除 · Delete
              </Button>
            )}
          </div>
        </form>
      </Card>

      {owner ? (
        <Card title="照片" en="Photos">
          <PhotoManager owner={owner} hint={config.photoHint} onChange={() => onChanged(item!.id, null)} />
        </Card>
      ) : (
        <p className="rounded-xs border border-dashed border-porcelain-300 p-6 text-center text-steel-500">保存后即可添加照片 · Save first, then add photos</p>
      )}
    </div>
  );
}
