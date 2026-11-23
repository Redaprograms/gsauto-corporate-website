import assert from "node:assert/strict";
import test from "node:test";
import { vehicles } from "../src/data/vehicles/index.ts";
import { locales } from "../src/i18n/locales.ts";
import { legacyRedirects } from "../src/lib/legacy-redirects.ts";

/** Approximates Next.js matching: `:param` is one segment, case-insensitive. */
function sourceMatches(source: string, pathname: string): boolean {
  const pattern = source
    .split("/")
    .map((seg) => (seg.startsWith(":") ? "[^/]+" : seg.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))
    .join("/");
  return new RegExp(`^${pattern}/?$`, "i").test(pathname);
}

const redirects = legacyRedirects();

test("no legacy redirect destination matches a redirect source (no loops)", () => {
  for (const r of redirects) {
    const destination = r.destination.split("?")[0]!.replace(/:\w+/g, "x");
    const loop = redirects.find((other) => sourceMatches(other.source, destination));
    assert.equal(loop, undefined, `${r.source} → ${r.destination} is caught again by ${loop?.source}`);
  }
});

test("legacy redirects land on a locale-prefixed page", () => {
  for (const r of redirects) {
    const first = r.destination.split("/")[1]?.split("?")[0];
    assert.ok((locales as readonly string[]).includes(first ?? ""), `${r.source} → ${r.destination} has no locale prefix`);
  }
});

test("every vehicle with a legacy path gets a permanent redirect to its page", () => {
  for (const v of vehicles.filter((v) => v.legacyPath)) {
    const r = redirects.find((r) => r.source === v.legacyPath);
    assert.ok(r, `no redirect for ${v.legacyPath}`);
    assert.equal(r.permanent, true);
    assert.match(r.destination, new RegExp(`/vehicles/${v.slug}$`));
  }
});

test("legacy section URLs redirect regardless of case", () => {
  const r = redirects.find((r) => sourceMatches(r.source, "/about"));
  assert.equal(r?.destination, "/en/about");
});
