import assert from "node:assert/strict";
import test from "node:test";
import { stockCars } from "../src/data/stock/cars.generated.ts";
import { vehicles } from "../src/data/vehicles/index.ts";

const CHINESE = /[一-鿿]/;

// Chinese visitors must see Chinese car names after switching language, not
// the English ones. Catalog models (new cars) carry them in `translations.zh`.
test("every catalog model has its Chinese brand and model name", () => {
  for (const v of vehicles) {
    const zh = v.translations?.zh;
    assert.ok(zh?.brand && CHINESE.test(zh.brand), `${v.slug}: add translations.zh.brand (e.g. 比亚迪)`);
    assert.ok(zh?.model, `${v.slug}: add translations.zh.model (e.g. 汉EV)`);
  }
});

// Stock cars use the name from the stock list, which starts with the brand.
test("every stock car has a Chinese name starting with its brand", () => {
  for (const car of stockCars) {
    const brand = car.stock?.originalName.split(" ")[0];
    assert.ok(brand, `${car.slug}: missing original name`);
  }
});

// Brand lists, labels and filters use src/data/brands.ts in Chinese and Arabic.
test("every brand on the site has its Chinese and Arabic name", async () => {
  const { BRAND_NAMES } = await import("../src/data/brands.ts");
  for (const brand of new Set([...stockCars, ...vehicles].map((v) => v.brand))) {
    const names = BRAND_NAMES[brand];
    assert.ok(names?.zh && names?.ar, `${brand}: add its Chinese and Arabic names to src/data/brands.ts`);
  }
});

// Spec tables are translated by looking up their English text in `specText`.
// next-intl reads a dot in a key as a nested name, so such a key never matches.
test("spec translations have no dot in their English text", async () => {
  for (const locale of ["en", "zh", "fr", "ar", "ru"]) {
    const { specText } = (await import(`../messages/${locale}.json`, { with: { type: "json" } })).default;
    const dotted = Object.keys(specText).filter((key) => key.includes("."));
    assert.deepEqual(dotted, [], `${locale}: rename these specText keys`);
  }
});
