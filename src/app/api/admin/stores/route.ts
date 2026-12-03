import { NextResponse, type NextRequest } from "next/server";
import { authorized } from "@/lib/admin/auth";
import { listPhotos, requestPublish } from "@/lib/admin/data";
import { body, denied, failure } from "@/lib/admin/http";
import { deleteStore, moveStore, readCars, readStores, saveStore } from "@/lib/admin/records";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** All stores, with their photos and how many cars each sells. */
export async function GET(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  const [stores, cars] = await Promise.all([readStores(), readCars()]);
  return NextResponse.json({
    stores: await Promise.all(
      stores.map(async (store) => ({
        ...store,
        photos: (await listPhotos({ store: store.slug })).map(({ name, v }) => ({ name, v })),
        cars: cars.filter((c) => c.store === store.slug && c.status !== "sold").length,
      })),
    ),
  });
}

/** Add a store. */
export async function POST(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  try {
    const store = await saveStore(await body(request), null);
    await requestPublish();
    return NextResponse.json({ ok: true, store });
  } catch (error) {
    return failure(error);
  }
}

/** Save changes to a store (?slug=…). */
export async function PUT(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  try {
    const store = await saveStore(await body(request), request.nextUrl.searchParams.get("slug") ?? "");
    await requestPublish();
    return NextResponse.json({ ok: true, store });
  } catch (error) {
    return failure(error);
  }
}

/** Move a store up or down in the list (?slug=…&move=up|down). */
export async function PATCH(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  const { searchParams } = request.nextUrl;
  try {
    await moveStore(searchParams.get("slug") ?? "", searchParams.get("move") === "up" ? -1 : 1);
    await requestPublish();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}

/** Delete a store (?slug=…). Its cars stay on the website, without a store. */
export async function DELETE(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  try {
    const freed = await deleteStore(request.nextUrl.searchParams.get("slug") ?? "");
    await requestPublish();
    return NextResponse.json({ ok: true, freed });
  } catch (error) {
    return failure(error);
  }
}
