export function chooseOpponent(waitingIds, playerId, playerRating, ratingById, tolerance = 200) {
  const candidates = waitingIds.filter((id) => id !== playerId);
  const closeMatch = candidates.find((id) => Math.abs((ratingById.get(id) ?? 1200) - playerRating) <= tolerance);
  return closeMatch ?? candidates[0] ?? null;
}

export async function removePlayerFromQueues(redis, modes, playerId) {
  await Promise.all(Array.from(modes, async (mode) => {
    await redis.zRem(`matchmaking:queue:${mode}`, playerId);
    await redis.del(`matchmaking:result:${mode}:${playerId}`);
  }));
}
