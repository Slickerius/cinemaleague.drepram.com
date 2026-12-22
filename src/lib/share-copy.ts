export type ShareResult = {
  country: string;
  opponent: string;
  countryFlag?: string;
  opponentFlag?: string;
  score: number;
  opponentScore: number;
  correctCount: number;
  opponentCorrectCount: number;
};

export function buildShareMessage(result: ShareResult, templateIndex: number) {
  const sameCountry = result.country === result.opponent;
  const countryLabel = [result.countryFlag, result.country].filter(Boolean).join(" ");
  const opponentLabel = [result.opponentFlag, result.opponent].filter(Boolean).join(" ");
  const matchup = sameCountry ? `${result.countryFlag ?? ""} Same-country duel (${result.country})`.trim() : `${countryLabel} vs ${opponentLabel}`;
  const outcome = result.score > result.opponentScore
    ? sameCountry ? "I won our same-country duel" : `${result.country} won`
    : result.score < result.opponentScore
      ? sameCountry ? "the rival won our same-country duel" : `${result.opponent} won`
      : sameCountry ? "we drew our same-country duel" : `${result.country} and ${result.opponent} drew`;
  const scoreline = `${matchup}: ${result.score}–${result.opponentScore} (${result.correctCount}/5 vs ${result.opponentCorrectCount}/5)`;
  const templates = [
    `🎬 ${outcome}.

${scoreline}`,
    `🍿 Five questions. ${outcome}.

${scoreline}`,
    `🎞️ Quick score

${scoreline}`,
    `🏆 ${outcome} in Cinema League.

${scoreline}`,
    `🎥 ${result.correctCount}/5 right for ${countryLabel}.

${scoreline}`,
  ];
  const index = ((Math.trunc(templateIndex) % templates.length) + templates.length) % templates.length;
  return templates[index];
}

export function appendShareUrl(message: string, url: string) {
  return `${message.trim()}\n\n${url.trim()}`;
}
