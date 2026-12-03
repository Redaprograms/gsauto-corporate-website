import { NextResponse, type NextRequest } from "next/server";
import { authorized } from "@/lib/admin/auth";
import { AdminError, addPhotos, deletePhoto, listPhotos, requestPublish, setCover, setStoreImage, thumbnail, type Owner } from "@/lib/admin/data";
import { denied, failure } from "@/lib/admin/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Whose photos: ?car=<stock ID> or ?store=<slug>. */
function owner(request: NextRequest): Owner {
  const { searchParams } = request.nextUrl;
  const car = searchParams.get("car");
  if (car) return { car };
  const store = searchParams.get("store");
  if (store) return { store };
  throw new AdminError("Missing car or store");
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

/** Add photos (form field "files"); for a store, &kind=logo or &kind=cover sets that photo. Then publish. */
export async function POST(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  try {
    const who = owner(request);
    const form = await request.formData();
    const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
    if (!files.length) throw new AdminError("请选择照片 · Choose photos");
    const kind = request.nextUrl.searchParams.get("kind");
    if ("store" in who && (kind === "logo" || kind === "cover")) await setStoreImage(who.store, kind, files[0]!);
    else await addPhotos(who, files);
    await requestPublish();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}

/** Make a car photo the cover (?car=…&name=…), then publish. */
export async function PATCH(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  const { searchParams } = request.nextUrl;
  try {
    await setCover(searchParams.get("car") ?? "", searchParams.get("name") ?? "");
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
