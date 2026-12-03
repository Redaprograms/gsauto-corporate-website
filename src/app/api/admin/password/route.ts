import { NextResponse, type NextRequest } from "next/server";
import { authorized, checkPassword, COOKIE, createSession, passwordProblem, secureCookie, setPassword } from "@/lib/admin/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Change the admin password (signs out every other session). */
export async function POST(request: NextRequest) {
  if (!(await authorized(request))) return NextResponse.json({ error: "请重新登录 · Please sign in again" }, { status: 401 });
  const body = (await request.json().catch(() => ({}))) as { current?: unknown; next?: unknown };
  const current = typeof body.current === "string" ? body.current : "";
  const next = typeof body.next === "string" ? body.next : "";
  if (!(await checkPassword(current))) return NextResponse.json({ error: "当前密码错误 · Current password is wrong" }, { status: 400 });
  const problem = passwordProblem(next);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  await setPassword(next);
  // The old cookie is no longer valid: give this browser a new one.
  const session = await createSession();
  const response = NextResponse.json({ ok: true });
  if (session) response.cookies.set(COOKIE, session.value, { httpOnly: true, sameSite: "strict", secure: secureCookie(request), path: "/", maxAge: session.maxAge });
  return response;
}
