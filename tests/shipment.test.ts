import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { alongRoute, findPort, PORTS, seaRoute } from "../src/lib/shipment/ports.ts";
import { containsVin, isCode, liveShipLink, newCode, nextHistory, normalizeCode, publicView, stepDates, validContainer, validImo, type Shipment } from "../src/lib/shipment/records.ts";
import { exampleShipment, isExampleCode, trackingView } from "../src/lib/shipment/view.ts";

test("tracking numbers are made from unambiguous characters", () => {
  for (let i = 0; i < 200; i++) {
    const code = newCode();
    assert.ok(isCode(code), code);
    assert.doesNotMatch(code.slice(3), /[01OI]/);
  }
});

test("a tracking number is read however the buyer types it", () => {
  assert.equal(normalizeCode("GS-7KQ2-M9XP"), "GS-7KQ2-M9XP");
  assert.equal(normalizeCode(" gs 7kq2 m9xp "), "GS-7KQ2-M9XP");
  assert.equal(normalizeCode("7KQ2M9XP"), "GS-7KQ2-M9XP");
  assert.equal(normalizeCode("GS7KQ2M9XP"), "GS-7KQ2-M9XP");
  assert.equal(normalizeCode("GS-7KQ2-M9X"), null);
  assert.equal(normalizeCode("GS-7KQ0-M9XP"), null, "0 is never used");
  assert.equal(normalizeCode("../shipments"), null);
});

test("IMO numbers are checked", () => {
  assert.ok(validImo("9638628")); // XIA MEN ZE AN
  assert.ok(!validImo("9638627"));
  assert.ok(!validImo("963862"));
});

test("container numbers are checked (ISO 6346)", () => {
  assert.ok(validContainer("CSQU3054383"));
  assert.ok(!validContainer("CSQU3054384"));
  assert.ok(!validContainer("CSQ3054383"));
});

test("VINs are noticed in text shown to buyers", () => {
  assert.ok(containsVin("BYD Song LGXCE4CB5N0123456"));
  assert.ok(!containsVin("2 × BYD Song Plus 2024"));
  assert.ok(!containsVin("ABCDEFGHJKLMNPRST"), "letters only is not a VIN");
});

test("step dates follow the status", () => {
  let steps = stepDates({}, "preparing", "2026-12-01");
  assert.deepEqual(steps, { preparing: "2026-12-01" });
  steps = stepDates(steps, "sailing", "2026-12-05");
  assert.deepEqual(steps, { preparing: "2026-12-01", sailing: "2026-12-05" });
  steps = stepDates(steps, "sailing", "2026-12-09");
  assert.deepEqual(steps, { preparing: "2026-12-01", sailing: "2026-12-05" }, "same status keeps its date");
  steps = stepDates(steps, "loaded", "2026-12-10");
  assert.deepEqual(steps, { preparing: "2026-12-01", loaded: "2026-12-10" }, "going back drops later dates");
});

test("the tracking page never gets the customer or the internal note", () => {
  const shipment: Shipment = {
    code: "GS-7KQ2-M9XP", status: "sailing", steps: {}, customer: "Buyer Ltd", cars: null, vessel: "XIA MEN ZE AN", imo: "9638628",
    container: null, billOfLading: null, from: null, to: null, departure: null, eta: null, location: null, history: [], note: null, internalNote: "price agreed", language: "en", createdAt: "x", updatedAt: "y",
  };
  const shown = publicView(shipment) as Record<string, unknown>;
  assert.ok(!("customer" in shown) && !("internalNote" in shown) && !("createdAt" in shown));
  assert.equal(liveShipLink(shipment), "https://www.vesselfinder.com/vessels/details/9638628");
  assert.equal(liveShipLink({ vessel: "XIA MEN ZE AN", imo: null }), "https://www.vesselfinder.com/vessels?name=XIA%20MEN%20ZE%20AN");
});

test("the history gets a line when the status or the location changes", () => {
  let history = nextHistory(undefined, "preparing", null, "2026-12-01");
  assert.equal(history.length, 1);
  const saved = { history } as Shipment;
  assert.equal(nextHistory(saved, "preparing", null, "2026-12-02"), history, "nothing changed");
  history = nextHistory(saved, "sailing", null, "2026-12-03");
  history = nextHistory({ history } as Shipment, "sailing", "Singapore, transshipment", "2026-12-09");
  assert.deepEqual(history.map((h) => [h.date, h.status, h.location]), [
    ["2026-12-01", "preparing", null],
    ["2026-12-03", "sailing", null],
    ["2026-12-09", "sailing", "Singapore, transshipment"],
  ]);
});

