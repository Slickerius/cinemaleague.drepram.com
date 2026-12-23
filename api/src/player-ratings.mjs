export const RECENT_GAMES = 12;

// Per-mode totals, plus the latest rated games in the order they were played.
export async function getPlayerRatings(pool, playerId) {
  const [totals, recent] = await Promise.all([
    pool.query("SELECT mode, rating, games, wins, draws, losses, correct_answers FROM player_ratings WHERE player_id = $1 ORDER BY mode", [playerId]),
    pool.query(
      `SELECT mode, match_id, before_rating, after_rating, outcome FROM (
         SELECT e.mode, e.match_id, e.before_rating, e.after_rating, e.created_at,
           row_number() OVER (PARTITION BY e.mode ORDER BY e.created_at DESC) AS position,
           CASE
             WHEN m.forfeit_player_id IS NOT NULL THEN CASE WHEN m.forfeit_player_id = $1::uuid THEN 'loss' ELSE 'win' END
             WHEN m.score_a = m.score_b THEN 'draw'
             WHEN (m.score_a > m.score_b) = (m.player_a_id = $1::uuid) THEN 'win'
             ELSE 'loss'
           END AS outcome
         FROM rating_events e JOIN matches m ON m.id = e.match_id
         WHERE e.scope = 'player' AND e.subject_id = $1::uuid::text
       ) games WHERE position <= $2 ORDER BY created_at`,
      [playerId, RECENT_GAMES],
    ),
  ]);
  const ratings = Object.fromEntries(totals.rows.map((row) => [row.mode, { ...row, recent: [] }]));
  for (const { mode, match_id: matchId, before_rating: before, after_rating: after, outcome } of recent.rows) {
    ratings[mode]?.recent.push({ matchId, before, after, outcome });
  }
  return ratings;
}
