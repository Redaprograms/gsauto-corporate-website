import { NextResponse, type NextRequest } from "next/server";
import { stockUpdatedAt } from "@/data/stock/cars.generated";
import { authorized } from "@/lib/admin/auth";
import { importReport, logTail, publishState } from "@/lib/admin/data";
import { denied } from "@/lib/admin/http";
import { listInquiries } from "@/lib/inquiry/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Publish status, the last import's report and how many inquiries wait for an answer. */
export async function GET(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  const [publish, report, inquiries] = await Promise.all([publishState(), importReport(), listInquiries()]);
  return NextResponse.json({ publish, report, liveSince: stockUpdatedAt, log: publish.state === "failed" ? await logTail() : null, newInquiries: inquiries.filter((i) => !i.handled).length });
}
