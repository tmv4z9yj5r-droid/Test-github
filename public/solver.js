class Solver {
  constructor({ slots, colors, repeats }) {
    this.codes = [];
    const extend = (prefix) => {
      if (prefix.length === slots) {
        this.codes.push(prefix);
        return;
      }
      for (const color of colors) {
        if (repeats || !prefix.includes(color)) extend([...prefix, color]);
      }
    };
    extend([]);

    // The classic opening is AABB. Use distinct colors when repeats are off.
    this.opening = repeats
      ? [0, 0, 1, 1, 2].slice(0, slots).map(i => colors[i])
      : colors.slice(0, slots);
  }

  // Pack the two counts into one bucket index. A bit per position prevents
  // duplicate colors from consuming the same secret peg more than once.
  static score(guess, secret) {
    let used = 0;
    let score = 0;
    for (let i = 0; i < guess.length; i++) {
      if (guess[i] === secret[i]) {
        used |= 1 << i;
        score += 10;
      }
    }
    for (let i = 0; i < guess.length; i++) {
      if (guess[i] === secret[i]) continue;
      for (let j = 0; j < secret.length; j++) {
        if (!(used & (1 << j)) && guess[i] === secret[j]) {
          used |= 1 << j;
          score++;
          break;
        }
      }
    }
    return score;
  }

  filter(remaining, { guess, exact, misplaced }) {
    const target = exact * 10 + misplaced;
    return remaining.filter(code => Solver.score(guess, code) === target);
  }

  suggest(remaining) {
    if (remaining.length <= 2) return remaining[0];
    if (remaining.length === this.codes.length) return this.opening;

    // Knuth minimax: minimize the largest set left by any feedback, trying
    // possible answers first so they win ties. Larger boards sample probes,
    // never secrets: filtering and the remaining count stay exact.
    const limit = Math.floor(2_000_000 / remaining.length);
    let probes = remaining;
    if (this.codes.length <= limit) {
      probes = new Set([...remaining, ...this.codes]);
    } else if (remaining.length > limit) {
      probes = Array.from({ length: limit }, (_, i) =>
        remaining[Math.floor(i * remaining.length / limit)]);
    }
    const buckets = new Uint16Array(51);
    let bestSize = Infinity;
    let best;
    for (const guess of probes) {
      buckets.fill(0);
      let worst = 0;
      for (const secret of remaining) {
        const size = ++buckets[Solver.score(guess, secret)];
        if (size > worst) worst = size;
        if (worst >= bestSize) break;
      }
      if (worst < bestSize) {
        best = guess;
        bestSize = worst;
        if (worst === 1) break;
      }
    }
    return best;
  }
}

if (typeof module !== 'undefined') module.exports = Solver;
