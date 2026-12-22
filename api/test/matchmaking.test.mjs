import test from "node:test";
import assert from "node:assert/strict";
import { chooseOpponent, removePlayerFromQueues } from "../src/matchmaking.mjs";

test("chooses a waiting player within 200 rating points before an earlier distant player", () => {
  const ratings = new Map([["far", 1600], ["close", 1380]]);
  assert.equal(chooseOpponent(["far", "close"], "me", 1200, ratings), "close");
});

test("falls back to the oldest waiting player when nobody is close", () => {
  const ratings = new Map([["oldest", 1700], ["next", 800]]);
  assert.equal(chooseOpponent(["oldest", "next"], "me", 1200, ratings), "oldest");
});

test("friend invite creation removes a player from every mode queue and result key", async () => {
  const calls = [];
  const redis = {
    zRem: async (...args) => calls.push(["zRem", ...args]),
    del: async (...args) => calls.push(["del", ...args]),
  };
  await removePlayerFromQueues(redis, new Set(["mixed", "deep-cuts"]), "player-1");
  assert.deepEqual(new Set(calls.map((call) => call.join(":"))), new Set([
    "del:matchmaking:result:deep-cuts:player-1",
    "del:matchmaking:result:mixed:player-1",
    "zRem:matchmaking:queue:deep-cuts:player-1",
    "zRem:matchmaking:queue:mixed:player-1",
  ]));
});
