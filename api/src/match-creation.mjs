export async function lockPlayers(client, playerIds) {
  for (const playerId of [...new Set(playerIds)].sort()) {
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [playerId]);
  }
}

export async function createMatchAtomically(pool, { id, mode, playerA, playerB, countryA, countryB, questions, rated = true }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await lockPlayers(client, [playerA, playerB]);
    const active = await client.query(
      "SELECT id, player_a_id, player_b_id FROM matches WHERE status = 'active' AND (player_a_id = ANY($1::uuid[]) OR player_b_id = ANY($1::uuid[])) ORDER BY created_at DESC LIMIT 1",
      [[playerA, playerB]],
    );
    if (active.rowCount) {
      await client.query("COMMIT");
      return { matchId: active.rows[0].id, created: false, active: active.rows[0] };
    }
    await client.query(
      `INSERT INTO matches (id, mode, status, player_a_id, player_b_id, country_a, country_b, questions, deadline_at, rated)
       VALUES ($1, $2, 'active', $3, $4, $5, $6, $7::jsonb, now() + interval '15 seconds', $8)`,
      [id, mode, playerA, playerB, countryA, countryB, JSON.stringify(questions), rated],
    );
    await client.query("COMMIT");
    return { matchId: id, created: true, active: null };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
