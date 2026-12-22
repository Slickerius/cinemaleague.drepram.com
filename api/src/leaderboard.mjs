import { MIN_LEADERBOARD_GAMES } from "./rating-policy.mjs";

const boardKey = (scope, mode) => `leaderboard:v3:${scope}:${mode}`;
const emptyKey = (scope, mode) => `leaderboard:v3:empty:${scope}:${mode}`;

async function rebuild(redis, pool, scope, mode) {
  const key = boardKey(scope, mode);
  const minGames = scope === "players" ? MIN_LEADERBOARD_GAMES : 1;
  const rows = scope === "countries"
    ? (await pool.query("SELECT country_code AS member, rating FROM country_ratings WHERE mode = $1 AND games >= $2 ORDER BY rating DESC LIMIT 10000", [mode, minGames])).rows
    : (await pool.query("SELECT r.player_id::text AS member, r.rating FROM player_ratings r JOIN players p ON p.id = r.player_id WHERE r.mode = $1 AND r.games >= $2 AND p.is_bot = false ORDER BY r.rating DESC LIMIT 10000", [mode, minGames])).rows;
  if (rows.length) {
    await redis.zAdd(key, rows.map((row) => ({ score: row.rating, value: row.member })));
    await redis.expire(key, 60);
    await redis.del(emptyKey(scope, mode));
  } else {
    await redis.set(emptyKey(scope, mode), "1", { EX: 30 });
  }
  return key;
}

export async function updateLeaderboardIndexes(redis, updates) {
  for (const update of updates) {
    const key = boardKey(update.scope, update.mode);
    await redis.zAdd(key, [{ score: update.rating, value: update.subjectId }]);
    await redis.expire(key, 60);
    await redis.del(emptyKey(update.scope, update.mode));
  }
}

export async function getLeaderboard(redis, pool, { mode, scope, limit }) {
  const key = boardKey(scope, mode);
  if (await redis.zCard(key) === 0 && !(await redis.exists(emptyKey(scope, mode)))) await rebuild(redis, pool, scope, mode);
  // ZREVRANGE WITHSCORES works on Redis 6.0, before ZRANGE REV was added.
  const raw = await redis.sendCommand(["ZREVRANGE", key, "0", String(limit - 1), "WITHSCORES"]);
  const ranked = [];
  for (let index = 0; index < raw.length; index += 2) ranked.push({ value: raw[index], score: Number(raw[index + 1]) });
  if (!ranked.length) return { mode, scope, entries: [] };

  const members = ranked.map((entry) => entry.value);
  const minGames = scope === "players" ? MIN_LEADERBOARD_GAMES : 1;
  const rows = scope === "countries"
    ? (await pool.query("SELECT country_code AS member, rating, games, wins, draws, losses FROM country_ratings WHERE mode = $1 AND country_code = ANY($2::text[]) AND games >= $3", [mode, members, minGames])).rows
    : (await pool.query("SELECT r.player_id::text AS member, r.rating, r.games, r.wins, r.draws, r.losses, p.country_code FROM player_ratings r JOIN players p ON p.id = r.player_id WHERE r.mode = $1 AND r.player_id::text = ANY($2::text[]) AND r.games >= $3 AND p.is_bot = false", [mode, members, minGames])).rows;
  const byMember = new Map(rows.map((row) => [row.member, row]));
  const entries = ranked.flatMap((entry, index) => {
    const row = byMember.get(entry.value);
    if (!row) return [];
    return [{ rank: index + 1, id: entry.value, country: row.country_code ?? entry.value, rating: Number(entry.score), games: row.games, wins: row.wins, draws: row.draws, losses: row.losses }];
  });
  return { mode, scope, entries };
}
