"use client";

import { Copy, ExternalLink, Pencil, Plus, Save, Ship, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { findPort, PORTS } from "@/lib/shipment/ports";
import { liveShipLink, SHIPMENT_STEPS, type Shipment, type ShipmentStep } from "@/lib/shipment/records";
import { cn } from "@/lib/utils";
import { api, Button, Card, Field, inputClass, Loading, Notice, Section, useApi, when, type Message } from "./ui";

export const STEP_LABELS: Record<ShipmentStep, string> = {
  preparing: "备货中 · Preparing",
  loaded: "已装船 · Loaded",
  sailing: "海上运输 · At sea",
  arrived: "已到港 · Arrived",
  customs: "清关中 · Customs",
  delivered: "已交付 · Delivered",
};

type Fields = Omit<Shipment, "code" | "steps" | "history" | "createdAt" | "updatedAt">;
type Form = { [K in keyof Fields]: string };

const EMPTY: Form = { status: "preparing", customer: "", cars: "", vessel: "", imo: "", container: "", billOfLading: "", from: "Guangzhou (Nansha), China", to: "", departure: "", eta: "", location: "", note: "", internalNote: "", language: "en" };

const toForm = (s: Shipment | null): Form => (s ? ({ ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, s[k as keyof Fields] || EMPTY[k as keyof Form]])) } as Form) : EMPTY);

const LANGUAGES: Record<string, string> = { en: "英语 · English", fr: "法语 · Français", ar: "阿拉伯语 · العربية", ru: "俄语 · Русский", zh: "中文 · Chinese" };

/** The link sent to the buyer, in their language. */
const trackingLink = (s: Pick<Shipment, "code" | "language">) => `${window.location.origin}/${s.language || "en"}/track?code=${s.code}`;

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    window.prompt("复制这个链接 · Copy this link", text);
    return false;
  }
}

type Editing = { code: string | null } | null;

