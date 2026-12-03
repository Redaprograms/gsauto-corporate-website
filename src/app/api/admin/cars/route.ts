import { NextResponse, type NextRequest } from "next/server";
import { stockCars } from "@/data/stock/cars.generated";
import { authorized } from "@/lib/admin/auth";
import { photoCounts, requestPublish } from "@/lib/admin/data";
import { body, denied, failure } from "@/lib/admin/http";
import { deleteCar, nextStockId, readCars, readStores, saveCar } from "@/lib/admin/records";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** All cars (sold ones too), with what the live website shows for each. */
export async function GET(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  const [cars, stores, counts] = await Promise.all([readCars(), readStores(), photoCounts()]);
  const live = new Map(stockCars.map((v) => [v.stock!.id, v]));
  return NextResponse.json({
    cars: cars.map((car) => {
      const v = live.get(car.id);
      return { ...car, photos: counts[car.id] ?? 0, live: v ? { slug: v.slug, image: v.images[0]?.src ?? null, sameModel: v.images[0]?.kind === "representative" } : null };
    }),
    stores: stores.map((s) => ({ slug: s.slug, name: s.name, hidden: Boolean(s.hidden) })),
    nextId: nextStockId(cars),
  });
}

/** Add a car. */
export async function POST(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  try {
    const car = await saveCar(await body(request), null);
    await requestPublish();
    return NextResponse.json({ ok: true, car });
  } catch (error) {
    return failure(error);
  }
}

/** Save changes to a car (?id=<stock ID before the change>). */
export async function PUT(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  try {
    const car = await saveCar(await body(request), request.nextUrl.searchParams.get("id") ?? "");
    await requestPublish();
    return NextResponse.json({ ok: true, car });
  } catch (error) {
    return failure(error);
  }
}

/** Delete a car (?id=…). */
export async function DELETE(request: NextRequest) {
  if (!(await authorized(request))) return denied();
  try {
    await deleteCar(request.nextUrl.searchParams.get("id") ?? "");
    await requestPublish();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
