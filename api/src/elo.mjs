export function expectedScore(rating, opponentRating) {
  return 1 / (1 + 10 ** ((opponentRating - rating) / 400));
}

export function calculateElo(rating, opponentRating, gamesPlayed, result, multiplier = 1) {
  if (![0, 0.5, 1].includes(result)) throw new RangeError("result must be 0, 0.5, or 1");
  if (!Number.isFinite(multiplier) || multiplier <= 0) throw new RangeError("multiplier must be a positive number");
  const kFactor = (gamesPlayed < 20 ? 40 : 16) * multiplier;
  let nextRating = Math.round(rating + kFactor * (result - expectedScore(rating, opponentRating)));
  if (result === 1 && nextRating <= rating) nextRating = rating + 1;
  if (result === 0 && nextRating >= rating) nextRating = rating - 1;
  return { rating: nextRating, delta: nextRating - rating, kFactor };
}

export function matchResult(score, opponentScore) {
  if (score === opponentScore) return 0.5;
  return score > opponentScore ? 1 : 0;
}
