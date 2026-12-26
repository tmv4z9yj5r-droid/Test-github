import test from "node:test";
import assert from "node:assert/strict";
import {
  allCodes,
  codeCount,
  codeToIndex,
  createGame,
  indexToCode,
  isValidFeedback,
  openingGuess,
  scoreGuess,
  solveSecret,
} from "../src/solver.js";

test("classic code space is 1296", () => {
  assert.equal(codeCount(4, 6, true), 1296);
  assert.equal(allCodes(4, 6, true).length, 1296);
});

test("no-duplicate encoding is a bijection", () => {
  const pegs = 4;
  const colors = 6;
  const n = codeCount(pegs, colors, false);
  assert.equal(n, 360);
  const seen = new Set();
  for (let i = 0; i < n; i++) {
    const code = indexToCode(i, pegs, colors, false);
    assert.equal(new Set(code).size, pegs);
    assert.equal(codeToIndex(code, pegs, colors, false), i);
    seen.add(Array.from(code).join(""));
  }
  assert.equal(seen.size, n);
});

test("duplicate encoding is a bijection", () => {
  for (let i = 0; i < 1296; i++) {
    const code = indexToCode(i, 4, 6, true);
    assert.equal(codeToIndex(code, 4, 6, true), i);
  }
});

test("scores black and white pegs, including duplicates", () => {
  const colors = 6;
  const pegs = 4;
  assert.deepEqual(scoreGuess([0, 1, 2, 3], [0, 1, 2, 3], pegs, colors), { black: 4, white: 0 });
  assert.deepEqual(scoreGuess([0, 0, 1, 1], [0, 1, 0, 1], pegs, colors), { black: 2, white: 2 });
  assert.deepEqual(scoreGuess([0, 0, 0, 0], [1, 1, 1, 1], pegs, colors), { black: 0, white: 0 });
  assert.deepEqual(scoreGuess([0, 0, 1, 2], [0, 0, 2, 3], pegs, colors), { black: 2, white: 1 });
  assert.deepEqual(scoreGuess([0, 0, 0, 0], [0, 1, 1, 1], pegs, colors), { black: 1, white: 0 });
  assert.deepEqual(scoreGuess([0, 1, 2, 3], [3, 2, 1, 0], pegs, colors), { black: 0, white: 4 });
  assert.deepEqual(scoreGuess([0, 0, 1, 1], [1, 1, 0, 0], pegs, colors), { black: 0, white: 4 });
});

test("rejects impossible feedback", () => {
  assert.equal(isValidFeedback(4, 0, 4), true);
  assert.equal(isValidFeedback(3, 1, 4), false);
  assert.equal(isValidFeedback(2, 3, 4), false);
  assert.equal(isValidFeedback(-1, 0, 4), false);
});

test("opening guess is Knuth AABB", () => {
  assert.deepEqual(Array.from(openingGuess(4, 6, true)), [0, 0, 1, 1]);
});

test("inconsistent friend feedback is rejected without changing state", () => {
  const game = createGame();
  const first = game.chooseGuess();
  const bad = game.applyFeedback(first.code, 4, 0);
  // AABB cannot be the secret if the secret is 2222, but 4 black is possible for AABB itself.
  assert.equal(bad.ok, true);
  game.undo();

  const result = game.applyFeedback(first.code, 3, 1);
  assert.equal(result.ok, false);
  assert.equal(game.snapshot().remaining, 1296);
  assert.equal(game.snapshot().history.length, 0);
});

test("solver finds a known secret", () => {
  const secret = Uint8Array.from([5, 2, 0, 4]);
  const result = solveSecret(secret);
  assert.equal(result.solved, true);
  assert.ok(result.guesses <= 5);
  const last = result.turns[result.turns.length - 1];
  assert.deepEqual(last.guess, [5, 2, 0, 4]);
  assert.equal(last.black, 4);
});

test("Knuth solver cracks every classic code in at most 5 guesses", () => {
  const codes = allCodes(4, 6, true);
  let worst = 0;
  for (const secret of codes) {
    const result = solveSecret(secret);
    assert.equal(result.solved, true, `failed to solve ${Array.from(secret)}`);
    if (result.guesses > worst) worst = result.guesses;
    assert.ok(result.guesses <= 5, `took ${result.guesses} for ${Array.from(secret)}`);
  }
  assert.equal(worst, 5);
});

test("no-duplicate games stay solvable", () => {
  const codes = allCodes(4, 6, false);
  for (let i = 0; i < codes.length; i += 17) {
    const result = solveSecret(codes[i], { duplicates: false });
    assert.equal(result.solved, true);
    assert.ok(result.guesses <= 6);
  }
});
