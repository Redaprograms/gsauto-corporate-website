"use client";

import { Check, ExternalLink, Mail, MailWarning, RotateCcw, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import type { SavedInquiry } from "@/lib/inquiry/store";
import { cn } from "@/lib/utils";
import { api, Button, Card, Loading, Notice, useApi, when, type Message } from "./ui";

const TYPES: Record<string, string> = {
  vehicle: "购车 · Vehicle",
  lease: "租赁 · Lease",
  bid: "竞拍出价 · Bid",
  parts: "配件/商城 · Parts",
  services: "服务 · Services",
  partnership: "合作 · Partnership",
  other: "其他 · Other",
};

const LANGUAGES: Record<string, string> = { en: "英语 English", zh: "中文 Chinese", fr: "法语 French", ar: "阿拉伯语 Arabic", ru: "俄语 Russian" };

type Filter = "new" | "all";

export function InquiriesPanel({ onChanged }: { onChanged: () => void }) {
  const { data, error, reload } = useApi<{ inquiries: SavedInquiry[] }>("/api/admin/inquiries");
  const [filter, setFilter] = useState<Filter>("new");
  const [message, setMessage] = useState<Message>(null);
  const all = useMemo(() => data?.inquiries ?? [], [data]);
  const shown = filter === "new" ? all.filter((i) => !i.handled) : all;

  async function act(task: Promise<unknown>) {
    setMessage(null);
    try {
      await task;
      await reload();
      onChanged();
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    }
  }

  if (error) return <Notice message={{ ok: false, text: error }} />;
  if (!data) return <Loading />;

  return (
    <Card title="询价" en="Inquiries">
      <p className="text-sm text-ink-700">
        客户在网站上提交的所有询价和竞拍出价都保存在这里（即使邮件没有发出）。回复客户后，点击“已处理”。
        <br />
        <span className="text-steel-500">Every inquiry and bid sent from the website is kept here, even when the email could not be sent. After answering the buyer, press Handled.</span>
      </p>
      <div className="mt-4 flex flex-wrap gap-1 rounded-xs bg-porcelain-100 p-1 text-sm sm:w-fit">
        {(["new", "all"] as const).map((f) => (
          <button key={f} type="button" onClick={() => setFilter(f)} className={cn("rounded-xs px-3 py-1.5", filter === f ? "bg-white font-medium shadow-sm" : "text-ink-700 hover:text-ink-900")}>
            {f === "new" ? "待处理 · To answer" : "全部 · All"} <span className="text-steel-400">{f === "new" ? all.filter((i) => !i.handled).length : all.length}</span>
          </button>
        ))}
      </div>
      <div className="mt-3">
        <Notice message={message} />
      </div>

      <ul className="mt-4 space-y-4">
        {shown.map((item) => (
          <InquiryItem
            key={item.reference}
            item={item}
            onHandled={(handled) => act(api(`/api/admin/inquiries?ref=${item.reference}`, { method: "PATCH", json: { handled } }))}
            onDelete={() => window.confirm(`删除这条询价？· Delete this inquiry?\n${item.reference} · ${item.inquiry.name}`) && act(api(`/api/admin/inquiries?ref=${item.reference}`, { method: "DELETE" }))}
          />
        ))}
        {!shown.length && <li className="rounded-xs border border-dashed border-porcelain-300 p-6 text-center text-steel-500">{filter === "new" ? "没有待处理的询价 · Nothing to answer" : "还没有询价 · No inquiries yet"}</li>}
      </ul>
    </Card>
  );
}

function InquiryItem({ item, onHandled, onDelete }: { item: SavedInquiry; onHandled: (handled: boolean) => void; onDelete: () => void }) {
  const q = item.inquiry;
  const phoneDigits = q.phone?.replace(/\D/g, "") ?? "";
  const rows: [string, React.ReactNode][] = [];
  if (q.company) rows.push(["公司 · Company", q.company]);
  if (q.country) rows.push(["国家 · Country", q.country]);
  if (q.email) rows.push(["邮箱 · Email", <a key="e" href={`mailto:${q.email}?subject=${encodeURIComponent(`GSAUTO ${item.reference}`)}`} className="break-all text-signal-600 hover:underline">{q.email}</a>]);
  if (q.phone)
    rows.push([
      "电话/WhatsApp · Phone",
      <span key="p" className="flex flex-wrap gap-x-3" dir="ltr">
        <a href={`tel:${q.phone}`} className="text-signal-600 hover:underline">{q.phone}</a>
        {phoneDigits.length >= 8 && <a href={`https://wa.me/${phoneDigits}`} target="_blank" rel="noopener noreferrer" className="text-signal-600 hover:underline">WhatsApp</a>}
      </span>,
    ]);
  if (q.vehicle) rows.push(["车辆/商品 · Item", q.vehicle]);
  if (q.lotId) rows.push(["拍品 · Lot", q.lotId]);
  if (q.bidAmount != null) rows.push(["出价 · Bid", <strong key="b">US$ {q.bidAmount.toLocaleString("en-US")}</strong>]);
  if (q.productSku) rows.push(["商品编号 · Product", q.productSku]);
  if (q.quantity != null) rows.push(["数量 · Quantity", String(q.quantity)]);
  rows.push(["语言 · Language", LANGUAGES[q.locale] ?? q.locale]);

  return (
    <li className={cn("rounded-xs border p-4 sm:p-5", item.handled ? "border-porcelain-300 bg-porcelain-50 opacity-75" : "border-signal-500/40 bg-white")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            {q.name}
            <span className="rounded-full bg-porcelain-200 px-2 py-0.5 text-xs font-normal text-ink-700">{TYPES[q.inquiryType] ?? q.inquiryType}</span>
            {item.handled && (
              <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-normal text-emerald-800">
                <Check aria-hidden="true" className="size-3" /> 已处理 · Handled
              </span>
            )}
          </p>
          <p className="mt-1 text-xs text-steel-500">
            {when(item.receivedAt)} · {item.reference}
            {item.emailed === false && (
              <span className="ms-2 inline-flex items-center gap-1 text-amber-700">
                <MailWarning aria-hidden="true" className="size-3.5" /> 未发送邮件 · Not emailed
              </span>
            )}
            {item.emailed === true && (
              <span className="ms-2 inline-flex items-center gap-1">
                <Mail aria-hidden="true" className="size-3.5" /> 已发送邮件 · Emailed
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {item.handled ? (
            <Button tone="quiet" onClick={() => onHandled(false)}>
              <RotateCcw aria-hidden="true" className="size-4" /> 改为待处理 · Not handled
            </Button>
          ) : (
            <Button tone="primary" onClick={() => onHandled(true)}>
              <Check aria-hidden="true" className="size-4" /> 已处理 · Handled
            </Button>
          )}
          <Button tone="danger" onClick={onDelete} aria-label="删除 · Delete">
            <Trash2 aria-hidden="true" className="size-4" />
          </Button>
        </div>
      </div>

      <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex gap-2">
            <dt className="w-36 shrink-0 text-steel-500">{label}</dt>
            <dd className="min-w-0">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 whitespace-pre-wrap rounded-xs bg-porcelain-100 p-3 text-sm leading-6">{q.message}</p>
      {/* Typed by the visitor: only web addresses become links. */}
      {q.pageUrl && /^https?:\/\//i.test(q.pageUrl) && (
        <a href={q.pageUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-signal-600 hover:underline">
          <ExternalLink aria-hidden="true" className="size-3.5" /> 发送页面 · Sent from this page
        </a>
      )}
    </li>
  );
}
