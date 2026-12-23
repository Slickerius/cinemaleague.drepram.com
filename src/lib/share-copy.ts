export type ShareResult = {
  country: string;
  opponent: string;
  countryFlag?: string;
  opponentFlag?: string;
  score: number;
  opponentScore: number;
  correctCount: number;
  opponentCorrectCount: number;
  roundOutcomes?: { you: boolean; opponent: boolean }[];
};

const tweetOpeners = {
  win: [
    "i won. we’re beating the slop enjoyer allegations.",
    "ABSOLUTE CINEMA. my country is so back.",
    "never beating the pretentious cinephile allegations.",
    "turns out my letterboxd top four isn't just performative.",
    "we are so back. kino nation rise up.",
    "finally, my useless film knowledge serves a purpose.",
    "the cinema literacy crisis ends with me.",
    "won. millions must watch kino.",
  ],
  draw: [
    "POV: we're both chronically on letterboxd.",
    "ABSOLUTE CINEMA. neither of us won.",
    "the battle of two letterboxd premium subscribers.",
    "our taste is equally superior (derogatory).",
    "the most unemployed crossover event of the year.",
    "we both know ball (arthouse edition).",
    "two people who unironically say kino.",
    "we're literally the spiderman pointing meme but on letterboxd.",
  ],
  loss: [
    "i lost. the slop enjoyer allegations are true.",
    "it's so over. billions must watch marvel.",
    "ABSOLUTE SLOP. i need to do better.",
    "turns out i'm a performative cinephile.",
    "my country's cultural decline continues.",
    "just got out-cinephiled by a random person on the internet.",
    "cinema is dead and apparently i'm responsible.",
    "my letterboxd top four is NOT beating the performative allegations.",
    "bro had the criterion collection memorized.",
    "perhaps i am the target audience for netflix originals.",
  ],
};

function buildScoreline(result: ShareResult) {
  const countryLabel = [result.countryFlag, result.country].filter(Boolean).join(" ");
  const opponentLabel = [result.opponentFlag, result.opponent].filter(Boolean).join(" ");
  const roundSquares = (side: "you" | "opponent", correctCount: number) => {
    const outcomes = result.roundOutcomes?.slice(0, 5).map((round) => round[side]);
    if (outcomes?.length) return outcomes.map((correct) => correct ? "🟩" : "🟥").join("");
    return `${"🟩".repeat(Math.max(0, Math.min(5, correctCount)))}${"🟥".repeat(Math.max(0, 5 - correctCount))}`;
  };
  return `${countryLabel} vs ${opponentLabel}: ${result.score}–${result.opponentScore} (${result.correctCount}/5 ${roundSquares("you", result.correctCount)} vs ${result.opponentCorrectCount}/5 ${roundSquares("opponent", result.opponentCorrectCount)})`;
}

function variantAt(variants: string[], templateIndex: number) {
  const index = ((Math.trunc(templateIndex) % variants.length) + variants.length) % variants.length;
  return variants[index];
}

export function buildResultMessage(result: ShareResult, templateIndex: number) {
  const outcome = result.score > result.opponentScore ? "win" : result.score < result.opponentScore ? "loss" : "draw";
  return `${variantAt(tweetOpeners[outcome], templateIndex)}\n\n${buildScoreline(result)}`;
}

export function appendShareUrl(message: string, url: string) {
  return `${message.trim()}\n\n${url.trim()}`;
}