export function ShipmentsPanel() {
  const { data, error, reload } = useApi<{ shipments: Shipment[] }>("/api/admin/shipments");
  const [editing, setEditing] = useState<Editing>(null);
  const [filter, setFilter] = useState<"active" | "all">("active");
  const [message, setMessage] = useState<Message>(null);
  const all = useMemo(() => data?.shipments ?? [], [data]);
  const shown = filter === "active" ? all.filter((s) => s.status !== "delivered") : all;

  if (error) return <Notice message={{ ok: false, text: error }} />;
  if (!data) return <Loading />;

  const current = editing?.code ? (all.find((s) => s.code === editing.code) ?? null) : null;

  async function remove(s: Shipment) {
    if (!window.confirm(`删除这条发货记录？客户将无法再查询。· Delete this shipment? The buyer will no longer be able to track it.\n${s.code} · ${s.customer ?? ""}`)) return;
    setMessage(null);
    try {
      await api(`/api/admin/shipments?code=${s.code}`, { method: "DELETE" });
      if (editing?.code === s.code) setEditing(null);
      await reload();
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    }
  }

  return (
    <div className="grid gap-6">
      <Card
        title="发货跟踪"
        en="Shipments"
        actions={
          !editing && (
            <Button tone="primary" onClick={() => (setMessage(null), setEditing({ code: null }))}>
              <Plus aria-hidden="true" className="size-4" /> 新建发货 · New shipment
            </Button>
          )
        }
      >
        <p className="text-sm text-ink-700">
          每批发货新建一条记录，系统会生成追踪号（例如 GS-7KQ2-M9XP）。把追踪链接发给客户，客户在网站“货运追踪”页面输入追踪号即可查看状态。状态有变化时（装船、到港……）更新这里，网站立即显示，不需要发布。起运港和目的港从列表中选择时，页面会显示航线地图和按日期估算的船位；每次改变状态或当前位置，都会自动加入追踪记录。网站上的示例追踪号 GS-EXAMPLE 是演示用的，不是真实货物。
          <br />
          <span className="text-steel-500">
            Add one record per shipment: it gets a tracking number. Send the tracking link to the buyer; they see the status on the website’s Track page. When the status changes (loaded, arrived…), update it here: the website shows it at once. Pick the ports from the list and the page shows the route on a map, with the ship’s position estimated from the dates; each change of status or current location is added to the tracking history. GS-EXAMPLE on the website is a demonstration, not a real shipment.
          </span>
        </p>
        <p className="mt-3 rounded-xs bg-amber-50 p-3 text-xs leading-5 text-amber-900">
          客户能看到：货物、船名、集装箱号、提单号、港口、日期、状态、当前位置、追踪记录和“给客户的说明”。客户姓名和内部备注不会显示。不要填写车架号（VIN）或车牌。
          <br />
          The buyer sees the cars, ship, container, B/L, ports, dates, status, current location, tracking history and the note for the buyer. The customer name and the internal note are never shown. Do not write VINs or plate numbers.
        </p>
        <div className="mt-4">
          <Notice message={message} />
        </div>
      </Card>

      {editing && (
        <ShipmentForm
          key={editing.code ?? "new"}
          shipment={current}
          onCancel={() => setEditing(null)}
          onSaved={async (saved, created) => {
            setEditing(null);
            await reload();
            setMessage({
              ok: true,
              text: created ? `已创建，追踪号 ${saved.code}。点击“复制链接”发给客户。· Created: tracking number ${saved.code}. Press “Copy link” and send it to the buyer.` : `已保存，网站已更新 · Saved: the tracking page shows it now (${saved.code})`,
            });
          }}
        />
      )}

      <Card title="所有发货" en="All shipments">
        <div className="flex flex-wrap gap-1 rounded-xs bg-porcelain-100 p-1 text-sm sm:w-fit">
          {(["active", "all"] as const).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} className={cn("rounded-xs px-3 py-1.5", filter === f ? "bg-white font-medium shadow-sm" : "text-ink-700 hover:text-ink-900")}>
              {f === "active" ? "进行中 · In progress" : "全部 · All"} <span className="text-steel-400">{f === "active" ? all.filter((s) => s.status !== "delivered").length : all.length}</span>
            </button>
          ))}
        </div>
        <ul className="mt-4 space-y-3">
          {shown.map((s) => (
            <ShipmentItem key={s.code} shipment={s} onEdit={() => (setMessage(null), setEditing({ code: s.code }), window.scrollTo({ top: 0, behavior: "smooth" }))} onDelete={() => remove(s)} onCopied={(ok) => setMessage({ ok: true, text: ok ? `已复制 ${s.code} 的追踪链接（${LANGUAGES[s.language || "en"]}）· Tracking link copied` : `追踪链接 · Tracking link: ${trackingLink(s)}` })} />
          ))}
          {!shown.length && <li className="rounded-xs border border-dashed border-porcelain-300 p-6 text-center text-steel-500">{filter === "active" ? "没有进行中的发货 · No shipments in progress" : "还没有发货记录 · No shipments yet"}</li>}
        </ul>
      </Card>
    </div>
  );
}

