"use client";

import { AlertTriangle, Building2, Car, CheckCircle2, ChevronDown, Download, ExternalLink, FileSpreadsheet, Gavel, Inbox, Info, KeyRound, Loader2, LogOut, Newspaper, RefreshCw, Settings, Ship, ShoppingBag, Store, Upload, XCircle } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CarsPanel } from "./CarsPanel";
import { CompanyPanel } from "./CompanyPanel";
import { LotsPanel, MallPanel, NewsPanel } from "./ContentTabs";
import { InquiriesPanel } from "./InquiriesPanel";
import { ShipmentsPanel } from "./ShipmentsPanel";
import { StoresPanel } from "./StoresPanel";
import { api, Button, Card, inputClass, Notice, upload, when, type Message } from "./ui";

interface Note {
  level: "error" | "warning" | "info";
  en: string;
  zh: string;
}
interface State {
  publish: { state: "idle" | "running" | "done" | "failed"; step: string; startedAt: string | null; at: string | null; waiting: boolean };
  report: { ok: boolean; finishedAt: string; cars?: number; withOwnPhotos?: number; borrowed?: number; waiting?: number; hidden?: number; stores?: number; notes: Note[] } | null;
  liveSince: string;
  log: string | null;
  newInquiries?: number;
}

const STEPS: Record<string, string> = {
  copy: "准备中 · Preparing",
  install: "安装组件 · Installing",
  import: "处理车辆、内容和照片 · Processing cars, content and photos",
  build: "生成网站 · Building the website",
  switch: "上线 · Going live",
};

const TABS = [
  { key: "cars", zh: "车辆", en: "Cars", icon: Car },
  { key: "stores", zh: "门店", en: "Stores", icon: Store },
  { key: "news", zh: "新闻", en: "News", icon: Newspaper },
  { key: "bids", zh: "竞拍", en: "Bids", icon: Gavel },
  { key: "mall", zh: "商城", en: "Mall", icon: ShoppingBag },
  { key: "inquiries", zh: "询价", en: "Inquiries", icon: Inbox },
  { key: "shipments", zh: "发货", en: "Shipments", icon: Ship },
  { key: "company", zh: "公司信息", en: "Company", icon: Building2 },
  { key: "settings", zh: "设置", en: "Settings", icon: Settings },
] as const;
type Tab = (typeof TABS)[number]["key"];

