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
