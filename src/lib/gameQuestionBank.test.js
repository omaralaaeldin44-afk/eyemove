import assert from "node:assert/strict";
import test from "node:test";
import {
  createImageQuestionRound,
  IMAGE_QUESTION_BANK,
} from "./gameQuestionBank.js";

test("contains at least 200 unique image questions", () => {
  assert.ok(IMAGE_QUESTION_BANK.length >= 200);
  assert.equal(new Set(IMAGE_QUESTION_BANK.map((item) => item.id)).size, IMAGE_QUESTION_BANK.length);
  assert.equal(new Set(IMAGE_QUESTION_BANK.map((item) => item.label)).size, IMAGE_QUESTION_BANK.length);
});

test("creates non-repeating rounds with four distinct choices at every difficulty", () => {
  for (const difficulty of ["easy", "medium", "advanced"]) {
    const round = createImageQuestionRound({ difficulty, count: "all" });
    assert.equal(round.length, IMAGE_QUESTION_BANK.length);
    assert.equal(new Set(round.map((question) => question.id)).size, round.length);
    for (const question of round) {
      assert.equal(question.options.length, 4);
      assert.equal(new Set(question.options).size, 4);
      assert.ok(question.options.includes(question.answer));
    }
  }
});

test("honors the selected question count and selects the entire bank", () => {
  assert.equal(createImageQuestionRound({ count: 10 }).length, 10);
  assert.equal(createImageQuestionRound({ count: 100 }).length, 100);
  assert.equal(createImageQuestionRound({ count: "all" }).length, IMAGE_QUESTION_BANK.length);
});
