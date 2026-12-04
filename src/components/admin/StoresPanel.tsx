"use client";

import { ArrowDown, ArrowLeft, ArrowUp, BadgeCheck, EyeOff, ExternalLink, ImagePlus, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { LANGS, textIn, type Lang, type LocalizedText, type StoreRecord } from "@/lib/stock/records";
import { cn } from "@/lib/utils";
import { PhotoManager } from "./PhotoManager";
import { api, Button, Card, Field, inputClass, Loading, Notice, useApi, upload, type Message } from "./ui";

type AdminStore = StoreRecord & { photos: { name: string; v: number }[]; cars: number };

const LANG_NAMES: Record<Lang, string> = { zh: "中文", en: "English", fr: "Français", ar: "العربية", ru: "Русский" };

export function StoresPanel({ onSaved }: { onSaved: () => void }) {
  const { data, error, reload } = useApi<{ stores: AdminStore[] }>("/api/admin/stores");
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [flash, setFlash] = useState<Message>(null);
  const [message, setMessage] = useState<Message>(null);

  if (error) return <Notice message={{ ok: false, text: error }} />;
  if (!data) return <Loading />;

  const changed = async (slug: string | null, note: Message) => {
    await reload();
    onSaved();
    setFlash(note);
    setEditing(slug);
  };

  if (editing) {
    const store = editing === "new" ? null : data.stores.find((s) => s.slug === editing) ?? null;
    return <StoreEditor key={editing} store={store} flash={flash} onClose={() => { setFlash(null); setEditing(null); }} onChanged={changed} />;
  }

  async function move(slug: string, direction: "up" | "down") {
    try {
      await api(`/api/admin/stores?slug=${encodeURIComponent(slug)}&move=${direction}`, { method: "PATCH" });
      await reload();
      onSaved();
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    }
  }

  return (
    <Card
      title="门店"
      en="Stores"
      actions={
        <Button tone="primary" onClick={() => setEditing("new")}>
          <Plus aria-hidden="true" className="size-4" /> 添加门店 · Add a store
        </Button>
      }
    >
      <p className="text-sm text-ink-700">
        网站的“车行”页面按这个顺序显示门店。每辆车在“车辆”中选择所属门店。
        <br />
        <span className="text-steel-500">The website’s Stores page lists them in this order. Each car’s store is chosen on the car.</span>
      </p>
      <div className="mt-3">
        <Notice message={message} />
      </div>
      <ul className="mt-4 divide-y divide-porcelain-300 overflow-hidden rounded-xs border border-porcelain-300">
        {data.stores.map((s, i) => (
          <li key={s.slug} className="flex items-center gap-3 p-3">
            <button type="button" onClick={() => setEditing(s.slug)} className="flex min-w-0 flex-1 items-center gap-4 text-start">
              <Logo store={s} />
              <span className="min-w-0">
                <span className="flex items-center gap-2 font-medium">
                  {textIn(s.name, "zh")}
                  {s.verified && <BadgeCheck aria-label="已认证 · Verified" className="size-4 text-signal-600" />}
                  {s.hidden && (
                    <span className="flex items-center gap-1 rounded-full bg-porcelain-200 px-2 py-0.5 text-xs font-normal text-ink-700">
                      <EyeOff aria-hidden="true" className="size-3" /> 未显示 · Hidden
                    </span>
                  )}
                </span>
                <span className="block truncate text-sm text-steel-500">
                  {textIn(s.name, "en")} · {s.cars} 辆车 cars
                </span>
              </span>
            </button>
            <div className="flex shrink-0 gap-1">
              <button type="button" aria-label="上移 · Move up" disabled={i === 0} onClick={() => move(s.slug, "up")} className="rounded-xs p-2 hover:bg-porcelain-100 disabled:opacity-30">
                <ArrowUp aria-hidden="true" className="size-4" />
              </button>
              <button type="button" aria-label="下移 · Move down" disabled={i === data.stores.length - 1} onClick={() => move(s.slug, "down")} className="rounded-xs p-2 hover:bg-porcelain-100 disabled:opacity-30">
                <ArrowDown aria-hidden="true" className="size-4" />
              </button>
            </div>
          </li>
        ))}
        {!data.stores.length && <li className="p-4 text-sm text-steel-500">还没有门店 · No stores yet</li>}
      </ul>
    </Card>
  );
}

function Logo({ store, size = "size-12" }: { store: AdminStore; size?: string }) {
  const logo = store.photos.find((p) => /^logo\./i.test(p.name));
  return (
    <span className={cn("relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-porcelain-200 text-sm font-semibold text-steel-500", size)}>
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/admin/photos?store=${encodeURIComponent(store.slug)}&thumb=${encodeURIComponent(logo.name)}&v=${logo.v}`} alt="" className="size-full object-cover" />
      ) : (
        textIn(store.name, "en").slice(0, 2).toUpperCase()
      )}
    </span>
  );
}

// ---------------------------------------------------------------- editor

interface Form {
  name: LocalizedText;
  description: LocalizedText;
  city: LocalizedText;
  since: string;
  verified: boolean;
  hidden: boolean;
  contact: { phone: string; whatsapp: string; email: string; wechatId: string };
}

function toForm(store: StoreRecord | null): Form {
  return {
    name: { ...store?.name },
    description: { ...store?.description },
    city: { ...(store?.city ?? (store ? {} : { zh: "广州", en: "Guangzhou" })) },
    since: store?.since ? String(store.since) : "",
    verified: store?.verified ?? false,
    hidden: store?.hidden ?? false,
    contact: { phone: store?.contact?.phone ?? "", whatsapp: store?.contact?.whatsapp ?? "", email: store?.contact?.email ?? "", wechatId: store?.contact?.wechatId ?? "" },
  };
}

function StoreEditor({ store, flash, onClose, onChanged }: { store: AdminStore | null; flash: Message; onClose: () => void; onChanged: (slug: string | null, message: Message) => void }) {
  const initial = useMemo(() => toForm(store), [store]);
  const [form, setForm] = useState<Form>(initial);
  const [message, setMessage] = useState<Message>(store ? flash : { ok: true, text: "填写门店信息后点击“保存”，然后添加标志和照片。· Fill in the store, press Save, then add its logo and photos." });
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);

  const setContact = (key: keyof Form["contact"]) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, contact: { ...f.contact, [key]: e.target.value } }));
  const setText = (field: "name" | "description" | "city", lang: Lang) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [field]: { ...f[field], [lang]: e.target.value } }));

  function close() {
    if (!dirty || window.confirm("有未保存的修改，确定离开？· Leave without saving your changes?")) onClose();
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const payload = { ...form, since: form.since ? Number(form.since) : null };
      const saved = await api<{ store: StoreRecord }>(store ? `/api/admin/stores?slug=${encodeURIComponent(store.slug)}` : "/api/admin/stores", { method: store ? "PUT" : "POST", json: payload });
      const done = { ok: true, text: store ? "已保存，网站正在更新（约 2–4 分钟）· Saved: the website is updating (2–4 minutes)" : "已添加！现在可以在下方添加标志和照片。· Added! Now add the logo and photos below." };
      setMessage(done);
      onChanged(saved.store.slug, done);
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!store) return;
    const cars = store.cars ? `\n\n这个门店的 ${store.cars} 辆车将不再属于任何门店（仍在网站上显示）。· Its ${store.cars} cars stay on the website, without a store.` : "";
    if (!window.confirm(`删除门店「${textIn(store.name, "zh")}」？· Delete this store?${cars}\n\n如只想暂时不显示，请勾选“暂不在网站显示”。· To hide it for a while, tick “Hidden” instead.`)) return;
    setBusy(true);
    try {
      await api(`/api/admin/stores?slug=${encodeURIComponent(store.slug)}`, { method: "DELETE" });
      onChanged(null, null);
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
      setBusy(false);
    }
  }

  const textInputs = (field: "name" | "description" | "city", langs: Lang[], multiline = false) =>
    langs.map((lang) => (
      <Field key={lang} label={LANG_NAMES[lang]} en={lang.toUpperCase()} required={field === "name" && (lang === "zh" || lang === "en")}>
        {multiline ? (
          <textarea dir={lang === "ar" ? "rtl" : undefined} className={cn(inputClass, "h-32 py-2")} value={form[field][lang] ?? ""} onChange={setText(field, lang)} maxLength={3000} />
        ) : (
          <input dir={lang === "ar" ? "rtl" : undefined} className={inputClass} value={form[field][lang] ?? ""} onChange={setText(field, lang)} maxLength={field === "city" ? 60 : 80} />
        )}
      </Field>
    ));
  const others = LANGS.filter((l) => l !== "zh" && l !== "en");

  return (
    <div className="grid gap-6">
      <Card
        title={store ? `编辑门店` : "添加门店"}
        en={store ? "Edit store" : "Add a store"}
        actions={
          <div className="flex flex-wrap gap-2">
            {store && !store.hidden && (
              <a href={`/zh/stores/${store.slug}`} target="_blank" rel="noopener" className="flex h-11 items-center gap-2 rounded-xs px-3 text-sm text-signal-600 hover:underline">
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
          <div>
            <h3 className="font-semibold">名称 <span className="font-normal text-steel-500">· Name</span></h3>
            <div className="mt-2 grid gap-4 sm:grid-cols-2">{textInputs("name", ["zh", "en"])}</div>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm text-signal-600">其他语言 · Other languages</summary>
              <div className="mt-2 grid gap-4 sm:grid-cols-3">{textInputs("name", others)}</div>
            </details>
          </div>
          <div>
            <h3 className="font-semibold">介绍 <span className="font-normal text-steel-500">· Description</span></h3>
            <div className="mt-2 grid gap-4 sm:grid-cols-2">{textInputs("description", ["zh", "en"], true)}</div>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm text-signal-600">其他语言 · Other languages</summary>
              <div className="mt-2 grid gap-4 sm:grid-cols-3">{textInputs("description", others, true)}</div>
            </details>
          </div>
          <div>
            <h3 className="font-semibold">城市 <span className="font-normal text-steel-500">· City</span></h3>
            <div className="mt-2 grid gap-4 sm:grid-cols-2">{textInputs("city", ["zh", "en"])}</div>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm text-signal-600">其他语言 · Other languages</summary>
              <div className="mt-2 grid gap-4 sm:grid-cols-3">{textInputs("city", others)}</div>
            </details>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="成立年份" en="Trading since" hint="不知道可以不填 · Optional">
              <input className={inputClass} type="number" min={1900} max={2100} value={form.since} onChange={(e) => setForm((f) => ({ ...f, since: e.target.value }))} />
            </Field>
            <label className="flex items-start gap-3 self-end rounded-xs border border-porcelain-300 p-3 text-sm">
              <input type="checkbox" className="mt-0.5 size-4" checked={form.verified} onChange={(e) => setForm((f) => ({ ...f, verified: e.target.checked }))} />
              <span>
                广盛已认证 <span className="text-steel-500">· Verified by GSAUTO</span>
                <span className="block text-xs text-steel-500">显示“已认证”标志 · Shows the Verified badge</span>
              </span>
            </label>
            <label className="flex items-start gap-3 self-end rounded-xs border border-porcelain-300 p-3 text-sm">
              <input type="checkbox" className="mt-0.5 size-4" checked={form.hidden} onChange={(e) => setForm((f) => ({ ...f, hidden: e.target.checked }))} />
              <span>
                暂不在网站显示 <span className="text-steel-500">· Hidden</span>
                <span className="block text-xs text-steel-500">门店页面隐藏，车辆照常显示 · The store page is hidden; its cars still show</span>
              </span>
            </label>
          </div>

          <div>
            <h3 className="font-semibold">联系方式 <span className="font-normal text-steel-500">· Contact</span></h3>
            <p className="mt-1 text-xs leading-5 text-ink-700">
              门店页面显示这些联系方式，客户直接联系门店。全部留空 = 显示广盛的联系方式。微信二维码在保存后上传。
              <br />
              <span className="text-steel-500">The store page shows these, so buyers contact the store directly. All empty = GSAUTO’s contacts are shown. Upload the WeChat QR code after saving.</span>
            </p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="电话" en="Phone" hint="例如 138 0013 8000">
                <input className={inputClass} type="tel" value={form.contact.phone} onChange={setContact("phone")} maxLength={30} />
              </Field>
              <Field label="WhatsApp" en="WhatsApp" hint="带国家代码，例如 +86 138 0013 8000 · With country code">
                <input className={inputClass} type="tel" value={form.contact.whatsapp} onChange={setContact("whatsapp")} maxLength={30} />
              </Field>
              <Field label="邮箱" en="Email">
                <input className={inputClass} type="email" value={form.contact.email} onChange={setContact("email")} maxLength={120} />
              </Field>
              <Field label="微信号" en="WeChat ID">
                <input className={inputClass} value={form.contact.wechatId} onChange={setContact("wechatId")} maxLength={40} />
              </Field>
            </div>
          </div>

          <Notice message={message} />

          <div className="sticky bottom-0 -mx-5 flex flex-wrap items-center justify-between gap-3 border-t border-porcelain-300 bg-white/95 px-5 py-3 backdrop-blur sm:-mx-7 sm:px-7">
            <div className="flex gap-2">
              <Button tone="primary" type="submit" disabled={busy || (!!store && !dirty)} className="min-w-36">
                <Save aria-hidden="true" className="size-4" /> {busy ? "保存中… · Saving…" : "保存 · Save"}
              </Button>
              <Button tone="quiet" onClick={close}>
                取消 · Cancel
              </Button>
            </div>
            {store && (
              <Button tone="danger" onClick={remove} disabled={busy}>
                <Trash2 aria-hidden="true" className="size-4" /> 删除门店 · Delete store
              </Button>
            )}
          </div>
        </form>
      </Card>

      {store ? (
        <>
          <Card title="标志、封面和微信二维码" en="Logo, cover photo and WeChat QR code">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <SingleImage owner={`store=${encodeURIComponent(store.slug)}`} photos={store.photos} kind="logo" onChanged={() => onChanged(store.slug, { ok: true, text: "已更新，网站正在更新 · Updated: the website is updating" })} />
              <SingleImage owner={`store=${encodeURIComponent(store.slug)}`} photos={store.photos} kind="cover" onChanged={() => onChanged(store.slug, { ok: true, text: "已更新，网站正在更新 · Updated: the website is updating" })} />
              <SingleImage owner={`store=${encodeURIComponent(store.slug)}`} photos={store.photos} kind="wechat" onChanged={() => onChanged(store.slug, { ok: true, text: "已更新，网站正在更新 · Updated: the website is updating" })} />
            </div>
          </Card>
          <Card title="门店照片" en="Store photos">
            <PhotoManager owner={{ store: store.slug }} />
          </Card>
        </>
      ) : (
        <p className="rounded-xs border border-dashed border-porcelain-300 p-6 text-center text-steel-500">保存后即可添加标志和照片 · Save the store first, then add its logo and photos</p>
      )}
    </div>
  );
}

/** The store's logo or cover photo: one picture, replaced by uploading another. */
const IMAGE_TEXT = {
  logo: { zh: "标志", en: "Logo", hint: "正方形图片，显示为圆形。没有标志时显示名称缩写。· Square picture, shown in a circle. Without one, the name’s initials show.", remove: "删除标志？· Remove the logo?" },
  cover: { zh: "封面照片", en: "Cover photo", hint: "门店页面顶部的宽幅照片。没有时使用一辆车的照片。· Wide photo at the top of the store page. Without one, a car photo is used.", remove: "删除封面照片？· Remove the cover photo?" },
  wechat: { zh: "微信二维码", en: "WeChat QR code", hint: "门店微信的二维码（截图即可）。客户扫码添加门店。· The store’s WeChat QR code (a screenshot is fine). Buyers scan it to add the store.", remove: "删除微信二维码？· Remove the WeChat QR code?" },
} as const;

/** One picture (a store's logo, cover or WeChat QR code, or the company's QR code). `owner` is e.g. "store=<slug>" or "company=gsauto". */
export function SingleImage({ owner, photos, kind, text = IMAGE_TEXT[kind], onChanged }: { owner: string; photos: { name: string; v: number }[]; kind: keyof typeof IMAGE_TEXT; text?: { zh: string; en: string; hint: string; remove: string }; onChanged: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState<Message>(null);
  const file = photos.find((p) => p.name.toLowerCase().startsWith(`${kind}.`));

  async function send(files: FileList) {
    const form = new FormData();
    form.append("files", files[0]!);
    setProgress(0);
    setMessage(null);
    try {
      await upload(`/api/admin/photos?${owner}&kind=${kind}`, form, setProgress);
      onChanged();
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setProgress(null);
      if (input.current) input.current.value = "";
    }
  }

  async function remove() {
    if (!file || !window.confirm(text.remove)) return;
    try {
      await api(`/api/admin/photos?${owner}&name=${encodeURIComponent(file.name)}`, { method: "DELETE" });
      onChanged();
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    }
  }

  return (
    <div>
      <p className="font-medium">
        {text.zh} <span className="font-normal text-steel-500">· {text.en}</span>
      </p>
      <p className="mt-1 text-xs text-steel-500">
        {text.hint}
      </p>
      <div className={cn("mt-3 overflow-hidden bg-porcelain-200", kind === "logo" ? "size-28 rounded-full" : kind === "wechat" ? "size-36 rounded-xs border border-porcelain-300" : "aspect-[16/7] rounded-xs")}>
        {file && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/admin/photos?${owner}&thumb=${encodeURIComponent(file.name)}&v=${file.v}`} alt="" className="size-full object-cover" />
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button tone="outline" onClick={() => input.current?.click()} disabled={progress !== null}>
          {progress !== null ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <ImagePlus aria-hidden="true" className="size-4" />}
          {progress !== null ? `上传中 ${progress}%` : file ? "更换 · Replace" : "上传 · Upload"}
        </Button>
        {file && (
          <Button tone="danger" onClick={remove}>
            <Trash2 aria-hidden="true" className="size-4" /> 删除 · Remove
          </Button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*,.heic,.heif" className="hidden" onChange={(e) => e.target.files?.length && send(e.target.files)} />
      <div className="mt-2">
        <Notice message={message} />
      </div>
    </div>
  );
}
