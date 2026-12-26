(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MastermindSolver = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const PALETTE = [
    { id: 0, code: 'R', name: 'Red', hex: '#E5484D', dark: '#B3262B', text: '#FFFFFF' },
    { id: 1, code: 'G', name: 'Green', hex: '#30A46C', dark: '#1D7348', text: '#FFFFFF' },
    { id: 2, code: 'B', name: 'Blue', hex: '#3B82F6', dark: '#1D58B8', text: '#FFFFFF' },
    { id: 3, code: 'Y', name: 'Yellow', hex: '#F5C438', dark: '#B8890D', text: '#1C1917' },
    { id: 4, code: 'O', name: 'Orange', hex: '#F76B15', dark: '#BD4B05', text: '#FFFFFF' },
    { id: 5, code: 'P', name: 'Purple', hex: '#9E5CF6', dark: '#6E2FD1', text: '#FFFFFF' },
    { id: 6, code: 'C', name: 'Cyan', hex: '#14B8A6', dark: '#0B7D70', text: '#FFFFFF' },
    { id: 7, code: 'W', name: 'White', hex: '#F1F5F9', dark: '#CBD5E1', text: '#1E293B' },
  ];

  const DEFAULT_CONFIG = {
    codeLength: 4,
    numColors: 6,
    allowDuplicates: true,
    maxGuesses: 10,
  };

  function validateConfig(config) {
    const merged = Object.assign({}, DEFAULT_CONFIG, config || {});
    const codeLength = Number(merged.codeLength);
    const numColors = Number(merged.numColors);
    const allowDuplicates = Boolean(merged.allowDuplicates);
    const maxGuesses = Number(merged.maxGuesses);

    if (!Number.isInteger(codeLength) || codeLength < 2 || codeLength > 5) {
      throw new Error('codeLength must be an integer between 2 and 5.');
    }
    if (!Number.isInteger(numColors) || numColors < 2 || numColors > PALETTE.length) {
      throw new Error('numColors must be an integer between 2 and ' + PALETTE.length + '.');
    }
    if (!allowDuplicates && codeLength > numColors) {
      throw new Error('codeLength cannot exceed numColors when duplicates are disabled.');
    }
    if (!Number.isInteger(maxGuesses) || maxGuesses < 1 || maxGuesses > 30) {
      throw new Error('maxGuesses must be an integer between 1 and 30.');
    }

    return { codeLength, numColors, allowDuplicates, maxGuesses };
  }

  function scoreKey(secret, guess, numColors, stride, sCounts, gCounts) {
    const len = secret.length;
    let black = 0;

    for (let c = 0; c < numColors; c++) {
      sCounts[c] = 0;
      gCounts[c] = 0;
    }

    for (let i = 0; i < len; i++) {
      const s = secret[i];
      const g = guess[i];
      if (s === g) {
        black++;
      } else {
        sCounts[s]++;
        gCounts[g]++;
      }
    }

    let white = 0;
    for (let c = 0; c < numColors; c++) {
      const sc = sCounts[c];
      const gc = gCounts[c];
      white += sc < gc ? sc : gc;
    }

    return black * stride + white;
  }

  function scoreGuess(secret, guess, numColors) {
    if (secret.length !== guess.length) {
      throw new Error('Secret and guess must have the same length.');
    }
    const colors = numColors || PALETTE.length;
    const sCounts = new Int8Array(colors);
    const gCounts = new Int8Array(colors);
    const stride = secret.length + 1;
    const key = scoreKey(secret, guess, colors, stride, sCounts, gCounts);
    const black = Math.floor(key / stride);
    const white = key % stride;
    return { black, white };
  }

  function isValidFeedback(black, white, codeLength) {
    if (!Number.isInteger(black) || !Number.isInteger(white)) return false;
    if (black < 0 || white < 0) return false;
    if (black + white > codeLength) return false;
    // Impossible to have L-1 exact matches and 1 misplaced match.
    if (black === codeLength - 1 && white === 1) return false;
    return true;
  }

  function generateAllCodes(config) {
    const cfg = validateConfig(config);
    const { codeLength, numColors, allowDuplicates } = cfg;
    const results = [];
    const current = new Array(codeLength);
    const used = new Uint8Array(numColors);

    function backtrack(depth) {
      if (depth === codeLength) {
        results.push(current.slice());
        return;
      }
      for (let c = 0; c < numColors; c++) {
        if (!allowDuplicates && used[c]) continue;
        current[depth] = c;
        used[c] = 1;
        backtrack(depth + 1);
        used[c] = 0;
      }
    }

    backtrack(0);
    return results;
  }

  function generateSecret(config, rng) {
    const cfg = validateConfig(config);
    const rand = typeof rng === 'function' ? rng : Math.random;
    const { codeLength, numColors, allowDuplicates } = cfg;

    if (allowDuplicates) {
      const secret = [];
      for (let i = 0; i < codeLength; i++) {
        secret.push(Math.floor(rand() * numColors));
      }
      return secret;
    }

    const pool = [];
    for (let c = 0; c < numColors; c++) pool.push(c);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    return pool.slice(0, codeLength);
  }

  function canonicalOpeningCodes(config) {
    const { codeLength, numColors, allowDuplicates } = config;
    if (!allowDuplicates) {
      const code = [];
      for (let i = 0; i < codeLength; i++) code.push(i);
      return [code];
    }

    const partitions = [];
    function buildPartitions(remaining, maxPart, parts) {
      if (remaining === 0) {
        partitions.push(parts.slice());
        return;
      }
      if (parts.length >= numColors) return;
      const limit = Math.min(remaining, maxPart);
      for (let p = limit; p >= 1; p--) {
        parts.push(p);
        buildPartitions(remaining - p, p, parts);
        parts.pop();
      }
    }

    buildPartitions(codeLength, codeLength, []);
    return partitions.map(function (parts) {
      const code = [];
      for (let color = 0; color < parts.length; color++) {
        for (let k = 0; k < parts[color]; k++) {
          code.push(color);
        }
      }
      return code;
    });
  }

  function codeToKey(code) {
    return code.join(',');
  }

  function formatCodeLetters(code) {
    return code.map(function (c) { return PALETTE[c].code; }).join(' ');
  }

  function formatCodeNames(code) {
    return code.map(function (c) { return PALETTE[c].name; }).join(', ');
  }

  class Solver {
    constructor(config, strategy) {
      this.config = validateConfig(config);
      this.strategy = strategy === 'expected' ? 'expected' : 'minimax';
      this.allCodes = generateAllCodes(this.config);
      this.candidates = this.allCodes.slice();
      this.history = [];
      this._snapshots = [];
    }

    setStrategy(strategy) {
      this.strategy = strategy === 'expected' ? 'expected' : 'minimax';
    }

    reset() {
      this.candidates = this.allCodes.slice();
      this.history = [];
      this._snapshots = [];
    }

    get remainingCount() {
      return this.candidates.length;
    }

    isSolved() {
      return this.history.length > 0 &&
        this.history[this.history.length - 1].feedback.black === this.config.codeLength;
    }

    isInconsistent() {
      return this.candidates.length === 0;
    }

    recordFeedback(guess, black, white) {
      const len = this.config.codeLength;
      if (!Array.isArray(guess) || guess.length !== len) {
        throw new Error('Guess must have length ' + len + '.');
      }
      if (!isValidFeedback(black, white, len)) {
        throw new Error('Invalid feedback (' + black + ' black, ' + white + ' white).');
      }

      const guessCopy = guess.slice();
      this._snapshots.push(this.candidates);

      const stride = len + 1;
      const targetKey = black * stride + white;
      const sCounts = new Int8Array(this.config.numColors);
      const gCounts = new Int8Array(this.config.numColors);
      const next = [];

      for (let i = 0; i < this.candidates.length; i++) {
        const cand = this.candidates[i];
        if (scoreKey(cand, guessCopy, this.config.numColors, stride, sCounts, gCounts) === targetKey) {
          next.push(cand);
        }
      }

      this.candidates = next;
      this.history.push({
        guess: guessCopy,
        feedback: { black, white },
        remainingAfter: next.length,
      });

      return next.length;
    }

    undo() {
      if (this.history.length === 0) return null;
      this.candidates = this._snapshots.pop();
      return this.history.pop();
    }

    suggest(topK) {
      const k = Math.max(1, topK || 3);
      const n = this.candidates.length;

      if (n === 0) {
        return { best: null, alternatives: [], totalCandidates: 0 };
      }

      if (n === 1) {
        const only = {
          guess: this.candidates[0].slice(),
          worstCase: 1,
          expectedRemaining: 1,
          inCandidates: true,
        };
        return { best: only, alternatives: [only], totalCandidates: 1 };
      }

      if (n === 2) {
        const items = this.candidates.map(function (c) {
          return {
            guess: c.slice(),
            worstCase: 1,
            expectedRemaining: 1,
            inCandidates: true,
          };
        });
        return { best: items[0], alternatives: items.slice(0, k), totalCandidates: 2 };
      }

      const { codeLength, numColors } = this.config;
      const stride = codeLength + 1;
      const maxKey = codeLength * stride + codeLength + 1;
      const buckets = new Int32Array(maxKey);
      const sCounts = new Int8Array(numColors);
      const gCounts = new Int8Array(numColors);

      const candidateKeys = new Set();
      for (let i = 0; i < n; i++) {
        candidateKeys.add(codeToKey(this.candidates[i]));
      }

      let pool;
      if (n === this.allCodes.length) {
        pool = canonicalOpeningCodes(this.config);
      } else if (this.allCodes.length * n <= 2500000) {
        pool = this.allCodes;
      } else {
        // Keep response snappy for very large custom boards (e.g. 5 pegs x 8 colors).
        const maxPool = Math.max(500, Math.floor(2500000 / n));
        if (n <= maxPool) {
          pool = this.candidates;
        } else {
          const step = Math.max(1, Math.floor(n / maxPool));
          pool = [];
          for (let i = 0; i < n && pool.length < maxPool; i += step) {
            pool.push(this.candidates[i]);
          }
        }
      }

      const strategy = this.strategy;
      const top = [];

      function isBetter(a, b) {
        if (strategy === 'minimax') {
          if (a.worstCase !== b.worstCase) return a.worstCase < b.worstCase;
          if (a.inCandidates !== b.inCandidates) return a.inCandidates;
          if (Math.abs(a.expectedRemaining - b.expectedRemaining) > 1e-9) {
            return a.expectedRemaining < b.expectedRemaining;
          }
          return false;
        } else {
          if (Math.abs(a.expectedRemaining - b.expectedRemaining) > 1e-9) {
            return a.expectedRemaining < b.expectedRemaining;
          }
          if (a.inCandidates !== b.inCandidates) return a.inCandidates;
          if (a.worstCase !== b.worstCase) return a.worstCase < b.worstCase;
          return false;
        }
      }

      function insertTop(entry) {
        if (top.length < k || isBetter(entry, top[top.length - 1])) {
          let pos = top.length;
          while (pos > 0 && isBetter(entry, top[pos - 1])) {
            pos--;
          }
          top.splice(pos, 0, entry);
          if (top.length > k) top.pop();
        }
      }

      const usedKeys = [];
      for (let p = 0; p < pool.length; p++) {
        const guess = pool[p];
        usedKeys.length = 0;

        for (let i = 0; i < n; i++) {
          const key = scoreKey(this.candidates[i], guess, numColors, stride, sCounts, gCounts);
          if (buckets[key] === 0) usedKeys.push(key);
          buckets[key]++;
        }

        let worstCase = 0;
        let sumSq = 0;
        for (let u = 0; u < usedKeys.length; u++) {
          const key = usedKeys[u];
          const count = buckets[key];
          buckets[key] = 0;
          if (count > worstCase) worstCase = count;
          sumSq += count * count;
        }

        const expectedRemaining = sumSq / n;
        const inCandidates = candidateKeys.has(codeToKey(guess));

        insertTop({
          guess: guess.slice(),
          worstCase,
          expectedRemaining,
          inCandidates,
        });
      }

      return {
        best: top[0] || null,
        alternatives: top,
        totalCandidates: n,
      };
    }
  }

  return {
    PALETTE,
    DEFAULT_CONFIG,
    validateConfig,
    scoreGuess,
    isValidFeedback,
    generateAllCodes,
    generateSecret,
    canonicalOpeningCodes,
    formatCodeLetters,
    formatCodeNames,
    Solver,
  };
}));