export function AdminApp() {
  const [state, setState] = useState<State | null>(null);
  const [tab, setTab] = useState<Tab>("cars");

  // The open tab is kept in the address (#stores), so a page refresh stays there.
  useEffect(() => {
    const read = () => {
      const hash = window.location.hash.slice(1);
      if (TABS.some((t) => t.key === hash)) setTab(hash as Tab);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const refresh = useCallback(async () => {
    try {
      setState(await api<State>("/api/admin/state"));
    } catch {
      // Shown again on the next refresh.
    }
  }, []);

  const busy = state?.publish.state === "running" || state?.publish.waiting;
  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const timer = setInterval(refresh, busy ? 3000 : 20000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [refresh, busy]);

  async function signOut() {
    await fetch("/api/admin/login", { method: "DELETE" });
    window.location.reload();
  }

  return (
    <div className="pb-24">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-ink-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <div>
            <p className="font-semibold">GSAUTO 网站管理</p>
            <p className="text-xs text-steel-300">Website admin</p>
          </div>
          <nav className="flex items-center gap-1 text-sm">
            <a href="/zh" target="_blank" rel="noopener" className="flex items-center gap-1.5 rounded-xs px-3 py-2 hover:bg-white/10">
              <ExternalLink aria-hidden="true" className="size-4" /> 打开网站 <span className="text-steel-300 max-sm:hidden">· View site</span>
            </a>
            <button type="button" onClick={signOut} className="flex items-center gap-1.5 rounded-xs px-3 py-2 hover:bg-white/10">
              <LogOut aria-hidden="true" className="size-4" /> 退出 <span className="text-steel-300 max-sm:hidden">· Sign out</span>
            </button>
          </nav>
        </div>
        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-5">
          {TABS.map(({ key, zh, en, icon: Icon }) => (
            <a
              key={key}
              href={`#${key}`}
              onClick={() => setTab(key)}
              aria-current={tab === key ? "page" : undefined}
              title={en}
              className={cn("flex shrink-0 items-center gap-2 whitespace-nowrap rounded-t-xs px-3.5 py-2.5 text-sm", tab === key ? "bg-porcelain-50 font-medium text-ink-900" : "text-steel-300 hover:bg-white/10 hover:text-white")}
            >
              {/* The English name only on the open tab, so all tabs fit on one line. */}
              <Icon aria-hidden="true" className="size-4" /> {zh} <span className={cn("text-steel-500 max-sm:hidden", tab !== key && "sr-only")}>· {en}</span>
              {key === "inquiries" && state?.newInquiries ? <span className="rounded-full bg-signal-600 px-1.5 text-xs font-semibold text-white">{state.newInquiries}</span> : null}
            </a>
          ))}
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-5 pt-6">
        <StatusBar state={state} onRetry={async () => { await api("/api/admin/publish", { method: "POST" }); refresh(); }} />
        {tab === "cars" && <CarsPanel onSaved={refresh} />}
        {tab === "stores" && <StoresPanel onSaved={refresh} />}
        {tab === "news" && <NewsPanel onSaved={refresh} />}
        {tab === "bids" && <LotsPanel onSaved={refresh} />}
        {tab === "mall" && <MallPanel onSaved={refresh} />}
        {tab === "inquiries" && <InquiriesPanel onChanged={refresh} />}
        {tab === "shipments" && <ShipmentsPanel />}
        {tab === "company" && <CompanyPanel onSaved={refresh} />}
        {tab === "settings" && (
          <>
            <ExcelCard onImported={refresh} />
            <PasswordCard />
          </>
        )}
      </main>
    </div>
  );
}

// ---------------------------------------------------------------- status

/** Is the website up to date? Always shown above the tabs' content. */
function StatusBar({ state, onRetry }: { state: State | null; onRetry: () => void }) {
  if (!state) return <div className="h-14 rounded-sm bg-white" />;
  const { publish, report } = state;
  const running = publish.state === "running" || publish.waiting;
  const notes = report?.notes ?? [];
  const errors = notes.filter((n) => n.level === "error");
  const warnings = notes.filter((n) => n.level === "warning");
  const infos = notes.filter((n) => n.level === "info");

  return (
    <section className={cn("rounded-sm border p-4", running ? "border-signal-500/30 bg-signal-100 text-signal-700" : publish.state === "failed" ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800")}>
      {running ? (
        <div className="flex items-start gap-3">
          <Loader2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 animate-spin" />
          <div>
            <p className="font-medium">正在更新网站，约 2–4 分钟 · Updating the website (2–4 minutes)</p>
            <p className="text-sm">
              {publish.waiting ? "即将开始… · Starting…" : STEPS[publish.step] ?? publish.step} · 更新期间网站照常访问，可以继续修改 · The website stays online and you can keep editing.
            </p>
          </div>
        </div>
      ) : publish.state === "failed" ? (
        <div>
          <p className="flex items-center gap-2 font-medium">
            <XCircle aria-hidden="true" className="size-5" /> 更新失败，网站仍显示上一版本 · Update failed: the website still shows the previous version
          </p>
          <p className="mt-1 text-sm">请重试；如仍失败，请联系网站开发人员。· Try again; if it still fails, contact the website developer.</p>
          <Button tone="danger" onClick={onRetry} className="mt-3 bg-white">
            <RefreshCw aria-hidden="true" className="size-4" /> 重试 · Try again
          </Button>
          {state.log && (
            <details className="mt-3 text-xs">
              <summary className="cursor-pointer">技术详情 · Technical details</summary>
              <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded-xs bg-white p-3 text-ink-900">{state.log}</pre>
            </details>
          )}
        </div>
      ) : (
        <p className="flex flex-wrap items-center gap-x-2 font-medium">
          <CheckCircle2 aria-hidden="true" className="size-5" /> 网站已是最新 · The website is up to date
          <span className="text-sm font-normal">({when(publish.at)})</span>
        </p>
      )}

      {report?.ok && (
        <details className="mt-3 text-ink-900">
          <summary className="flex cursor-pointer items-center gap-1 text-sm text-ink-700">
            <ChevronDown aria-hidden="true" className="size-4" /> 网站上：{report.cars} 辆车{report.waiting ? `（${report.waiting} 辆没有照片）` : ""}
            {notes.length ? ` · ${errors.length + warnings.length} 个提示` : ""} · Details
          </summary>
          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Stat label="网站上的车辆 · Cars on the site" value={report.cars} />
            <Stat label="有照片 · With photos" value={report.withOwnPhotos} />
            <Stat label="用同款照片 · Same-model photos" value={report.borrowed} />
            <Stat label="没有照片 · No photos" value={report.waiting} />
            <Stat label="已售（不显示）· Sold (hidden)" value={report.hidden} />
          </dl>
          {notes.length > 0 && (
            <div className="mt-3 space-y-3">
              <NoteList notes={errors} tone="error" title={`未上线 (${errors.length}) · Not on the website`} />
              <NoteList notes={warnings} tone="warning" title={`需要处理 (${warnings.length}) · To fix`} />
              <NoteList notes={infos} tone="info" title={`仅供参考 (${infos.length}) · For information`} collapsed />
            </div>
          )}
        </details>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number | undefined }) {
  return (
    <div className="rounded-xs bg-white p-3">
      <dt className="text-xs text-steel-500">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold">{value ?? "—"}</dd>
    </div>
  );
}

function NoteList({ notes, tone, title, collapsed }: { notes: Note[]; tone: Note["level"]; title: string; collapsed?: boolean }) {
  if (!notes.length) return null;
  const Icon = tone === "error" ? XCircle : tone === "warning" ? AlertTriangle : Info;
  const color = tone === "error" ? "border-red-200 bg-red-50 text-red-800" : tone === "warning" ? "border-amber-200 bg-amber-50 text-amber-900" : "border-porcelain-300 bg-white text-ink-700";
  return (
    <details open={!collapsed} className={cn("rounded-xs border p-4", color)}>
      <summary className="flex cursor-pointer items-center gap-2 font-medium">
        <Icon aria-hidden="true" className="size-4" /> {title}
      </summary>
      <ul className="mt-3 space-y-2 text-sm">
        {notes.map((n, i) => (
          <li key={i}>
            {n.zh}
            <span className="block text-xs opacity-70">{n.en}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

// ---------------------------------------------------------------- Excel

function ExcelCard({ onImported }: { onImported: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState<Message>(null);
  const [notes, setNotes] = useState<Note[]>([]);

  async function send(file: File) {
    setMessage(null);
    setNotes([]);
    setProgress(0);
    const form = new FormData();
    form.append("file", file);
    try {
      const result = await upload<{ added: number; updated: number; unchanged: number; notes: Note[] }>("/api/admin/stock", form, setProgress);
      setMessage({ ok: true, text: `新增 ${result.added} 辆，更新 ${result.updated} 辆，未变 ${result.unchanged} 辆${result.added || result.updated ? "，网站正在更新" : ""}。· Added ${result.added}, updated ${result.updated}, unchanged ${result.unchanged}.` });
      setNotes(result.notes);
      onImported();
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setProgress(null);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <Card title="Excel 表格" en="Excel">
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="font-semibold">导出车辆表 <span className="font-normal text-steel-500">· Download all cars</span></h3>
          <p className="mt-1 text-sm text-ink-700">所有车辆（包括已售）的表格，可用 Excel 打开，用于查看或备份。· A spreadsheet of every car (sold ones too), opens in Excel.</p>
          {/* A file download (not a page), so a plain link. */}
          <a href="/api/admin/stock" download className="mt-3 inline-flex h-11 items-center gap-2 rounded-xs border border-ink-900 px-4 text-sm font-medium hover:bg-ink-900 hover:text-white">
            <Download aria-hidden="true" className="size-4" /> 下载表格 · Download
          </a>
        </div>
        <div>
          <h3 className="font-semibold">从库存表导入 <span className="font-normal text-steel-500">· Import a stock list</span></h3>
          <p className="mt-1 text-sm text-ink-700">
            一次添加或更新很多辆车：上传从库存系统导出的 Excel 表（.xlsx）。编号相同的车辆会被更新，新编号会被添加；表中没有的车辆不变。
            <br />
            <span className="text-steel-500">To add or update many cars at once: upload the stock list exported from the stock system. Same stock ID = updated, new ID = added, cars not in the file stay as they are.</span>
          </p>
          <Button tone="primary" onClick={() => input.current?.click()} disabled={progress !== null} className="mt-3">
            {progress !== null ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <Upload aria-hidden="true" className="size-4" />}
            {progress !== null ? `上传中 ${progress}% · Uploading` : "上传 Excel 表格 · Upload"}
          </Button>
          <input ref={input} type="file" accept=".xlsx" className="hidden" onChange={(e) => e.target.files?.[0] && send(e.target.files[0])} />
        </div>
      </div>
      <div className="mt-4 space-y-3">
        <Notice message={message} />
        {notes.length > 0 && (
          <NoteList notes={notes} tone="warning" title={`表格中的问题 (${notes.length}) · Problems in the file`} />
        )}
      </div>
      <p className="mt-4 flex items-start gap-2 text-xs text-steel-500">
        <FileSpreadsheet aria-hidden="true" className="mt-0.5 size-4 shrink-0" /> 表格中的底价、车牌、车架号等内部信息不会被读取或公开。· Floor prices, plates, VINs and other internal columns are never read or published.
      </p>
    </Card>
  );
}

// ---------------------------------------------------------------- password

function PasswordCard() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [message, setMessage] = useState<Message>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (next !== again) return setMessage({ ok: false, text: "两次输入的新密码不一致 · The new passwords do not match" });
    try {
      await api("/api/admin/password", { method: "POST", json: { current, next } });
      setMessage({ ok: true, text: "密码已修改 · Password changed" });
      setCurrent("");
      setNext("");
      setAgain("");
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    }
  }

  return (
    <Card title="修改密码" en="Change password">
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-4 sm:items-end">
        <label className="text-sm">
          当前密码 · Current
          <input type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} className={cn(inputClass, "mt-1")} />
        </label>
        <label className="text-sm">
          新密码 · New (8+)
          <input type="password" autoComplete="new-password" required minLength={8} value={next} onChange={(e) => setNext(e.target.value)} className={cn(inputClass, "mt-1")} />
        </label>
        <label className="text-sm">
          再次输入 · Again
          <input type="password" autoComplete="new-password" required minLength={8} value={again} onChange={(e) => setAgain(e.target.value)} className={cn(inputClass, "mt-1")} />
        </label>
        <Button type="submit">
          <KeyRound aria-hidden="true" className="size-4" /> 修改 · Change
        </Button>
      </form>
      <div className="mt-3">
        <Notice message={message} />
      </div>
    </Card>
  );
}
