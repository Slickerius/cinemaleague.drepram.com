import test from "node:test";
import assert from "node:assert/strict";
import { rematchModesMatch, voteRematchMode } from "../src/rematch-policy.mjs";

test("a human rematch request still waits for the other human", () => {
  const votes = voteRematchMode({}, "human-a", "human-b", "mixed", false);
  assert.equal(rematchModesMatch(votes, "human-a", "human-b"), false);
});

test("a bot automatically accepts its rival's rematch request", () => {
  const votes = voteRematchMode({}, "human", "bot", "deep-cuts", true);
  assert.equal(rematchModesMatch(votes, "human", "bot"), true);
  assert.equal(votes.bot, "deep-cuts");
});

test("players must agree on a rematch category before the new match starts", () => {
  let votes = voteRematchMode({}, "human-a", "human-b", "mixed", false);
  votes = voteRematchMode(votes, "human-b", "human-a", "arthouse", false);
  assert.equal(rematchModesMatch(votes, "human-a", "human-b"), false);
  votes = voteRematchMode(votes, "human-a", "human-b", "arthouse", false);
  assert.equal(rematchModesMatch(votes, "human-a", "human-b"), true);
});
