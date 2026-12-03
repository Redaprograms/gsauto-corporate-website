import { NextResponse, type NextRequest } from "next/server";
import { authorized } from "@/lib/admin/auth";
import { deleteItem, ownerOf, readItems, saveItem } from "@/lib/admin/content";
import { listPhotos, requestPublish } from "@/lib/admin/data";
import { body, denied, failure } from "@/lib/admin/http";
import { chineseName } from "@/lib/stock/records";
import { readCars } from "@/lib/admin/records";
import { CONTENT_KINDS, type ContentKind } from "@/lib/content/records";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ kind: string }> };

/** /api/admin/content/news, …/lots or …/products */
async function kindOf(context: Context): Promise<ContentKind | null> {
  const { kind } = await context.params;
  return (CONTENT_KINDS as readonly string[]).includes(kind) ? (kind as ContentKind) : null;
}

/** All items with their photos; for lots, also the stock cars to choose from. */
export async function GET(request: NextRequest, context: Context) {
  if (!(await authorized(request))) return denied();
  const kind = await kindOf(context);
  if (!kind) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const items = await readItems(kind);
  // News in website order: newest date first.
  if (kind === "news") items.sort((a, b) => String((b as { date: string }).date).localeCompare(String((a as { date: string }).date)));
  return NextResponse.json({
    items: await Promise.all(items.map(async (item) => ({ ...item, photos: (await listPhotos(ownerOf(kind, item.id))).map(({ name, v }) => ({ name, v })) }))),
    ...(kind === "lots" ? { cars: (await readCars()).filter((c) => c.status !== "sold").map((c) => ({ id: c.id, name: chineseName(c) })) } : {}),
  });
}

/** Add an item. */
export async function POST(request: NextRequest, context: Context) {
  if (!(await authorized(request))) return denied();
  const kind = await kindOf(context);
  if (!kind) return NextResponse.json({ error: "Not found" }, { status: 404 });
  try {
    const item = await saveItem(kind, await body(request), null);
    await requestPublish();
    return NextResponse.json({ ok: true, item });
  } catch (error) {
    return failure(error);
  }
}

/** Save changes to an item (?id=…). */
export async function PUT(request: NextRequest, context: Context) {
  if (!(await authorized(request))) return denied();
  const kind = await kindOf(context);
  if (!kind) return NextResponse.json({ error: "Not found" }, { status: 404 });
  try {
    const item = await saveItem(kind, await body(request), request.nextUrl.searchParams.get("id") ?? "");
    await requestPublish();
    return NextResponse.json({ ok: true, item });
  } catch (error) {
    return failure(error);
  }
}

/** Delete an item (?id=…); its photos go to the trash. */
export async function DELETE(request: NextRequest, context: Context) {
  if (!(await authorized(request))) return denied();
  const kind = await kindOf(context);
  if (!kind) return NextResponse.json({ error: "Not found" }, { status: 404 });
  try {
    await deleteItem(kind, request.nextUrl.searchParams.get("id") ?? "");
    await requestPublish();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
