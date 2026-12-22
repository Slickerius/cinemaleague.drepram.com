import test from "node:test";
import assert from "node:assert/strict";
import { calculateElo, expectedScore, matchResult } from "../src/elo.mjs";

test("equal ratings split a win and loss by the same amount", () => {
  const win = calculateElo(1200, 1200, 0, 1);
  const loss = calculateElo(1200, 1200, 0, 0);
  assert.equal(win.rating, 1220);
  assert.equal(loss.rating, 1180);
  assert.equal(win.delta + loss.delta, 0);
});

test("a draw at equal ratings does not move either rating", () => {
  assert.equal(calculateElo(1200, 1200, 12, 0.5).rating, 1200);
  assert.equal(matchResult(3, 3), 0.5);
});

test("beating a higher-rated player gains more than beating a lower-rated player", () => {
  const underdog = calculateElo(1200, 1500, 4, 1);
  const favorite = calculateElo(1500, 1200, 4, 1);
  assert.ok(underdog.delta > favorite.delta);
  assert.ok(expectedScore(1200, 1500) < 0.5);
});

test("experienced players use a lower K factor", () => {
  assert.equal(calculateElo(1200, 1200, 20, 1).kFactor, 16);
});

test("a win always earns at least one Elo point", () => {
  assert.equal(calculateElo(2000, 800, 25, 1).delta, 1);
});

test("a forfeit doubles the quitter's normal loss", () => {
  const normalLoss = calculateElo(1200, 1200, 0, 0);
  const forfeitLoss = calculateElo(1200, 1200, 0, 0, 2);
  assert.equal(forfeitLoss.delta, normalLoss.delta * 2);
});
