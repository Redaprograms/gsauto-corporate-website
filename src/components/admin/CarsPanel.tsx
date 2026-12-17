"use client";

import { ArrowLeft, ExternalLink, Plus, Save, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { chineseName, dictionaryWith, resolve, textIn, type CarRecord, type CarStatus, type Dictionary, type LocalizedText } from "@/lib/stock/records";
import { cn } from "@/lib/utils";
import { BODY_TYPES, DRIVES, POWERTRAINS, TRANSMISSIONS } from "@/types/vehicle";
import { PhotoManager } from "./PhotoManager";
import { api, Button, Card, Field, inputClass, Loading, Notice, Section, useApi, type Message } from "./ui";

type AdminCar = CarRecord & { photos: number; live: { slug: string; image: string | null; sameModel: boolean } | null };
interface CarsData {
  cars: AdminCar[];
  stores: { slug: string; name: LocalizedText; hidden: boolean }[];
  nextId: string;
}

export const STATUS_LABELS: Record<CarStatus, { zh: string; en: string; tone: string }> = {
  available: { zh: "在售", en: "Available", tone: "bg-emerald-50 text-emerald-800" },
  reserved: { zh: "已订", en: "Reserved", tone: "bg-amber-50 text-amber-900" },
  sold: { zh: "已售（不显示）", en: "Sold (hidden)", tone: "bg-porcelain-200 text-ink-700" },
};
const BODY_LABELS: Record<string, string> = { sedan: "轿车 · Sedan", suv: "SUV", mpv: "MPV", van: "面包车/厢式车 · Van", "ev-van": "电动厢式车 · EV van", pickup: "皮卡 · Pickup", truck: "轻卡/微卡 · Light truck", hatchback: "两厢车 · Hatchback", sports: "跑车 · Sports" };
const POWER_LABELS: Record<string, string> = { bev: "纯电动 · Electric", phev: "插电混动 · Plug-in hybrid", erev: "增程式 · Range extender", hev: "油电混动 · Hybrid", gasoline: "汽油 · Petrol", diesel: "柴油 · Diesel" };
const GEAR_LABELS: Record<string, string> = { automatic: "自动 · Automatic", manual: "手动 · Manual", dct: "双离合 · DCT", cvt: "无级变速 · CVT", "single-speed": "单速（电动车）· Single-speed" };
const DRIVE_LABELS: Record<string, string> = { "2wd": "两驱 · 2WD", "4wd": "四驱 · 4WD" };

const wan = (yuan: number | null | undefined) => (yuan == null ? "" : String(Math.round(yuan / 100) / 100));

export function CarsPanel({ onSaved }: { onSaved: () => void }) {
  const { data, error, reload } = useApi<CarsData>("/api/admin/cars");
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [flash, setFlash] = useState<Message>(null);
  const dictionary = useMemo(() => dictionaryWith(data?.cars ?? []), [data]);

  if (error) return <Notice message={{ ok: false, text: error }} />;
  if (!data) return <Loading />;

  if (editing) {
    const car = editing === "new" ? null : data.cars.find((c) => c.id === editing) ?? null;
    return (
      <CarEditor
        key={editing}
        car={car}
        data={data}
        dictionary={dictionary}
        flash={flash}
        onClose={() => {
          setFlash(null);
          setEditing(null);
        }}
        onSaved={async (id, message) => {
          await reload();
          onSaved();
          setFlash(message);
          setEditing(id);
        }}
        onDeleted={async () => {
          await reload();
          onSaved();
          setFlash(null);
          setEditing(null);
        }}
      />
    );
  }
  return <CarList data={data} onOpen={setEditing} />;
}

// ------------------------------------------------------------------ list

function CarList({ data, onOpen }: { data: CarsData; onOpen: (id: string | "new") => void }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<CarStatus | "all">("all");
  // Newest first (cars are kept in the order they were added).
  const all = useMemo(() => [...data.cars].reverse(), [data.cars]);
  const cars = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter((c) => (status === "all" || c.status === status) && (!q || [c.id, chineseName(c), c.brandEn, c.modelEn].join(" ").toLowerCase().includes(q)));
  }, [all, query, status]);
  const count = (s: CarStatus | "all") => (s === "all" ? all.length : all.filter((c) => c.status === s).length);

  return (
    <Card
      title="车辆"
      en="Cars"
      actions={
        <Button tone="primary" onClick={() => onOpen("new")}>
          <Plus aria-hidden="true" className="size-4" /> 添加车辆 · Add a car
        </Button>
      }
    >
      <div className="flex flex-wrap gap-3">
        <label className="relative min-w-60 flex-1">
          <Search aria-hidden="true" className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-steel-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索编号或车型 · Search stock ID or model" className={cn(inputClass, "ps-9 text-sm")} />
        </label>
        <div className="flex flex-wrap gap-1 rounded-xs bg-porcelain-100 p-1 text-sm">
          {(["all", "available", "reserved", "sold"] as const).map((s) => (
            <button key={s} type="button" onClick={() => setStatus(s)} className={cn("rounded-xs px-3 py-1.5", status === s ? "bg-white font-medium shadow-sm" : "text-ink-700 hover:text-ink-900")}>
              {s === "all" ? "全部 · All" : `${STATUS_LABELS[s].zh.replace(/（.*）/, "")} · ${STATUS_LABELS[s].en.replace(/ \(.*\)/, "")}`} <span className="text-steel-400">{count(s)}</span>
            </button>
          ))}
        </div>
      </div>

      <ul className="mt-4 divide-y divide-porcelain-300 overflow-hidden rounded-xs border border-porcelain-300">
        {cars.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => onOpen(c.id)} className={cn("flex w-full items-center gap-4 p-3 text-start hover:bg-porcelain-100", c.status === "sold" && "opacity-60")}>
              <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xs bg-porcelain-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c.live?.image && <img src={c.live.image} alt="" className="size-full object-cover" loading="lazy" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="font-mono text-xs text-steel-500">{c.id}</span>
                <span className="block truncate font-medium">{chineseName(c)}</span>
                <span className="block text-xs text-steel-500">
                  {c.priceCny ? `${wan(c.priceCny)} 万元` : "价格未填 · no price"}
                  {c.store && ` · ${textIn(data.stores.find((s) => s.slug === c.store)?.name, "zh")}`}
                </span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1 text-xs">
                <span className={cn("rounded-full px-2.5 py-0.5", STATUS_LABELS[c.status].tone)}>{STATUS_LABELS[c.status].zh}</span>
                <span className={cn("rounded-full px-2.5 py-0.5", c.photos ? "bg-porcelain-100 text-ink-700" : c.photosFrom ? "bg-amber-50 text-amber-900" : "bg-red-50 text-red-800")}>
                  {c.photos ? `${c.photos} 张照片` : c.photosFrom ? "同款照片" : "无照片 · no photos"}
                </span>
              </span>
            </button>
          </li>
        ))}
        {!cars.length && <li className="p-4 text-sm text-steel-500">没有找到 · Nothing found</li>}
      </ul>
    </Card>
  );
}

