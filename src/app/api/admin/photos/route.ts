import { NextResponse, type NextRequest } from "next/server";
import { authorized } from "@/lib/admin/auth";
import { AdminError, addPhotos, deletePhoto, listPhotos, OWNER_KEYS, requestPublish, setCover, setSingleImage, STORE_IMAGE_KINDS, thumbnail, type Owner, type StoreImageKind } from "@/lib/admin/data";
import { denied, failure } from "@/lib/admin/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Whose photos: ?car=<stock ID>, ?store=<slug>, ?news=, ?lot= or ?product=<id>. */
function owner(request: NextRequest): Owner {
  const { searchParams } = request.nextUrl;
  for (const key of OWNER_KEYS) {
    const value = searchParams.get(key);
    if (value) return { [key]: value } as Owner;
  }
  throw new AdminError("Missing car, store or item");
}

/** The photos (?car=… or ?store=…), or one photo's preview (&thumb=name.jpg). */
export async function GET(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  const thumb = request.nextUrl.searchParams.get("thumb");
  try {
    if (thumb) {
      return new NextResponse(new Uint8Array(await thumbnail(owner(request), thumb)), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=300" } });
    }
    return NextResponse.json({ photos: await listPhotos(owner(request)) });
  } catch (error) {
    return failure(error);
  }
}

/** Add photos (form field "files"); for a store, &kind=logo, cover or wechat sets that picture. Then publish. */
export async function POST(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  try {
    const who = owner(request);
    const form = await request.formData();
    const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
    if (!files.length) throw new AdminError("请选择照片 · Choose photos");
    const kind = request.nextUrl.searchParams.get("kind");
    if (("store" in who || "company" in who) && STORE_IMAGE_KINDS.includes(kind as StoreImageKind)) await setSingleImage(who, kind as StoreImageKind, files[0]!);
    else if ("company" in who) throw new AdminError("Unknown");
    else await addPhotos(who, files);
    await requestPublish();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}

/** Make a photo the cover (?car=…, ?news=…, ?lot=… or ?product=…, &name=…), then publish. */
export async function PATCH(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  try {
    await setCover(owner(request), request.nextUrl.searchParams.get("name") ?? "");
    await requestPublish();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}

/** Delete a photo (?car=… or ?store=…, &name=…), then publish. */
export async function DELETE(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  try {
    await deletePhoto(owner(request), request.nextUrl.searchParams.get("name") ?? "");
    await requestPublish();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
