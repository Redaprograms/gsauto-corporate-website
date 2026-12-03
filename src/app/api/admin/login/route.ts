import { NextResponse, type NextRequest } from "next/server";
import { checkPassword, COOKIE, createSession, sameSite, secureCookie } from "@/lib/admin/auth";
import { adminAvailable } from "@/lib/admin/paths";
import { rateLimit } from "@/lib/inquiry/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Sign in with the admin password (5 tries per 10 minutes per address). */
export async function POST(request: NextRequest) {
  if (!adminAvailable || !sameSite(request)) return NextResponse.json({ error: "Not available" }, { status: 403 });
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const limit = rateLimit(`admin-login:${ip}`);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `尝试次数过多，请 ${Math.ceil(limit.retryAfterSeconds / 60)} 分钟后再试 · Too many attempts, try again in ${Math.ceil(limit.retryAfterSeconds / 60)} min` },
      { status: 429 },
    );
  }
  const body = (await request.json().catch(() => ({}))) as { password?: unknown };
  const password = typeof body.password === "string" ? body.password : "";
  if (!(await checkPassword(password))) return NextResponse.json({ error: "密码错误 · Wrong password" }, { status: 401 });
  const session = await createSession();
  if (!session) return NextResponse.json({ error: "Not configured" }, { status: 500 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE, session.value, { httpOnly: true, sameSite: "strict", secure: secureCookie(request), path: "/", maxAge: session.maxAge });
  return response;
}

/** Sign out. */
export async function DELETE(request: NextRequest) {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE, "", { httpOnly: true, sameSite: "strict", secure: secureCookie(request), path: "/", maxAge: 0 });
  return response;
}