function ShipmentItem({ shipment: s, onEdit, onDelete, onCopied }: { shipment: Shipment; onEdit: () => void; onDelete: () => void; onCopied: (ok: boolean) => void }) {
  const live = liveShipLink(s);
  const step = SHIPMENT_STEPS.indexOf(s.status);
  return (
    <li className={cn("rounded-xs border p-4", s.status === "delivered" ? "border-porcelain-300 bg-porcelain-50" : "border-porcelain-300 bg-white")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-base font-semibold tracking-wide" dir="ltr">{s.code}</span>
            <span className={cn("rounded-full px-2 py-0.5 text-xs", s.status === "delivered" ? "bg-emerald-50 text-emerald-800" : "bg-signal-600/10 text-signal-700")}>{STEP_LABELS[s.status]}</span>
          </p>
          <p className="mt-1 font-medium">{s.customer}</p>
          {s.cars && <p className="text-sm text-ink-700">{s.cars}</p>}
          <p className="mt-1 text-xs text-steel-500">
            {[s.from, s.to].filter(Boolean).join(" → ")}
            {s.vessel && ` · ${s.vessel}`}
            {s.container && ` · ${s.container}`}
            {s.eta && ` · 预计到港 ETA ${s.eta}`}
            {` · 更新 Updated ${when(s.updatedAt)}`}
          </p>
          <div className="mt-2 flex gap-1" aria-hidden="true">
            {SHIPMENT_STEPS.map((k, i) => (
              <span key={k} className={cn("h-1.5 w-8 rounded-full", i <= step ? "bg-signal-600" : "bg-porcelain-300")} />
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button tone="primary" onClick={async () => onCopied(await copy(trackingLink(s)))}>
            <Copy aria-hidden="true" className="size-4" /> 复制链接 · Copy link
          </Button>
          <a href={`/${s.language || "en"}/track?code=${s.code}`} target="_blank" rel="noopener" className="flex h-11 items-center gap-2 rounded-xs border border-porcelain-300 px-3 text-sm hover:border-ink-900">
            <ExternalLink aria-hidden="true" className="size-4" /> 查看 · View
          </a>
          {live && (
            <a href={live} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center gap-2 rounded-xs border border-porcelain-300 px-3 text-sm hover:border-ink-900">
              <Ship aria-hidden="true" className="size-4" /> 船位 · Ship
            </a>
          )}
          <Button tone="quiet" onClick={onEdit}>
            <Pencil aria-hidden="true" className="size-4" /> 修改 · Edit
          </Button>
          <Button tone="danger" onClick={onDelete} aria-label="删除 · Delete">
            <Trash2 aria-hidden="true" className="size-4" />
          </Button>
        </div>
      </div>
    </li>
  );
}

function ShipmentForm({ shipment, onCancel, onSaved }: { shipment: Shipment | null; onCancel: () => void; onSaved: (saved: Shipment, created: boolean) => void }) {
  const [form, setForm] = useState<Form>(() => toForm(shipment));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const set = (key: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const { shipment: saved } = await api<{ shipment: Shipment }>(shipment ? `/api/admin/shipments?code=${shipment.code}` : "/api/admin/shipments", { method: shipment ? "PUT" : "POST", json: form });
      onSaved(saved, !shipment);
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
      setBusy(false);
    }
  }

  return (
    <Card title={shipment ? `修改 ${shipment.code}` : "新建发货"} en={shipment ? "Edit shipment" : "New shipment"}>
      <form onSubmit={save} className="grid gap-6">
        <Section title="状态" en="Status">
          <Field label="当前状态" en="Current status" required hint="改变状态时，网站自动记录今天的日期 · When the status changes, today’s date is recorded">
            <select className={inputClass} value={form.status} onChange={set("status")}>
              {SHIPMENT_STEPS.map((k) => (
                <option key={k} value={k}>{STEP_LABELS[k]}</option>
              ))}
            </select>
          </Field>
          <Field label="客户" en="Customer" required hint="只有员工看得到 · Staff only, never shown">
            <input className={inputClass} value={form.customer} onChange={set("customer")} maxLength={80} required placeholder="例如 Ahmed Motors, Dubai" />
          </Field>
          <Field label="货物" en="Cars shipped" hint="客户可见，不要写车架号 · Shown to the buyer, no VINs">
            <input className={inputClass} value={form.cars} onChange={set("cars")} maxLength={200} placeholder="例如 2 × BYD Song Plus 2024" />
          </Field>
          <Field label="客户语言" en="Buyer’s language" hint="复制的追踪链接用这个语言打开 · The copied tracking link opens in it">
            <select className={inputClass} value={form.language} onChange={set("language")}>
              {Object.entries(LANGUAGES).map(([code, name]) => (
                <option key={code} value={code}>{name}</option>
              ))}
            </select>
          </Field>
        </Section>

        <Section title="船和集装箱" en="Ship and container">
          <Field label="船名" en="Ship name" hint="例如 XIA MEN ZE AN">
            <input className={inputClass} value={form.vessel} onChange={set("vessel")} maxLength={60} />
          </Field>
          <Field
            label="IMO 编号"
            en="IMO number"
            hint={
              <>
                7 位数字，用于显示船的实时位置。在{" "}
                <a href={`https://www.vesselfinder.com/vessels?name=${encodeURIComponent(form.vessel)}`} target="_blank" rel="noopener noreferrer" className="text-signal-600 hover:underline">VesselFinder</a>{" "}
                按船名搜索可找到 · 7 digits, for the live position (search the ship name on VesselFinder)
              </>
            }
          >
            <input className={inputClass} value={form.imo} onChange={set("imo")} inputMode="numeric" maxLength={12} placeholder="例如 9638628" />
          </Field>
          <Field label="集装箱号" en="Container number" hint="例如 CSQU3054383（滚装船可不填）· Leave empty for ro-ro">
            <input className={inputClass} value={form.container} onChange={set("container")} maxLength={15} />
          </Field>
          <Field label="提单号" en="B/L number">
            <input className={inputClass} value={form.billOfLading} onChange={set("billOfLading")} maxLength={40} />
          </Field>
        </Section>

        <Section title="航线和日期" en="Route and dates">
          <Field label="起运港" en="From" hint={portHint(form.from)}>
            <input className={inputClass} value={form.from} onChange={set("from")} maxLength={80} list="shipment-ports" />
          </Field>
          <Field label="目的港" en="To" hint={portHint(form.to, "例如 Jebel Ali (Dubai), UAE")}>
            <input className={inputClass} value={form.to} onChange={set("to")} maxLength={80} list="shipment-ports" />
          </Field>
          <datalist id="shipment-ports">
            {PORTS.map((p) => (
              <option key={p.id} value={p.name} />
            ))}
          </datalist>
          <Field label="当前位置" en="Current location" hint="客户可见，可不填：海上运输时网站按日期估算 · Shown to the buyer; optional, estimated from the dates at sea">
            <input className={inputClass} value={form.location} onChange={set("location")} maxLength={100} placeholder="例如 Singapore, transshipment" />
          </Field>
          <Field label="开船日期" en="Departure">
            <input className={inputClass} type="date" value={form.departure} onChange={set("departure")} />
          </Field>
          <Field label="预计到港" en="Estimated arrival">
            <input className={inputClass} type="date" value={form.eta} onChange={set("eta")} min={form.departure || undefined} />
          </Field>
        </Section>

        <fieldset className="grid gap-4 border-t border-porcelain-300 pt-5 sm:grid-cols-2">
          <legend className="pe-3 text-base font-semibold">
            说明 <span className="font-normal text-steel-500">· Notes</span>
          </legend>
          <Field label="给客户的说明" en="Note for the buyer" hint="客户可见，建议用英文 · Shown to the buyer, best in English">
            <textarea className={cn(inputClass, "h-28 py-2")} value={form.note} onChange={set("note")} maxLength={600} placeholder="e.g. Transshipment in Singapore, expected delay of 2 days." />
          </Field>
          <Field label="内部备注" en="Internal note" hint="只有员工看得到 · Staff only">
            <textarea className={cn(inputClass, "h-28 py-2")} value={form.internalNote} onChange={set("internalNote")} maxLength={1000} />
          </Field>
        </fieldset>

        <Notice message={message} />
        <div className="flex flex-wrap gap-3">
          <Button tone="primary" type="submit" disabled={busy} className="min-w-36">
            <Save aria-hidden="true" className="size-4" /> {busy ? "保存中… · Saving…" : shipment ? "保存 · Save" : "创建 · Create"}
          </Button>
          <Button tone="quiet" onClick={onCancel} disabled={busy}>
            <X aria-hidden="true" className="size-4" /> 取消 · Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}

/** Says whether the map can draw the route from a typed port. */
function portHint(typed: string, example?: string) {
  if (!typed.trim()) return example;
  const port = findPort(typed);
  return port ? `✓ 地图可显示 · On the map as ${port.name}` : "地图上找不到这个港口，请从列表中选择 · Not on the map: pick a port from the list";
}
