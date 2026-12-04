import { NextResponse, type NextRequest } from "next/server";
import { authorized } from "@/lib/admin/auth";
import { body, denied, failure } from "@/lib/admin/http";
import { deleteInquiry, listInquiries, setHandled } from "@/lib/inquiry/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The inquiries and bids sent from the website, newest first. */
export async function GET(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  return NextResponse.json({ inquiries: await listInquiries() });
}

/** Mark an inquiry handled or not (?ref=…, body { handled }). */
export async function PATCH(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  try {
    const { handled } = (await body(request)) as { handled?: unknown };
    await setHandled(request.nextUrl.searchParams.get("ref") ?? "", handled === true);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}

/** Delete an inquiry (?ref=…): it goes to the trash for 90 days. */
export async function DELETE(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  try {
    await deleteInquiry(request.nextUrl.searchParams.get("ref") ?? "");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
