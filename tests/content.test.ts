import assert from "node:assert/strict";
import test from "node:test";
import { CONTENT_ID, lotState } from "../src/lib/content/records.ts";

test("a lot is upcoming, open or closed by China time", () => {
  const lot = { opensAt: "2026-12-10T09:00:00+08:00", closesAt: "2026-12-17T18:00:00+08:00" };
  assert.equal(lotState(lot, Date.parse("2026-12-10T00:59:00Z")), "upcoming");
  assert.equal(lotState(lot, Date.parse("2026-12-10T01:00:00Z")), "open");
  assert.equal(lotState(lot, Date.parse("2026-12-17T09:59:00Z")), "open");
  assert.equal(lotState(lot, Date.parse("2026-12-17T10:00:00Z")), "closed");
});

test("IDs are safe for web addresses and folders", () => {
  for (const ok of ["L-2026-001", "P-0001", "gsauto-ships-200-cars-to-dubai"]) assert.ok(CONTENT_ID.test(ok), ok);
  for (const bad of ["", "../x", "a b", "-a", "a-", "a--b", "x".repeat(61), "新闻"]) assert.ok(!CONTENT_ID.test(bad), bad);
});
