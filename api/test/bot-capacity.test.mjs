import test from "node:test";
import assert from "node:assert/strict";
import { releaseBotSlot, reserveBotSlot } from "../src/bot-capacity.mjs";

test("bot runner caps active matches at ten and reuses a freed slot", () => {
  const active = new Set();
  const slots = Array.from({ length: 10 }, () => reserveBotSlot(active, 10));
  assert.equal(active.size, 10);
  assert.equal(reserveBotSlot(active, 10), null);
  releaseBotSlot(active, slots[3]);
  assert.ok(reserveBotSlot(active, 10));
  assert.equal(active.size, 10);
});
