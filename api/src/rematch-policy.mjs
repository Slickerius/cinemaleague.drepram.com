export function voteRematchMode(modeVotes, playerId, opponentId, requestedMode, opponentIsBot) {
  const next = { ...modeVotes, [playerId]: requestedMode };
  if (opponentIsBot) next[opponentId] = requestedMode;
  return next;
}

export function rematchModesMatch(modeVotes, playerAId, playerBId) {
  return Boolean(modeVotes[playerAId] && modeVotes[playerAId] === modeVotes[playerBId]);
}
