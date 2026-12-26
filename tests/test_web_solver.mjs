import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const MM = require('../web/solver.js');

// 1. Scoring edge cases
assert.deepEqual(MM.scoreGuess([0, 1, 2, 3], [0, 1, 2, 3], 6), { black: 4, white: 0 });
assert.deepEqual(MM.scoreGuess([0, 1, 2, 3], [3, 2, 1, 0], 6), { black: 0, white: 4 });
assert.deepEqual(MM.scoreGuess([0, 0, 1, 1], [0, 1, 0, 2], 6), { black: 1, white: 2 });
assert.deepEqual(MM.scoreGuess([0, 0, 0, 1], [0, 0, 0, 0], 6), { black: 3, white: 0 });
assert.equal(MM.isValidFeedback(3, 1, 4), false);
assert.equal(MM.isValidFeedback(2, 2, 4), true);

// 2. Exhaustive Knuth 5-guess proof across ALL 1,296 classic Mastermind codes!
const allCodes = MM.generateAllCodes(MM.DEFAULT_CONFIG);
assert.equal(allCodes.length, 1296);

function benchmarkStrategy(strategy) {
  let maxTurns = 0;
  let totalTurns = 0;
  // Cache decision tree by feedback path so full 1,296 sweep completes in <1s
  const treeCache = new Map();

  for (const secret of allCodes) {
    const solver = new MM.Solver(MM.DEFAULT_CONFIG, strategy);
    let path = '';
    let turns = 0;

    while (!solver.isSolved()) {
      let guess = treeCache.get(path);
      if (!guess) {
        guess = solver.suggest(1).best.guess;
        treeCache.set(path, guess);
      }
      const fb = MM.scoreGuess(secret, guess, 6);
      solver.recordFeedback(guess, fb.black, fb.white);
      path += `${fb.black}${fb.white}|`;
      turns++;
      assert.ok(turns <= 7, `${strategy} exceeded 7 turns on ${secret}`);
    }

    if (turns > maxTurns) maxTurns = turns;
    totalTurns += turns;
  }

  return { maxTurns, avgTurns: totalTurns / allCodes.length };
}

const minimaxStats = benchmarkStrategy('minimax');
assert.ok(
  minimaxStats.maxTurns <= 5,
  `Knuth minimax should solve all 1,296 codes in <= 5 guesses, got ${minimaxStats.maxTurns}`
);

const expectedStats = benchmarkStrategy('expected');
assert.ok(
  expectedStats.avgTurns < minimaxStats.avgTurns,
  `Expected-size avg (${expectedStats.avgTurns.toFixed(3)}) should beat minimax avg (${minimaxStats.avgTurns.toFixed(3)})`
);

// 3. Undo & inconsistent feedback recovery
const s = new MM.Solver(MM.DEFAULT_CONFIG, 'minimax');
s.recordFeedback([0, 0, 0, 0], 4, 0);
s.recordFeedback([1, 1, 1, 1], 4, 0);
assert.equal(s.isInconsistent(), true);
s.undo();
assert.equal(s.isInconsistent(), false);
assert.equal(s.remainingCount, 1);

console.log(
  `JS Solver verified across all 1,296 codes: ` +
  `Minimax max=${minimaxStats.maxTurns} avg=${minimaxStats.avgTurns.toFixed(3)}, ` +
  `Expected-Size max=${expectedStats.maxTurns} avg=${expectedStats.avgTurns.toFixed(3)}`
);