test("typed places are matched to ports", () => {
  assert.equal(findPort("Guangzhou, China")?.id, "nansha");
  assert.equal(findPort("广州南沙")?.id, "nansha");
  assert.equal(findPort("Jebel Ali (Dubai), UAE")?.id, "jebelali");
  assert.equal(findPort("迪拜")?.id, "jebelali");
  assert.equal(findPort("Lagos (Tin Can), Nigeria")?.id, "lagos");
  assert.equal(findPort("Hong Kong")?.id, "hongkong");
  assert.equal(findPort("Lomé, Togo")?.id, "lome");
  assert.equal(findPort("Somewhere else"), null);
  assert.equal(findPort(null), null);
  for (const port of PORTS) assert.equal(findPort(port.name)?.id, port.id, port.name);
});

test("sea routes go the way ships go", () => {
  const route = (a: string, b: string) => seaRoute(findPort(a)!, findPort(b)!).map((p) => p.place).filter(Boolean);
  assert.ok(route("Nansha", "Jebel Ali").includes("malaccaStrait"));
  assert.ok(route("Nansha", "Jebel Ali").includes("hormuz"));
  assert.ok(route("Shanghai", "Novorossiysk").includes("suezCanal"));
  assert.ok(route("Nansha", "Tema").includes("capeOfGoodHope"));
  assert.ok(route("Tianjin", "Callao").includes("pacificOcean"));
  // Every port can be reached from Nansha, by sea.
  const nansha = findPort("Nansha")!;
  for (const port of PORTS) if (port.id !== nansha.id) assert.ok(seaRoute(nansha, port).length > 2, port.name);
});

test("the ship's position moves along the route", () => {
  const route = seaRoute(findPort("Nansha")!, findPort("Jebel Ali")!);
  assert.deepEqual(alongRoute(route, 0).at, route[0]!.at);
  assert.deepEqual(alongRoute(route, 1).at, route.at(-1)!.at);
  assert.equal(alongRoute(route, 0.5).passed, "malaccaStrait");
});

test("the tracking view estimates position and days left only at sea", () => {
  const base = publicView({
    code: "GS-7KQ2-M9XP", status: "sailing", steps: {}, customer: "x", cars: null, vessel: null, imo: null, container: null, billOfLading: null,
    from: "Nansha", to: "Jebel Ali, UAE", departure: "2026-12-01", eta: "2026-12-21", location: null, history: [], note: null, internalNote: null, language: "en", createdAt: "x", updatedAt: "y",
  });
  const sailing = trackingView(base, "2026-12-11");
  assert.equal(sailing.daysLeft, 10);
  assert.ok(sailing.map?.ship, "ship drawn at sea");
  assert.equal(sailing.map?.to.name, "Jebel Ali");
  const loaded = trackingView({ ...base, status: "loaded" }, "2026-12-11");
  assert.equal(loaded.map?.ship, null);
  assert.equal(loaded.daysLeft, null);
  assert.equal(trackingView({ ...base, to: "Unknown place" }, "2026-12-11").map, null, "no map without both ports");
});

test("the example is always at sea, with a history up to today", () => {
  assert.ok(isExampleCode("gs-example") && isExampleCode("EXAMPLE") && !isExampleCode("GS-7KQ2-M9XP"));
  const text = { from: "Guangzhou (Nansha), China", to: "Jebel Ali (Dubai), UAE", yard: "yard", port: "port", departed: "departed", place: (k: string) => `<${k}>` };
  for (const today of ["2026-12-10", "2027-03-01", "2028-02-29"]) {
    const example = exampleShipment(today, text);
    assert.equal(example.status, "sailing");
    assert.ok(example.departure! < today && today < example.eta!);
    assert.ok(example.history.every((h) => h.date <= today));
    assert.ok(example.history.some((h) => h.location?.startsWith("<")), "places passed are listed");
    assert.ok(trackingView(example, today).map?.ship);
  }
});

test("the example has its map in every language", () => {
  for (const locale of ["en", "zh", "fr", "ar", "ru"]) {
    const t = JSON.parse(fs.readFileSync(`messages/${locale}.json`, "utf8")).track;
    const text = { from: t.exampleFrom, to: t.exampleTo, yard: t.exampleYard, port: t.examplePort, departed: t.exampleDeparted, place: (k: string) => t.places[k] };
    const example = exampleShipment("2026-12-10", text);
    const view = trackingView(example, "2026-12-10");
    assert.ok(view.map?.ship, locale);
    assert.ok(view.passed && t.places[view.passed], `${locale}: place passed has a name`);
    assert.ok(example.history.every((h) => h.location), `${locale}: every history line has a place`);
  }
});
