"use client";

import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Calls an admin API; throws the server's (bilingual) message on failure. */
export async function api<T = unknown>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  const response = await fetch(url, {
    ...rest,
    cache: "no-store",
    ...(json !== undefined ? { body: JSON.stringify(json), headers: { "Content-Type": "application/json" } } : {}),
  }).catch(() => null);
  if (!response) throw new Error("网络错误，请检查网络后重试 · Network error, check the connection and try again");
  const body = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (response.status === 401) window.location.reload();
  if (!response.ok) throw new Error(body.error ?? "操作失败 · Something went wrong");
  return body;
}

/** POST files with an upload progress callback (fetch has none). */
export function upload<T = unknown>(url: string, form: FormData, onProgress: (percent: number) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      if (xhr.status === 401) window.location.reload();
      let body: (T & { error?: string }) | null = null;
      try {
        body = JSON.parse(xhr.responseText) as T & { error?: string };
      } catch {
        // not JSON
      }
      if (xhr.status >= 200 && xhr.status < 300) return resolve(body as T);
      reject(new Error(body?.error ?? "上传失败 · Upload failed"));
    };
    xhr.onerror = () => reject(new Error("网络错误 · Network error"));
    xhr.send(form);
  });
}

/** Loads an API once (and again on reload()). */
export function useApi<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    try {
      setData(await api<T>(url));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [url]);
  useEffect(() => {
    const first = setTimeout(reload, 0);
    return () => clearTimeout(first);
  }, [reload]);
  return { data, error, reload };
}

export const when = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString("zh-CN", { hour12: false }) : "—");

export function Card({ title, en, actions, children, className }: { title: string; en: string; actions?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-sm border border-porcelain-300 bg-white p-5 sm:p-7", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">
          {title} <span className="text-base font-normal text-steel-500">· {en}</span>
        </h2>
        {actions}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function Loading() {
  return (
    <p className="flex items-center gap-2 py-10 text-steel-500">
      <Loader2 aria-hidden="true" className="size-4 animate-spin" /> 加载中… · Loading…
    </p>
  );
}

export type Message = { ok: boolean; text: string } | null;

export function Notice({ message }: { message: Message }) {
  if (!message) return null;
  return (
    <p role="status" className={cn("rounded-xs p-3 text-sm", message.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800")}>
      {message.text}
    </p>
  );
}

export const inputClass = "h-11 w-full rounded-xs border border-porcelain-300 bg-white px-3 outline-none focus:border-signal-600 disabled:bg-porcelain-100";

const buttonStyles = {
  primary: "bg-signal-600 text-white hover:bg-signal-700",
  outline: "border border-ink-900 hover:bg-ink-900 hover:text-white",
  quiet: "border border-porcelain-300 hover:border-ink-900",
  danger: "border border-red-300 text-red-700 hover:bg-red-700 hover:text-white",
};

export function Button({ tone = "outline", className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: keyof typeof buttonStyles }) {
  return <button type="button" {...props} className={cn("flex h-11 items-center justify-center gap-2 rounded-xs px-4 text-sm font-medium transition disabled:opacity-60", buttonStyles[tone], className)} />;
}

/** A labelled form field: Chinese label, English label, optional hint below. */
export function Field({ label, en, hint, required, children, className }: { label: string; en: string; hint?: React.ReactNode; required?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block text-sm", className)}>
      <span className="font-medium">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </span>{" "}
      <span className="text-steel-500">· {en}</span>
      <span className="mt-1 block">{children}</span>
      {hint && <span className="mt-1 block text-xs text-steel-500">{hint}</span>}
    </label>
  );
}

/** A section of a form, with a heading. */
export function Section({ title, en, children }: { title: string; en: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-t border-porcelain-300 pt-5">
      <legend className="pe-3 text-base font-semibold">
        {title} <span className="font-normal text-steel-500">· {en}</span>
      </legend>
      <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </fieldset>
  );
}
