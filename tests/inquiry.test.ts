import assert from "node:assert/strict";
import test from "node:test";
import { createReference, validateInquiry } from "../src/lib/inquiry/schema.ts";

// Shape of a submission from the HTML form: everything is a string.
const formPayload = {
  inquiryType: "vehicle",
  name: "Amina Diallo",
  company: "",
  email: "amina@example.com",
  phone: "",
  country: "",
  vehicle: "BYD Han EV",
  quantity: "3",
  message: "We would like a quotation for three units.",
  consent: "true",
  locale: "fr",
  website: "",
};

test("a valid form submission passes and is normalized", () => {
  const result = validateInquiry(formPayload);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.quantity, 3);
  assert.equal(result.data.consent, true);
  assert.equal(result.data.locale, "fr");
  assert.equal(result.data.company, undefined);
});

test("an email or a phone number is required", () => {
  const result = validateInquiry({ ...formPayload, email: "", phone: "" });
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.errors.email, "contactMethod");
});

test("a phone number alone is enough", () => {
  assert.equal(validateInquiry({ ...formPayload, email: "", phone: "+86 133 1889 4057" }).ok, true);
});

test("field errors use translation codes", () => {
  const result = validateInquiry({ ...formPayload, name: "A", message: "short", consent: "", quantity: "0" });
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.errors.name, "required");
  assert.equal(result.errors.message, "tooShort");
  assert.equal(result.errors.consent, "consent");
  assert.equal(result.errors.quantity, "quantity");
});

test("references are dated and unambiguous", () => {
  assert.match(createReference(new Date("2026-11-23T08:00:00Z")), /^GS-20261123-[A-HJ-NP-Z2-9]{4}$/);
});

test("a bid needs a lot number and an amount", () => {
  const bid = { ...formPayload, inquiryType: "bid", lotId: "L-2026-014" };
  const missing = validateInquiry(bid);
  assert.equal(missing.ok, false);
  if (!missing.ok) assert.equal(missing.errors.bidAmount, "bidAmount");
  const ok = validateInquiry({ ...bid, bidAmount: "18500" });
  assert.equal(ok.ok, true);
  if (ok.ok) assert.equal(ok.data.bidAmount, 18500);
});
