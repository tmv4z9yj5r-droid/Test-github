const test = require('node:test');
const assert = require('node:assert/strict');
const Solver = require('../public/solver');

const standard = { slots: 4, colors: [0, 1, 2, 3, 4, 5], repeats: true };

// Independent scoring for the simulated opponent: count color overlap first.
function feedback(guess, secret) {
  const count = (pegs, color) => pegs.filter(peg => peg === color).length;
  let total = 0;
  for (const color of new Set(guess)) {
    total += Math.min(count(guess, color), count(secret, color));
  }
  const exact = guess.filter((peg, i) => secret[i] === peg).length;
  return { guess, exact, misplaced: total - exact };
}

function playAll(solver, limit) {
  function play(remaining, turn) {
    assert.ok(turn <= limit, `Exceeded ${limit} guesses for ${remaining[0]}`);
    const guess = solver.suggest(remaining);
    const groups = new Map();
    for (const secret of remaining) {
      const row = feedback(guess, secret);
      const key = row.exact * 10 + row.misplaced;
      if (!groups.has(key)) groups.set(key, { row, secrets: [] });
      groups.get(key).secrets.push(secret);
    }
    for (const { row, secrets } of groups.values()) {
      const next = solver.filter(remaining, row);
      assert.deepEqual(next, secrets);
      if (row.exact !== guess.length) play(next, turn + 1);
    }
  }
  play(solver.codes, 1);
}

test('all 1,296 standard secrets solve in at most five guesses', () => {
  const solver = new Solver(standard);
  assert.equal(solver.codes.length, 1296);
  playAll(solver, 5);
});

test('no repeats with a custom palette', () => {
  const solver = new Solver({ slots: 3, colors: [1, 5, 6, 7], repeats: false });
  assert.equal(solver.codes.length, 24);
  for (const code of solver.codes) assert.equal(new Set(code).size, 3);
  playAll(solver, 5);
});

test('impossible feedback and contradictions return no codes', () => {
  const solver = new Solver(standard);
  const guess = [5, 5, 5, 5];
  const row = { guess, exact: 0, misplaced: 0 };
  const remaining = solver.filter(solver.codes, row);
  assert.equal(remaining.length, 625);
  assert.deepEqual(solver.filter(remaining, { ...row, exact: 1 }), []);
  assert.deepEqual(solver.filter(solver.codes, { ...row, misplaced: 1 }), []);
});

test('largest board keeps the secret and makes progress with sampled guesses', () => {
  const solver = new Solver({ slots: 5, colors: [...standard.colors, 6, 7], repeats: true });
  const secret = [7, 6, 5, 7, 6];
  let remaining = solver.codes;
  assert.equal(remaining.length, 32768);
  for (let turn = 1; turn <= 12; turn++) {
    const guess = solver.suggest(remaining);
    const row = feedback(guess, secret);
    if (row.exact === 5) return;
    const next = solver.filter(remaining, row);
    assert.ok(next.length < remaining.length);
    assert.ok(next.some(code => code.every((value, i) => value === secret[i])));
    remaining = next;
  }
  assert.fail('Did not solve large board');
});
