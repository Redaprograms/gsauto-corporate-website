import { NextResponse, type NextRequest } from "next/server";
import { stockUpdatedAt } from "@/data/stock/cars.generated";
import { authorized } from "@/lib/admin/auth";
import { importReport, logTail, publishState } from "@/lib/admin/data";
import { denied } from "@/lib/admin/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Publish status and the last import's report. */
export async function GET(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  const [publish, report] = await Promise.all([publishState(), importReport()]);
  return NextResponse.json({ publish, report, liveSince: stockUpdatedAt, log: publish.state === "failed" ? await logTail() : null });
}
