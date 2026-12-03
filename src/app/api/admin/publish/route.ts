import { NextResponse, type NextRequest } from "next/server";
import { authorized } from "@/lib/admin/auth";
import { requestPublish } from "@/lib/admin/data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Publish again (e.g. after a failed attempt). */
export async function POST(request: NextRequest) {
  if (!(await authorized(request))) return NextResponse.json({ error: "请重新登录 · Please sign in again" }, { status: 401 });
  await requestPublish();
  return NextResponse.json({ ok: true });
}
