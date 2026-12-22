import { describe, expect, it } from "vitest";
import { appendShareUrl, buildShareMessage } from "./share-copy";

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
  it("rotates through five concise emoji templates with a blank-line score break", () => {
    const messages = Array.from({ length: 5 }, (_, index) => buildShareMessage(sameCountryResult, index));
    expect(new Set(messages).size).toBe(5);
    expect(messages.every((message) => message.includes("\n\n"))).toBe(true);
    expect(messages.some((message) => message.includes("🎬"))).toBe(true);
    expect(messages.every((message) => message.includes("🇮🇩"))).toBe(true);
    expect(messages.join(" ")).not.toContain("Indonesia just edged out Indonesia");
    expect(buildShareMessage(sameCountryResult, 5)).toBe(messages[0]);
  });

  it("uses distinct country names for an international match", () => {
    const message = buildShareMessage({ ...sameCountryResult, country: "Japan", opponent: "Spain", countryFlag: "🇯🇵", opponentFlag: "🇪🇸", score: 800, opponentScore: 620 }, 0);
    expect(message).toContain("Japan won.");
    expect(message).toContain("🇯🇵 Japan vs 🇪🇸 Spain: 800–620");
  });

  it("always places the shared URL after the message", () => {
    expect(appendShareUrl("🎬 We drew.\n\nScore: 150–150", "https://cinemaleague.drepram.com/"))
      .toBe("🎬 We drew.\n\nScore: 150–150\n\nhttps://cinemaleague.drepram.com/");
  });
});