// ---------------------------------------------------------------- editor

const KEYS = ["id", "status", "store", "brand", "series", "year", "trim", "brandEn", "modelEn", "trimEn", "bodyType", "powertrain", "transmission", "drive", "seats", "registered", "manufactured", "mileage", "engine", "emission", "price", "msrp", "origin", "originEn", "photosFrom"] as const;
type Form = Record<(typeof KEYS)[number], string>;

function toForm(car: CarRecord | null, nextId: string, defaultStore: string): Form {
  const s = (v: unknown) => (v == null ? "" : String(v));
  if (!car) {
    const empty = Object.fromEntries(KEYS.map((k) => [k, ""])) as Form;
    return { ...empty, id: nextId, status: "available", store: defaultStore, year: String(new Date().getFullYear()) };
  }
  return {
    id: car.id,
    status: car.status,
    store: s(car.store),
    brand: car.brand,
    series: car.series,
    year: s(car.year),
    trim: car.trim,
    brandEn: s(car.brandEn),
    modelEn: s(car.modelEn),
    trimEn: s(car.trimEn),
    bodyType: s(car.bodyType),
    powertrain: s(car.powertrain),
    transmission: s(car.transmission),
    drive: s(car.drive),
    seats: s(car.seats),
    registered: s(car.registered),
    manufactured: s(car.manufactured),
    mileage: car.mileageKm == null ? "" : String(Math.round(car.mileageKm / 10) / 1000),
    engine: s(car.engine),
    emission: s(car.emission),
    price: wan(car.priceCny),
    msrp: wan(car.msrpCny),
    origin: s(car.origin),
    originEn: s(car.originEn),
    photosFrom: s(car.photosFrom),
  };
}

