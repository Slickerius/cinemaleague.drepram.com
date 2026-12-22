export const MIN_LEADERBOARD_GAMES = 5;

export function appearsOnLeaderboard(games) {
  return Number.isInteger(games) && games >= MIN_LEADERBOARD_GAMES;
}
