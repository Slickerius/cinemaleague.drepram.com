import test from "node:test";
import assert from "node:assert/strict";
import { createMatchAtomically } from "../src/match-creation.mjs";

function fakePool(activeRows = []) {
  const calls = [];
  let released = false;
  return {
    calls,
    get released() { return released; },
    async connect() {
      return {
        async query(sql, params = []) {
          calls.push({ sql, params });
          if (sql.startsWith("SELECT id, player_a_id")) {
            const ids = new Set(params[0]);
            const active = activeRows.find((row) => ids.has(row.player_a_id) || ids.has(row.player_b_id));
            return { rowCount: active ? 1 : 0, rows: active ? [active] : [] };
          }
          if (sql.startsWith("INSERT INTO matches")) return { rowCount: 1, rows: [] };
          return { rowCount: 0, rows: [] };
        },
        release() { released = true; },
      };
    },
  };
}

const match = {
  id: "00000000-0000-4000-8000-000000000003",
  mode: "mixed",
  playerA: "00000000-0000-4000-8000-000000000002",
  playerB: "00000000-0000-4000-8000-000000000001",
  countryA: "France",
  countryB: "Japan",
  questions: [],
};

test("match creation takes participant locks in stable order and inserts atomically", async () => {
  const pool = fakePool();
  const result = await createMatchAtomically(pool, match);
  const lockIds = pool.calls.filter((call) => call.sql.includes("pg_advisory_xact_lock")).map((call) => call.params[0]);
  assert.deepEqual(lockIds, [match.playerB, match.playerA]);
  assert.equal(result.created, true);
  assert.equal(result.matchId, match.id);
  const insert = pool.calls.find((call) => call.sql.startsWith("INSERT INTO matches"));
  assert.ok(insert);
  assert.equal(insert.params[7], true);
  assert.ok(pool.calls.some((call) => call.sql === "COMMIT"));
  assert.equal(pool.released, true);
});

test("an existing active participant match prevents a duplicate insert", async () => {
  const activeRow = { id: "00000000-0000-4000-8000-000000000099", player_a_id: match.playerA, player_b_id: "00000000-0000-4000-8000-000000000004" };
  const pool = fakePool([activeRow]);
  const result = await createMatchAtomically(pool, match);
  assert.equal(result.created, false);
  assert.equal(result.matchId, activeRow.id);
  assert.equal(pool.calls.some((call) => call.sql.startsWith("INSERT INTO matches")), false);
  assert.equal(pool.released, true);
});