const numberOrNull = (v: string, factor = 1) => {
  const n = Number(v.replace(/[,\s，]/g, ""));
  return v.trim() && Number.isFinite(n) ? n * factor : null;
};

function fromForm(f: Form): CarRecord {
  const t = (v: string) => v.trim() || null;
  return {
    id: f.id.trim(),
    status: f.status as CarStatus,
    store: t(f.store),
    brand: f.brand.trim(),
    series: f.series.trim(),
    year: Number(f.year),
    trim: f.trim.trim(),
    brandEn: t(f.brandEn),
    modelEn: t(f.modelEn),
    trimEn: t(f.trimEn),
    bodyType: (t(f.bodyType) as CarRecord["bodyType"]) ?? null,
    powertrain: (t(f.powertrain) as CarRecord["powertrain"]) ?? null,
    transmission: (t(f.transmission) as CarRecord["transmission"]) ?? null,
    drive: (t(f.drive) as CarRecord["drive"]) ?? null,
    seats: numberOrNull(f.seats),
    registered: t(f.registered),
    manufactured: t(f.manufactured),
    mileageKm: numberOrNull(f.mileage, 10_000) == null ? null : Math.round(numberOrNull(f.mileage, 10_000)!),
    engine: t(f.engine),
    emission: t(f.emission),
    priceCny: numberOrNull(f.price, 10_000) == null ? null : Math.round(numberOrNull(f.price, 10_000)!),
    msrpCny: numberOrNull(f.msrp, 10_000) == null ? null : Math.round(numberOrNull(f.msrp, 10_000)!),
    origin: t(f.origin),
    originEn: t(f.originEn),
    photosFrom: t(f.photosFrom),
  };
}

