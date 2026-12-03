import { NextResponse, type NextRequest } from "next/server";
import { authorized } from "@/lib/admin/auth";
import { AdminError, requestPublish } from "@/lib/admin/data";
import { denied, failure } from "@/lib/admin/http";
import { carsCsv, importSheet } from "@/lib/admin/records";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** All cars as a spreadsheet (CSV: opens in Excel). */
export async function GET(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  const name = `GSAUTO_车辆_${new Date().toISOString().slice(0, 10)}.csv`;
  return new NextResponse(await carsCsv(), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}`, "Cache-Control": "no-store" },
  });
}

/** Import a stock list from Excel (adds new cars, updates listed ones), then publish. */
export async function POST(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new AdminError("请选择文件 · Choose a file");
    if (!/\.xlsx$/i.test(file.name)) throw new AdminError("请上传 .xlsx 文件 · Upload an .xlsx file");
    const result = await importSheet(Buffer.from(await file.arrayBuffer()), file.name);
    if (result.added || result.updated) await requestPublish();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return failure(error);
  }
}
