import test from "node:test";
import assert from "node:assert/strict";
import { countryFromIsoCode } from "../src/countries.mjs";

test("maps Cloudflare ISO country headers to supported country names", () => {
  assert.equal(countryFromIsoCode("JP"), "Japan");
  assert.equal(countryFromIsoCode("id"), "Indonesia");
});

test("ignores unknown and non-country Cloudflare location codes", () => {
  assert.equal(countryFromIsoCode("XX"), null);
  assert.equal(countryFromIsoCode("T1"), null);
  assert.equal(countryFromIsoCode(null), null);
});
