import { NextResponse } from "next/server";
import { AdminError } from "@/lib/admin/data";

export const denied = () => NextResponse.json({ error: "请重新登录 · Please sign in again" }, { status: 401 });

export function failure(error: unknown) {
  if (!(error instanceof AdminError)) console.error(error);
  return NextResponse.json({ error: error instanceof AdminError ? error.message : "操作失败 · Something went wrong" }, { status: 400 });
}

/** Reads a JSON request body (an empty object when there is none). */
export async function body(request: Request): Promise<unknown> {
  return request.json().catch(() => ({}));
}
