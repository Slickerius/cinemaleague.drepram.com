import test from "node:test";
import assert from "node:assert/strict";
import { appearsOnLeaderboard } from "../src/rating-policy.mjs";

test("ranked identities appear on leaderboards after five rated games", () => {
  assert.equal(appearsOnLeaderboard(4), false);
  assert.equal(appearsOnLeaderboard(5), true);
});
