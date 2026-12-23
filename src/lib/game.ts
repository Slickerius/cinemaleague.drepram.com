import type { Film } from "@/lib/films";

export type BaseGameMode = "mainstream" | "arthouse" | "world" | "cinephile";
export type GameMode = BaseGameMode | "mixed" | "deep-cuts";
export type Round = { film: Film; mode: BaseGameMode; prompt: string; answer: string; options: string[]; note: string };

export const modes: { id: GameMode; name: string; question: string }[] = [
  { id: "mixed", name: "A Bit of Everything", question: "A little of everything." },
  { id: "deep-cuts", name: "Hidden Gems", question: "A little of everything, less familiar." },
  { id: "mainstream", name: "Name That Film", question: "Which film is this?" },
  { id: "arthouse", name: "Who Directed It?", question: "Who directed this film?" },
  { id: "world", name: "Where's It From?", question: "Which country is this film associated with?" },
  { id: "cinephile", name: "When Was It Made?", question: "Which decade did it premiere?" },
];

export const ROUND_DURATION_SECONDS = 15;

/** Matches answerPoints() in api/src/game.mjs: 200 points at the start of a round, 100 at the deadline. */
export function pointsForAnswerAt(deadlineAt: string, now = Date.now()) {
  const durationMs = ROUND_DURATION_SECONDS * 1000;
  const remainingMs = Math.max(0, Math.min(durationMs, new Date(deadlineAt).getTime() - now));
  return 100 + Math.round(100 * remainingMs / durationMs);
}

function shuffle<T>(items: T[]) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

export function buildRounds(films: Film[], mode: GameMode): Round[] {
  if (films.length < 4) throw new Error("Four films are required to build a round.");
  const baseModes: BaseGameMode[] = ["mainstream", "arthouse", "world", "cinephile"];
  const sourceFilms = mode === "deep-cuts" ? [...films].sort((a, b) => a.voteCount - b.voteCount).slice(0, Math.max(5, Math.ceil(films.length * 0.35))) : films;
  const pool = shuffle(sourceFilms).slice(0, 5);
  while (pool.length < 5) pool.push(films[Math.floor(Math.random() * films.length)]);
  const extraOptions: Record<BaseGameMode, string[]> = {
    mainstream: [],
    arthouse: ["Akira Kurosawa", "Greta Gerwig", "Sofia Coppola", "Martin Scorsese"],
    world: ["Canada", "Italy", "Mexico", "United Kingdom", "Brazil"],
    cinephile: ["1960s", "1970s", "1980s", "1990s", "2020s"],
  };

  return pool.map((film) => {
    const questionMode: BaseGameMode = mode === "mixed" || mode === "deep-cuts" ? baseModes[Math.floor(Math.random() * baseModes.length)] : mode;
    let answer = film.title;
    let values = films.filter((item) => item.id !== film.id).map((item) => item.title);
    if (questionMode === "arthouse") {
      answer = film.director;
      values = films.filter((item) => item.id !== film.id).map((item) => item.director).filter((item) => item !== "Unknown director");
    } else if (questionMode === "world") {
      answer = film.country;
      values = films.filter((item) => item.id !== film.id).map((item) => item.country).filter((item) => item !== "Unknown country");
    } else if (questionMode === "cinephile") {
      answer = `${Math.floor(film.year / 10) * 10}s`;
      values = films.filter((item) => item.id !== film.id).map((item) => `${Math.floor(item.year / 10) * 10}s`);
    }
    const distractors = shuffle([...new Set([...values, ...extraOptions[questionMode]].filter((value) => value && value !== answer))]);
    const options = shuffle([answer, ...distractors.slice(0, 3)]);
    return {
      film,
      mode: questionMode,
      prompt: modes.find((item) => item.id === questionMode)?.question ?? "Which film is this?",
      answer,
      options,
      note: questionMode === "cinephile" ? `${film.title} · ${film.year}` : `${film.title} · ${film.year} · ${film.country}`,
    };
  });
}
