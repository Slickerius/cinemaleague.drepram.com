import test from "node:test";
import assert from "node:assert/strict";
import { canonicalRedirectForRequest } from "../src/domain-routing.mjs";

test("legacy public hosts redirect while preserving route and query", () => {
  assert.equal(
    canonicalRedirectForRequest("cinenations.drepram.com", "/privacy?source=old"),
    "https://cinemaleague.drepram.com/privacy?source=old",
  );
  assert.equal(
    canonicalRedirectForRequest("cl.drepram.com", "/terms"),
    "https://cinemaleague.drepram.com/terms",
  );
});

test("legacy host API and health routes remain available during migration", () => {
  assert.equal(canonicalRedirectForRequest("cinenations.drepram.com", "/v1/me"), null);
  assert.equal(canonicalRedirectForRequest("cinenations.drepram.com", "/health"), null);
  assert.equal(canonicalRedirectForRequest("cinenations.drepram.com", "/?ref=old"), null);
});

test("canonical and unrelated hosts are not redirected", () => {
  assert.equal(canonicalRedirectForRequest("cinemaleague.drepram.com", "/"), null);
  assert.equal(canonicalRedirectForRequest("example.com", "/"), null);
});
