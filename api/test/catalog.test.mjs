import test from "node:test";
import assert from "node:assert/strict";
import { applyPrimaryCountryOverrides, primaryCountryForMovie } from "../src/catalog.mjs";

test("IMDb country of origin takes priority over TMDB production-country ordering", () => {
  assert.equal(primaryCountryForMovie({
    id: 157336,
    production_countries: [{ name: "United Kingdom" }, { name: "United States" }],
  }), "United States");
});

test("Sentimental Value uses IMDb's first country of origin when TMDB lists Turkey first", () => {
  assert.equal(primaryCountryForMovie({
    id: 1124566,
    production_countries: [{ name: "Turkey" }, { name: "Norway" }, { name: "France" }],
  }), "Norway");
});

test("verified United States origins override IMDb's China-first co-production ordering", () => {
  for (const id of [325133, 400617]) {
    assert.equal(primaryCountryForMovie({
      id,
      production_countries: [{ name: "China" }, { name: "United States" }],
    }), "United States");
  }
});

test("films missing from the IMDb audit fall back to their first TMDB production country", () => {
  assert.equal(primaryCountryForMovie({ id: 2, production_countries: [{ name: "France" }, { name: "Norway" }] }), "France");
  assert.equal(primaryCountryForMovie({ id: 3, production_countries: [] }), "Unknown country");
});

test("origin corrections also update already-cached catalog records", () => {
  const cached = { films: [{ id: 1124566, country: "Turkey" }, { id: 157336, country: "United Kingdom" }, { id: 325133, country: "China" }, { id: 400617, country: "China" }, { id: 2, country: "France" }] };
  const corrected = applyPrimaryCountryOverrides(cached);
  assert.equal(corrected.films[0].country, "Norway");
  assert.equal(corrected.films[1].country, "United States");
  assert.equal(corrected.films[2].country, "United States");
  assert.equal(corrected.films[3].country, "United States");
  assert.equal(corrected.films[4].country, "France");
});
