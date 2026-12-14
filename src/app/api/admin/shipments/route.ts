import { NextResponse, type NextRequest } from "next/server";
import { authorized } from "@/lib/admin/auth";
import { body, denied, failure } from "@/lib/admin/http";
import { deleteShipment, listShipments, saveShipment } from "@/lib/shipment/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** All shipments, newest first. */
export async function GET(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  return NextResponse.json({ shipments: await listShipments() });
}

/** Add a shipment: a tracking number is made for it. */
export async function POST(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  try {
    return NextResponse.json({ shipment: await saveShipment(await body(request), null) });
  } catch (error) {
    return failure(error);
  }
}

/** Save changes to a shipment (?code=GS-XXXX-XXXX). Shown on the tracking page at once. */
export async function PUT(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  try {
    return NextResponse.json({ shipment: await saveShipment(await body(request), request.nextUrl.searchParams.get("code") ?? "") });
  } catch (error) {
    return failure(error);
  }
}

/** Remove a shipment (?code=…). */
export async function DELETE(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  try {
    await deleteShipment(request.nextUrl.searchParams.get("code") ?? "");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
