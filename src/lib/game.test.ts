import { describe, expect, it } from "vitest";
import { buildRounds, modes } from "@/lib/game";
import { sampleFilms } from "@/lib/films";

describe("five-round preview matches", () => {
  it("uses the public conversational labels for stable game-mode IDs", () => {
    expect(modes.map(({ id, name }) => [id, name])).toEqual([
      ["mixed", "A Bit of Everything"],
      ["deep-cuts", "Hidden Gems"],
      ["mainstream", "Name That Film"],
      ["arthouse", "Who Directed It?"],
      ["world", "Where's It From?"],
      ["cinephile", "When Was It Made?"],
    ]);
  });

  it("builds five rounds with four choices and one correct answer for every mode", () => {
    for (const mode of modes) {
      const rounds = buildRounds(sampleFilms, mode.id);
      expect(rounds).toHaveLength(5);
      for (const round of rounds) {
        expect(round.options).toHaveLength(4);
        expect(new Set(round.options).size).toBe(4);
        expect(round.options).toContain(round.answer);
      }
    }
  });

  it("refuses a pool too small for four-answer questions", () => {
    expect(() => buildRounds(sampleFilms.slice(0, 3), "mainstream")).toThrow("Four films are required");
  });

});
