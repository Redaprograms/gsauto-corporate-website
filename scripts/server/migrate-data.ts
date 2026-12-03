/**
 * One-time move from the Excel stock list to the admin page's own data:
 *
 *   node --experimental-strip-types scripts/server/migrate-data.ts <data folder>
 *
 * Writes <data>/cars.json from <data>/stock/current.xlsx (plus the
 * "same-as.txt" photo notes), and <data>/stores.json with the stores now on
 * the website (their pictures copied to <data>/store-photos/<slug>/).
 * Existing files are never overwritten.
 */
import fs from "node:fs";
import path from "node:path";
import { readSheet } from "read-excel-file/node";
import { generatedStores } from "../../src/data/stores.generated.ts";
import { recordsFromSheet, type StoreRecord } from "../../src/lib/stock/records.ts";

const data = path.resolve(process.argv[2] ?? "");
if (!process.argv[2] || !fs.existsSync(data)) {
  console.error("Usage: migrate-data.ts <data folder>");
  process.exit(1);
}
const now = new Date().toISOString();

// Stores: the ones on the website now, with their pictures.
const storesFile = path.join(data, "stores.json");
const stores: StoreRecord[] = generatedStores.map((s) => ({ slug: s.slug, name: s.name, description: s.description, city: s.city ?? null, since: s.since ?? null, verified: Boolean(s.verified), hidden: false }));
if (fs.existsSync(storesFile)) {
  console.log("stores.json exists, kept.");
} else {
  for (const store of generatedStores) {
    const dir = path.join(data, "store-photos", store.slug);
    fs.mkdirSync(dir, { recursive: true });
    const copy = (src: string | undefined, name: string) => {
      if (!src) return;
      const file = path.join(process.cwd(), "public", src);
      if (fs.existsSync(file)) fs.copyFileSync(file, path.join(dir, `${name}${path.extname(file).toLowerCase()}`));
    };
    copy(store.logo, "logo");
    copy(store.cover, "cover");
    store.photos?.forEach((photo, i) => copy(photo, `photo-${i + 1}`));
  }
  fs.writeFileSync(storesFile, `${JSON.stringify({ stores }, null, 1)}\n`);
  console.log(`stores.json: ${stores.length} store(s).`);
}

// Cars: from the stock list.
const carsFile = path.join(data, "cars.json");
if (fs.existsSync(carsFile)) {
  console.log("cars.json exists, kept.");
} else {
  const sheet = recordsFromSheet((await readSheet(path.join(data, "stock", "current.xlsx"), 1)) as Parameters<typeof recordsFromSheet>[0], stores);
  for (const note of sheet.notes) console.log(`  - ${note.en}`);
  if (!sheet.ok) process.exit(1);
  for (const car of sheet.cars) {
    const sameAs = path.join(data, "photos", car.id, "same-as.txt");
    if (fs.existsSync(sameAs)) car.photosFrom = fs.readFileSync(sameAs, "utf8").trim().split(/\s+/)[0] || null;
    for (const key of Object.keys(car) as (keyof typeof car)[]) if (car[key] === undefined) delete car[key];
    car.addedAt = now;
    car.updatedAt = now;
  }
  fs.writeFileSync(carsFile, `${JSON.stringify({ cars: sheet.cars }, null, 1)}\n`);
  console.log(`cars.json: ${sheet.cars.length} car(s).`);
}
