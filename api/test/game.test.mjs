import test from "node:test";
import assert from "node:assert/strict";
import { answerPoints, createQuestions, selectObscureFilms } from "../src/game.mjs";

function variedFilms() {
  return Array.from({ length: 40 }, (_, index) => ({
    id: index + 1,
    title: `Film ${index}`,
    year: 1900 + index * 3,
    director: `Director ${index}`,
    country: `Country ${index}`,
    voteCount: 2 ** index,
    backdropPath: `/film-${index}.jpg`,
  }));
}

test("a correct answer earns more points when it is faster", () => {
  const deadline = 20_000;
  assert.ok(answerPoints(true, deadline, 1_000) > answerPoints(true, deadline, 10_000));
});

test("correct answers retain base points even at the deadline and wrong answers score zero", () => {
  assert.equal(answerPoints(true, 15_000, 15_000), 100);
  assert.equal(answerPoints(false, 15_000, 1_000), 0);
});

test("mixed matches create five questions across the original question types", () => {
  const questions = createQuestions(variedFilms(), "mixed");
  assert.equal(questions.length, 5);
  assert.ok(questions.every((question) => ["mainstream", "arthouse", "world", "cinephile"].includes(question.mode)));
  assert.ok(questions.every((question) => question.options.length === 4 && question.options.includes(question.answer)));
});

test("cinephile decade choices are adjacent decades with ten-year gaps", () => {
  const questions = createQuestions(variedFilms(), "cinephile");
  for (const question of questions) {
    const decades = question.options.map((option) => Number.parseInt(option, 10)).sort((a, b) => a - b);
    assert.equal(decades.length, 4);
    assert.equal(new Set(decades).size, 4);
    assert.equal(decades[decades.length - 1] - decades[0], 30);
    assert.ok(decades.includes(Math.floor(question.film.year / 10) * 10));
  }
});

test("deep-cuts draws films from the low-audience tail of the log-scaled distribution", () => {
  const films = variedFilms();
  const obscureIds = new Set(selectObscureFilms(films).map((film) => film.id));
  const questions = createQuestions(films, "deep-cuts");
  assert.equal(questions.length, 5);
  assert.ok(questions.every((question) => obscureIds.has(question.film.id)));
  assert.ok(questions.every((question) => ["mainstream", "arthouse", "world", "cinephile"].includes(question.mode)));
});
