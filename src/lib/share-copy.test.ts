import { describe, expect, it } from "vitest";
import { appendShareUrl, buildResultMessage } from "./share-copy";

const sameCountryResult = {
  country: "Indonesia",
  opponent: "Indonesia",
  countryFlag: "🇮🇩",
  opponentFlag: "🇮🇩",
  score: 380,
  opponentScore: 672,
  correctCount: 2,
  opponentCorrectCount: 5,
};

describe("match share copy", () => {
  it("uses ordinary country matchups and round-by-round green/red squares", () => {
    const result = { ...sameCountryResult, roundOutcomes: [true, false, true, false, false].map((you) => ({ you, opponent: true })) };
    const message = buildResultMessage(result, 0);
    expect(message.startsWith("i lost. the slop enjoyer allegations are true.\n\n")).toBe(true);
    expect(message).toContain("🇮🇩 Indonesia vs 🇮🇩 Indonesia: 380–672");
    expect(message).toContain("2/5 🟩🟥🟩🟥🟥 vs 5/5 🟩🟩🟩🟩🟩");
    expect(message).not.toContain("same-country");
  });

  it("uses distinct country names for an international match", () => {
    const message = buildResultMessage({ ...sameCountryResult, country: "Japan", opponent: "Spain", countryFlag: "🇯🇵", opponentFlag: "🇪🇸", score: 800, opponentScore: 620 }, 0);
    expect(message).toContain("i won. we’re beating the slop enjoyer allegations.");
    expect(message).toContain("🇯🇵 Japan vs 🇪🇸 Spain: 800–620");
  });

  it("rotates tweet openers by match outcome and keeps the scoreline below", () => {
    const result = { ...sameCountryResult, roundOutcomes: [true, false, true, false, false].map((you) => ({ you, opponent: true })) };
    const firstLines = (outcome: typeof result, count: number) => Array.from({ length: count }, (_, index) => buildResultMessage(outcome, index).split("\n\n")[0]);
    const wins = firstLines({ ...result, score: 800, opponentScore: 620 }, 8);
    const draws = firstLines({ ...result, score: 620, opponentScore: 620 }, 8);
    const losses = firstLines(result, 10);

    expect(new Set(wins).size).toBe(8);
    expect(wins[0]).toBe("i won. we’re beating the slop enjoyer allegations.");
    expect(wins[1]).toBe("ABSOLUTE CINEMA. my country is so back.");
    expect(new Set(draws).size).toBe(8);
    expect(draws[0]).toBe("POV: we're both chronically on letterboxd.");
    expect(new Set(losses).size).toBe(10);
    expect(losses[0]).toBe("i lost. the slop enjoyer allegations are true.");
    expect(buildResultMessage(result, 0).split("\n\n")[1]).toBe("🇮🇩 Indonesia vs 🇮🇩 Indonesia: 380–672 (2/5 🟩🟥🟩🟥🟥 vs 5/5 🟩🟩🟩🟩🟩)");
  });

  it("always places the shared URL after the message", () => {
    expect(appendShareUrl("POV: we're both chronically on letterboxd.\n\nScore: 150–150", "https://cinemaleague.drepram.com/"))
      .toBe("POV: we're both chronically on letterboxd.\n\nScore: 150–150\n\nhttps://cinemaleague.drepram.com/");
  });
});
