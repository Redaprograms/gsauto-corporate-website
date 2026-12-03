"use client";

import { LockKeyhole } from "lucide-react";
import { useState } from "react";

/** Admin sign-in: one password. */
export function AdminLogin() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) }).catch(() => null);
    if (response?.ok) {
      window.location.reload();
      return;
    }
    const body = (await response?.json().catch(() => null)) as { error?: string } | null;
    setError(body?.error ?? "网络错误 · Network error");
    setBusy(false);
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-6">
      <form onSubmit={submit} className="w-full max-w-sm rounded-sm border border-porcelain-300 bg-white p-8 shadow-lift">
        <span className="flex size-12 items-center justify-center rounded-full bg-signal-600 text-white">
          <LockKeyhole aria-hidden="true" className="size-5" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold">网站管理</h1>
        <p className="text-steel-500">GSAUTO website admin</p>
        <label htmlFor="password" className="mt-8 block text-sm font-medium">
          密码 <span className="text-steel-500">· Password</span>
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-2 h-12 w-full rounded-xs border border-porcelain-300 px-3 outline-none focus:border-signal-600"
        />
        {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={busy} className="mt-6 h-12 w-full rounded-xs bg-signal-600 font-medium text-white transition hover:bg-signal-700 disabled:opacity-60">
          {busy ? "登录中… · Signing in…" : "登录 · Sign in"}
        </button>
      </form>
    </main>
  );
}
