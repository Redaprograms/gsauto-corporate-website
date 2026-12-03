import assert from "node:assert/strict";
import test from "node:test";
import { chineseName, dictionaryWith, internationalPhone, recordsFromSheet, resolve, slugify, type CarRecord, type StoreRecord } from "../src/lib/stock/records.ts";

const car = (over: Partial<CarRecord> = {}): CarRecord => ({ id: "A1", status: "available", brand: "比亚迪", series: "元UP", year: 2024, trim: "401KM 活力版", ...over });
const stores: StoreRecord[] = [{ slug: "gs-city", name: { zh: "广盛二手车城", en: "GS City" }, description: {} }];

test("the Chinese name joins brand, series, year and trim", () => {
  assert.equal(chineseName(car()), "比亚迪 元UP 2024款 401KM 活力版");
  assert.equal(chineseName(car({ trim: "" })), "比亚迪 元UP 2024款");
});

test("empty English fields come from the dictionary", () => {
  const r = resolve(car(), dictionaryWith([]));
  assert.equal(r.brand, "BYD");
  assert.equal(r.model, "Yuan UP");
  assert.equal(r.powertrain, "bev");
  assert.equal(r.transmission, "single-speed");
  assert.deepEqual(r.known, { brand: true, model: true, trim: true, place: true });
});

test("an English name typed once is used for the other cars of that model", () => {
  const cars = [car({ id: "A1", brand: "新品牌", series: "新车", brandEn: "Newbrand", modelEn: "Newcar", bodyType: "mpv" }), car({ id: "A2", brand: "新品牌", series: "新车" })];
  const r = resolve(cars[1]!, dictionaryWith(cars));
  assert.equal(r.brand, "Newbrand");
  assert.equal(r.model, "Newcar");
  assert.equal(r.bodyType, "mpv");
});

test("unknown names are shown as written and reported", () => {
  const r = resolve(car({ brand: "未知", series: "某车" }), dictionaryWith([]));
  assert.equal(r.brand, "未知");
  assert.equal(r.known.brand, false);
  assert.equal(r.known.model, false);
});

test("choices on the admin page win over the automatic ones", () => {
  const r = resolve(car({ powertrain: "phev", bodyType: "van", transmission: "dct" }), dictionaryWith([]));
  assert.equal(r.powertrain, "phev");
  assert.equal(r.transmission, "dct");
  assert.equal(r.bodyType, "ev-van");
});

test("a stock list is read into cars", () => {
  const rows = [
    ["序号", "车辆编号", "品牌", "车型/配置", "年款", "表显里程(万公里)", "网络标价(万元)", "库存状态", "门店"],
    [1, "A0080", "比亚迪", "元UP 2024款 401KM 活力版", 2024, 1.5, 8.3, "在厅", "广盛二手车城"],
    [2, "A0081", "丰田", "卡罗拉 2021款 1.2T", 2021, 3, 7, "已售", ""],
    [3, "", "丰田", "卡罗拉 2021款", 2021, 3, 7, "在厅", ""],
    [4, "A0083", "丰田", "卡罗拉 2021款", 2021, 3, 7, "??", ""],
  ];
  const { cars, notes, ok } = recordsFromSheet(rows, stores);
  assert.ok(ok);
  assert.deepEqual(
    cars.map((c) => [c.id, c.status, c.series, c.trim, c.mileageKm, c.priceCny, c.store]),
    [
      ["A0080", "available", "元UP", "401KM 活力版", 15000, 83000, "gs-city"],
      ["A0081", "sold", "卡罗拉", "1.2T", 30000, 70000, null],
    ],
  );
  assert.equal(notes.filter((n) => n.level === "error").length, 2);
  // Columns missing from the file leave those fields unchanged.
  assert.equal(cars[0]!.origin, undefined);
});

test("store web addresses come from the English name", () => {
  assert.equal(slugify("Star Motors (Guangzhou)"), "star-motors-guangzhou");
  assert.equal(slugify("广盛"), "");
});

test("phone numbers become international for call and WhatsApp links", () => {
  assert.equal(internationalPhone("138 0013 8000"), "+8613800138000");
  assert.equal(internationalPhone("+86 133 1889 4057"), "+8613318894057");
  assert.equal(internationalPhone("020-1234 5678"), "+862012345678");
  assert.equal(internationalPhone("0044 7933 166321"), "+447933166321");
  assert.equal(internationalPhone(""), null);
});
