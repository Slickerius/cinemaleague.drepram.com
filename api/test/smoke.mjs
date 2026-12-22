import { randomUUID } from "node:crypto";

const base = process.env.API_URL ?? "http://127.0.0.1:4100";
const players = [randomUUID(), randomUUID()];
const headers = (deviceId) => ({ "Content-Type": "application/json", "X-Device-ID": deviceId });
const request = async (path, deviceId, body, extra = {}) => {
  const response = await fetch(`${base}${path}`, {
    method: "POST",
    headers: { ...headers(deviceId), ...extra },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(`${path} returned ${response.status}`);
  return data;
};

for (const [index, deviceId] of players.entries()) {
  await request("/v1/guest/session", deviceId, { countryCode: index ? "France" : "Indonesia" });
}

const queueA = await request("/v1/matches/queue", players[0], { mode: "cinephile", countryCode: "Indonesia" });
const queueB = await request("/v1/matches/queue", players[1], { mode: "cinephile", countryCode: "France" });
const matchId = queueB.matchId ?? queueA.matchId;
if (!matchId) throw new Error("Two devices did not pair.");

for (let round = 0; round < 5; round += 1) {
  const stateResponse = await fetch(`${base}/v1/matches/${matchId}`, { headers: headers(players[0]) });
  const state = await stateResponse.json();
  if (!stateResponse.ok) throw new Error("Could not read match state.");
  for (const deviceId of players) {
    await request(`/v1/matches/${matchId}/answers`, deviceId, { roundIndex: state.roundIndex, optionIndex: 0 }, { "Idempotency-Key": randomUUID() });
  }
}

const final = await fetch(`${base}/v1/matches/${matchId}`, { headers: headers(players[0]) }).then((response) => response.json());
const profile = await fetch(`${base}/v1/me`, { headers: headers(players[0]) }).then((response) => response.json());
const board = await fetch(`${base}/v1/leaderboard?scope=players&mode=cinephile&limit=10`).then((response) => response.json());
const countryBoard = await fetch(`${base}/v1/leaderboard?scope=countries&mode=cinephile&limit=10`).then((response) => response.json());
if (final.status !== "completed" || !final.ratingSettled || profile.ratings.cinephile.games < 1 || !board.entries.length || countryBoard.entries.length < 2) {
  throw new Error("Match, rating settlement, or leaderboard verification failed.");
}

console.log(`API smoke passed. Match settled; player Elo ${profile.ratings.cinephile.rating}; player/country rows ${board.entries.length}/${countryBoard.entries.length}.`);