function CarEditor({ car, data, dictionary, flash, onClose, onSaved, onDeleted }: { car: AdminCar | null; data: CarsData; dictionary: Dictionary; flash: Message; onClose: () => void; onSaved: (id: string, message: Message) => void; onDeleted: () => void }) {
  const defaultStore = data.stores.length === 1 ? data.stores[0]!.slug : "";
  const initial = useMemo(() => toForm(car, data.nextId, defaultStore), [car, data.nextId, defaultStore]);
  const [form, setForm] = useState<Form>(initial);
  const [message, setMessage] = useState<Message>(car ? flash : { ok: true, text: "填写车辆信息后点击“保存”，然后添加照片。· Fill in the car, press Save, then add photos." });
  const [busy, setBusy] = useState(false);
  const dirty = KEYS.some((k) => form[k] !== initial[k]);
  const set = (key: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));

  // What the website will show, with the empty fields worked out.
  const record = fromForm({ ...form, year: form.year || "2024" });
  const auto = resolve({ ...record, brandEn: null, modelEn: null, trimEn: null, bodyType: null, powertrain: null, transmission: null, drive: null, seats: null, originEn: null }, dictionary);
  const shown = resolve(record, dictionary);
  const brands = useMemo(() => [...new Set([...Object.keys(dictionary.brands), ...data.cars.map((c) => c.brand)])].sort(), [dictionary, data.cars]);
  const series = useMemo(() => {
    const own = Object.keys(dictionary.series)
      .filter((k) => k.startsWith(`${form.brand.trim()}|`))
      .map((k) => k.split("|")[1]!);
    return [...new Set([...own, ...data.cars.filter((c) => c.brand === form.brand.trim()).map((c) => c.series)])].sort();
  }, [dictionary, data.cars, form.brand]);
  const trims = useMemo(() => [...new Set(data.cars.filter((c) => c.brand === form.brand.trim() && c.series === form.series.trim()).map((c) => c.trim).filter(Boolean))].sort(), [data.cars, form.brand, form.series]);

  function close() {
    if (!dirty || window.confirm("有未保存的修改，确定离开？· Leave without saving your changes?")) onClose();
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const saved = await api<{ car: CarRecord }>(car ? `/api/admin/cars?id=${encodeURIComponent(car.id)}` : "/api/admin/cars", { method: car ? "PUT" : "POST", json: fromForm(form) });
      const done = { ok: true, text: car ? "已保存，网站正在更新（约 2–4 分钟）· Saved: the website is updating (2–4 minutes)" : "已添加！网站正在更新。现在可以在下方添加照片。· Added: the website is updating. Now add the photos below." };
      setMessage(done);
      onSaved(saved.car.id, done);
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!car) return;
    if (!window.confirm(`删除 ${car.id}「${chineseName(car)}」？\n\n如果这辆车只是卖掉了，请把状态改为“已售”，不要删除。删除后车辆从网站和管理页面中移除。\n\nDelete this car? If it was sold, set its status to "Sold" instead. Deleting removes it from the website and from this list.`)) return;
    setBusy(true);
    try {
      await api(`/api/admin/cars?id=${encodeURIComponent(car.id)}`, { method: "DELETE" });
      onDeleted();
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
      setBusy(false);
    }
  }

  const autoText = (value: string | null | undefined, labels?: Record<string, string>) => (value ? `自动 · Auto: ${labels?.[value] ?? value}` : "自动 · Auto");
  const missing = (ok: boolean) => (ok ? undefined : <span className="text-red-700">未知，请填写英文 · Unknown: please enter the English name</span>);

  return (
    <div className="grid gap-6">
      <Card
        title={car ? `编辑车辆 ${car.id}` : "添加车辆"}
        en={car ? "Edit car" : "Add a car"}
        actions={
          <div className="flex flex-wrap gap-2">
            {car?.live && (
              <a href={`/zh/vehicles/${car.live.slug}`} target="_blank" rel="noopener" className="flex h-11 items-center gap-2 rounded-xs px-3 text-sm text-signal-600 hover:underline">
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
          <div className="rounded-xs bg-porcelain-100 p-4 text-sm">
            <p>
              <span className="text-steel-500">中文网站显示 · Chinese site: </span>
              <b>{form.brand && form.series ? chineseName(record) : "—"}</b>
            </p>
            <p className="mt-1">
              <span className="text-steel-500">英文网站显示 · English site: </span>
              <b>{form.brand && form.series ? `${form.year} ${shown.brand} ${shown.model} ${shown.trim}` : "—"}</b>
            </p>
          </div>

          <Section title="基本信息" en="Basics">
            <Field label="车辆编号" en="Stock ID" required hint="字母、数字和“-”，例如 A0218。也是照片文件夹的名称。· Letters, digits and “-”.">
              <input className={inputClass} value={form.id} onChange={set("id")} required pattern="[A-Za-z0-9\-]{1,20}" maxLength={20} />
            </Field>
            <Field label="状态" en="Status" required hint="卖掉的车请选“已售”，网站不再显示。· Sold cars: choose Sold, they leave the website.">
              <select className={inputClass} value={form.status} onChange={set("status")}>
                {(Object.keys(STATUS_LABELS) as CarStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s].zh} · {STATUS_LABELS[s].en}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="门店" en="Store">
              <select className={inputClass} value={form.store} onChange={set("store")}>
                <option value="">— 无 · None —</option>
                {data.stores.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {textIn(s.name, "zh")}
                    {s.hidden ? "（未显示 · hidden）" : ""}
                  </option>
                ))}
              </select>
            </Field>
          </Section>

          <Section title="车型" en="Model (in Chinese)">
            <Field label="品牌" en="Brand" required hint="例如 比亚迪 · e.g. 比亚迪 (BYD)">
              <input className={inputClass} value={form.brand} onChange={set("brand")} required list="brand-list" maxLength={30} />
              <datalist id="brand-list">{brands.map((b) => <option key={b} value={b} />)}</datalist>
            </Field>
            <Field label="车型" en="Model series" required hint="例如 元UP · e.g. 元UP">
              <input className={inputClass} value={form.series} onChange={set("series")} required list="series-list" maxLength={60} />
              <datalist id="series-list">{series.map((s) => <option key={s} value={s} />)}</datalist>
            </Field>
            <Field label="年款" en="Model year" required>
              <input className={inputClass} type="number" min={1990} max={2040} value={form.year} onChange={set("year")} required />
            </Field>
            <Field label="配置" en="Trim" hint="例如 401KM 活力版 · e.g. 401KM 活力版" className="sm:col-span-2 lg:col-span-3">
              <input className={inputClass} value={form.trim} onChange={set("trim")} list="trim-list" maxLength={100} />
              <datalist id="trim-list">{trims.map((t) => <option key={t} value={t} />)}</datalist>
            </Field>
          </Section>

          <Section title="英文名称" en="English names (other languages)">
            <Field label="英文品牌" en="Brand in English" hint={form.brand ? missing(auto.known.brand) ?? `留空 = ${auto.brand} · Empty = ${auto.brand}` : undefined}>
              <input className={cn(inputClass, form.brand && !auto.known.brand && !form.brandEn && "border-red-400")} value={form.brandEn} onChange={set("brandEn")} placeholder={auto.known.brand ? auto.brand : ""} maxLength={40} />
            </Field>
            <Field label="英文车型" en="Model in English" hint={form.series ? missing(auto.known.model) ?? `留空 = ${auto.model} · Empty = ${auto.model}` : undefined}>
              <input className={cn(inputClass, form.series && !auto.known.model && !form.modelEn && "border-red-400")} value={form.modelEn} onChange={set("modelEn")} placeholder={auto.known.model ? auto.model : ""} maxLength={60} />
            </Field>
            <Field label="英文配置" en="Trim in English" hint={auto.known.trim ? undefined : `留空 = 自动生成「${auto.trim || "—"}」· Empty = built automatically`}>
              <input className={inputClass} value={form.trimEn} onChange={set("trimEn")} placeholder={auto.trim} maxLength={100} />
            </Field>
            <Field label="车身类型" en="Body type">
              <select className={inputClass} value={form.bodyType} onChange={set("bodyType")}>
                <option value="">{autoText(auto.bodyType, BODY_LABELS)}</option>
                {BODY_TYPES.map((b) => <option key={b} value={b}>{BODY_LABELS[b]}</option>)}
              </select>
            </Field>
          </Section>

          <Section title="车况" en="Condition and specs">
            <Field label="上牌日期" en="First registered" hint="新车留空 · Empty for a new car">
              <input className={inputClass} type="month" value={form.registered} onChange={set("registered")} />
            </Field>
            <Field label="出厂日期" en="Manufactured">
              <input className={inputClass} type="month" value={form.manufactured} onChange={set("manufactured")} />
            </Field>
            <Field label="表显里程（万公里）" en="Mileage (10,000 km)" hint={form.mileage ? `= ${Math.round((numberOrNull(form.mileage) ?? 0) * 10_000).toLocaleString("zh-CN")} 公里 km` : "例如 1.5 = 15,000 公里"}>
              <input className={inputClass} inputMode="decimal" value={form.mileage} onChange={set("mileage")} />
            </Field>
            <Field label="排量" en="Engine" hint="例如 1.5T · 电动车留空 · Empty for electric cars">
              <input className={inputClass} value={form.engine} onChange={set("engine")} maxLength={20} />
            </Field>
            <Field label="排放标准 / 能源" en="Emission / energy">
              <input className={inputClass} value={form.emission} onChange={set("emission")} list="emission-list" maxLength={30} />
              <datalist id="emission-list">{["国VI", "国V", "国IV", "新能源", "欧IV"].map((v) => <option key={v} value={v} />)}</datalist>
            </Field>
            <Field label="动力类型" en="Powertrain">
              <select className={inputClass} value={form.powertrain} onChange={set("powertrain")}>
                <option value="">{autoText(auto.powertrain, POWER_LABELS)}</option>
                {POWERTRAINS.map((p) => <option key={p} value={p}>{POWER_LABELS[p]}</option>)}
              </select>
            </Field>
            <Field label="变速箱" en="Gearbox">
              <select className={inputClass} value={form.transmission} onChange={set("transmission")}>
                <option value="">{autoText(auto.transmission, GEAR_LABELS)}</option>
                {TRANSMISSIONS.map((t) => <option key={t} value={t}>{GEAR_LABELS[t]}</option>)}
              </select>
            </Field>
            <Field label="驱动方式" en="Drive">
              <select className={inputClass} value={form.drive} onChange={set("drive")}>
                <option value="">{autoText(auto.drive, DRIVE_LABELS)}</option>
                {DRIVES.map((d) => <option key={d} value={d}>{DRIVE_LABELS[d]}</option>)}
              </select>
            </Field>
            <Field label="座位数" en="Seats" hint={auto.seats ? `留空 = ${auto.seats}` : undefined}>
              <input className={inputClass} type="number" min={1} max={60} value={form.seats} onChange={set("seats")} placeholder={auto.seats ? String(auto.seats) : ""} />
            </Field>
          </Section>

          <Section title="价格" en="Price">
            <Field label="网络标价（万元）" en="Price (10,000 CNY)" hint={form.price ? `= ¥${Math.round((numberOrNull(form.price) ?? 0) * 10_000).toLocaleString("zh-CN")} · 留空 = 显示“询价” · Empty = “Price on request”` : "例如 8.3 = ¥83,000 · 留空 = 显示“询价”"}>
              <input className={inputClass} inputMode="decimal" value={form.price} onChange={set("price")} />
            </Field>
            <Field label="新车指导价（万元）" en="New car price (10,000 CNY)">
              <input className={inputClass} inputMode="decimal" value={form.msrp} onChange={set("msrp")} />
            </Field>
            <p className="self-end text-xs text-red-700 sm:col-span-2 lg:col-span-1">
              所有内容都会公开显示：不要填写底价、车牌、车架号或人名。
              <br />
              Everything here is public: never enter floor prices, plates, VINs or people’s names.
            </p>
          </Section>

          <Section title="其他" en="Other">
            <Field label="车源地" en="Location" hint="例如 湖南 长沙；在广州车场的车留空 · Empty = at the Guangzhou yard">
              <input className={inputClass} value={form.origin} onChange={set("origin")} maxLength={40} />
            </Field>
            <Field label="英文车源地" en="Location in English" hint={form.origin && !auto.location ? <span className="text-red-700">未知，请填写，例如 Changsha, Hunan · Unknown: please enter</span> : undefined}>
              <input className={inputClass} value={form.originEn} onChange={set("originEn")} placeholder={auto.location?.en ?? ""} maxLength={60} />
            </Field>
            <Field label="暂用其他车辆的照片" en="Use photos of another car" hint="这辆车还没有照片时，显示同款车的照片（标注为示意图）。填写那辆车的编号。· While this car has no photos, show those of a car of the same model (marked as representative).">
              <input className={inputClass} value={form.photosFrom} onChange={set("photosFrom")} list="id-list" maxLength={20} />
              <datalist id="id-list">{data.cars.filter((c) => c.photos > 0 && c.brand === form.brand.trim()).map((c) => <option key={c.id} value={c.id}>{chineseName(c)}</option>)}</datalist>
            </Field>
          </Section>

          <Notice message={message} />

          <div className="sticky bottom-0 -mx-5 flex flex-wrap items-center justify-between gap-3 border-t border-porcelain-300 bg-white/95 px-5 py-3 backdrop-blur sm:-mx-7 sm:px-7">
            <div className="flex gap-2">
              <Button tone="primary" type="submit" disabled={busy || (!!car && !dirty)} className="min-w-36">
                <Save aria-hidden="true" className="size-4" /> {busy ? "保存中… · Saving…" : "保存 · Save"}
              </Button>
              <Button tone="quiet" onClick={close}>
                取消 · Cancel
              </Button>
            </div>
            {car && (
              <Button tone="danger" onClick={remove} disabled={busy}>
                <Trash2 aria-hidden="true" className="size-4" /> 删除车辆 · Delete car
              </Button>
            )}
          </div>
        </form>
      </Card>

      {car ? (
        <Card title="照片" en="Photos">
          <PhotoManager owner={{ car: car.id }} />
        </Card>
      ) : (
        <p className="rounded-xs border border-dashed border-porcelain-300 p-6 text-center text-steel-500">保存后即可添加照片 · Save the car first, then add its photos</p>
      )}
    </div>
  );
}
