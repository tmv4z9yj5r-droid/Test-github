const SCORE_STRIDE_PAD = 1;

export const CLASSIC = {
  pegs: 4,
  colors: 6,
  duplicates: true,
};

export function codeCount(pegs, colors, duplicates) {
  if (duplicates) return colors ** pegs;
  if (pegs > colors) return 0;
  let n = 1;
  for (let i = 0; i < pegs; i++) n *= colors - i;
  return n;
}

export function indexToCode(index, pegs, colors, duplicates) {
  const code = new Uint8Array(pegs);
  if (duplicates) {
    let x = index;
    for (let p = pegs - 1; p >= 0; p--) {
      code[p] = x % colors;
      x = Math.floor(x / colors);
    }
    return code;
  }

  const used = new Uint8Array(colors);
  let remaining = index;
  for (let p = 0; p < pegs; p++) {
    const slots = colors - p;
    let skip = remaining % slots;
    remaining = Math.floor(remaining / slots);
    for (let c = 0; c < colors; c++) {
      if (used[c]) continue;
      if (skip === 0) {
        code[p] = c;
        used[c] = 1;
        break;
      }
      skip--;
    }
  }
  return code;
}

export function codeToIndex(code, pegs, colors, duplicates) {
  if (duplicates) {
    let index = 0;
    for (let p = 0; p < pegs; p++) index = index * colors + code[p];
    return index;
  }

  let index = 0;
  let multiplier = 1;
  const used = new Uint8Array(colors);
  for (let p = 0; p < pegs; p++) {
    let rank = 0;
    for (let c = 0; c < code[p]; c++) {
      if (!used[c]) rank++;
    }
    index += rank * multiplier;
    multiplier *= colors - p;
    used[code[p]] = 1;
  }
  return index;
}

export function allCodes(pegs, colors, duplicates) {
  const n = codeCount(pegs, colors, duplicates);
  const codes = new Array(n);
  for (let i = 0; i < n; i++) codes[i] = indexToCode(i, pegs, colors, duplicates);
  return codes;
}

const guessCountBuf = new Uint8Array(16);
const secretCountBuf = new Uint8Array(16);
const tableCache = new Map();
const sharedGuessCache = new Map();

export function packedScore(guess, secret, pegs, colors) {
  guessCountBuf.fill(0, 0, colors);
  secretCountBuf.fill(0, 0, colors);
  let black = 0;

  for (let i = 0; i < pegs; i++) {
    if (guess[i] === secret[i]) {
      black++;
    } else {
      guessCountBuf[guess[i]]++;
      secretCountBuf[secret[i]]++;
    }
  }

  let white = 0;
  for (let c = 0; c < colors; c++) {
    white += Math.min(guessCountBuf[c], secretCountBuf[c]);
  }
  return black * (pegs + SCORE_STRIDE_PAD) + white;
}

export function scoreGuess(guess, secret, pegs, colors) {
  return unpackScore(packedScore(guess, secret, pegs, colors), pegs);
}

export function packScore(black, white, pegs) {
  return black * (pegs + SCORE_STRIDE_PAD) + white;
}

export function unpackScore(packed, pegs) {
  const stride = pegs + SCORE_STRIDE_PAD;
  return { black: Math.floor(packed / stride), white: packed % stride };
}

export function isValidFeedback(black, white, pegs) {
  if (!Number.isInteger(black) || !Number.isInteger(white)) return false;
  if (black < 0 || white < 0) return false;
  if (black + white > pegs) return false;
  if (black === pegs - 1 && white === 1) return false;
  return true;
}

export function openingGuess(pegs, colors, duplicates) {
  const code = new Uint8Array(pegs);
  if (!duplicates) {
    for (let i = 0; i < pegs; i++) code[i] = i % colors;
    return code;
  }

  if (pegs === 4 && colors >= 2) {
    code[0] = 0;
    code[1] = 0;
    code[2] = 1;
    code[3] = 1;
    return code;
  }

  for (let i = 0; i < pegs; i++) {
    code[i] = Math.min(colors - 1, Math.floor(i / 2));
  }
  return code;
}

function codesEqual(a, b, pegs) {
  for (let i = 0; i < pegs; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export function createGame(options = {}) {
  const pegs = options.pegs ?? CLASSIC.pegs;
  const colors = options.colors ?? CLASSIC.colors;
  const duplicates = options.duplicates ?? CLASSIC.duplicates;
  const codes = allCodes(pegs, colors, duplicates);
  const n = codes.length;
  const useTable = n > 0 && n <= 4096;
  let scoreTable = null;
  const tableKey = `${pegs}|${colors}|${duplicates ? 1 : 0}`;

  if (useTable) {
    scoreTable = tableCache.get(tableKey);
    if (!scoreTable) {
      scoreTable = new Uint8Array(n * n);
      for (let g = 0; g < n; g++) {
        const guess = codes[g];
        const row = g * n;
        for (let s = 0; s < n; s++) {
          scoreTable[row + s] = packedScore(guess, codes[s], pegs, colors);
        }
      }
      tableCache.set(tableKey, scoreTable);
    }
  }

  const possible = new Uint8Array(n);
  possible.fill(1);
  let remaining = n;
  const history = [];
  const guessCache = sharedGuessCache;

  function remainingIndexes() {
    const list = [];
    for (let i = 0; i < n; i++) {
      if (possible[i]) list.push(i);
    }
    return list;
  }

  function remainingKey() {
    const parts = [tableKey];
    for (let i = 0; i < n; i++) {
      if (possible[i]) parts.push(i);
    }
    return parts.join(",");
  }

  function scoreAgainst(guessIndex, secretIndex) {
    if (scoreTable) return scoreTable[guessIndex * n + secretIndex];
    return packedScore(codes[guessIndex], codes[secretIndex], pegs, colors);
  }

  function scoreCodeAgainst(guess, secretIndex) {
    return packedScore(guess, codes[secretIndex], pegs, colors);
  }

  function candidateIndexes(possibleList) {
    if (n <= 1296) {
      const all = new Array(n);
      for (let i = 0; i < n; i++) all[i] = i;
      return all;
    }

    if (possibleList.length <= 80) {
      const all = new Array(n);
      for (let i = 0; i < n; i++) all[i] = i;
      return all;
    }

    const seen = new Set(possibleList);
    const extras = [];
    const step = Math.max(1, Math.floor(n / 400));
    for (let i = 0; i < n && extras.length < 400; i += step) {
      if (!seen.has(i)) extras.push(i);
    }
    return possibleList.concat(extras);
  }

  function evaluateGuess(guessIndex, possibleList, buckets) {
    buckets.fill(0);
    let worst = 0;
    let entropy = 0;
    for (let i = 0; i < possibleList.length; i++) {
      const packed = scoreAgainst(guessIndex, possibleList[i]);
      const next = ++buckets[packed];
      if (next > worst) worst = next;
    }
    const total = possibleList.length;
    for (let b = 0; b < buckets.length; b++) {
      const count = buckets[b];
      if (!count) continue;
      const p = count / total;
      entropy -= p * Math.log2(p);
    }
    return { worst, entropy };
  }

  function chooseGuess() {
    if (history.length === 0) {
      return {
        code: openingGuess(pegs, colors, duplicates),
        remaining,
        possible: true,
      };
    }

    if (remaining === 0) return null;
    if (remaining === 1) {
      const index = remainingIndexes()[0];
      return { code: codes[index], remaining, possible: true };
    }

    const key = remainingKey();
    if (guessCache.has(key)) return guessCache.get(key);

    const possibleList = remainingIndexes();
    const possibleSet = new Set(possibleList);
    const candidates = candidateIndexes(possibleList);
    const buckets = new Uint16Array((pegs + 1) * (pegs + 1));
    const useMinimax = n <= 1296;

    let bestIndex = possibleList[0];
    let bestWorst = Infinity;
    let bestEntropy = -1;
    let bestPossible = false;

    for (let c = 0; c < candidates.length; c++) {
      const guessIndex = candidates[c];
      const { worst, entropy } = evaluateGuess(guessIndex, possibleList, buckets);
      const isPossible = possibleSet.has(guessIndex);

      let better = false;
      if (useMinimax) {
        if (worst < bestWorst) better = true;
        else if (worst === bestWorst && isPossible && !bestPossible) better = true;
        else if (worst === bestWorst && isPossible === bestPossible && entropy > bestEntropy) better = true;
      } else if (entropy > bestEntropy + 1e-9) {
        better = true;
      } else if (Math.abs(entropy - bestEntropy) <= 1e-9 && isPossible && !bestPossible) {
        better = true;
      } else if (
        Math.abs(entropy - bestEntropy) <= 1e-9 &&
        isPossible === bestPossible &&
        worst < bestWorst
      ) {
        better = true;
      }

      if (better) {
        bestIndex = guessIndex;
        bestWorst = worst;
        bestEntropy = entropy;
        bestPossible = isPossible;
      }
    }

    const result = {
      code: codes[bestIndex],
      remaining,
      possible: bestPossible,
      worstCase: bestWorst,
    };
    guessCache.set(key, result);
    return result;
  }

  function applyFeedback(guess, black, white) {
    if (!isValidFeedback(black, white, pegs)) {
      return { ok: false, error: "Those peg counts cannot happen in Mastermind." };
    }

    const packed = packScore(black, white, pegs);
    const snapshot = possible.slice();
    let nextRemaining = 0;

    for (let i = 0; i < n; i++) {
      if (!possible[i]) continue;
      if (scoreCodeAgainst(guess, i) === packed) {
        nextRemaining++;
      } else {
        possible[i] = 0;
      }
    }

    if (nextRemaining === 0) {
      possible.set(snapshot);
      return {
        ok: false,
        error: "That feedback does not match any remaining code. Check the black and white pegs.",
      };
    }

    remaining = nextRemaining;
    history.push({
      guess: Uint8Array.from(guess),
      black,
      white,
      remaining,
    });

    const solved = black === pegs;
    return {
      ok: true,
      solved,
      remaining,
      next: solved ? null : chooseGuess(),
    };
  }

  function undo() {
    if (history.length === 0) return false;
    history.pop();
    possible.fill(1);
    remaining = n;
    for (const turn of history) {
      const packed = packScore(turn.black, turn.white, pegs);
      remaining = 0;
      for (let i = 0; i < n; i++) {
        if (!possible[i]) continue;
        if (scoreCodeAgainst(turn.guess, i) === packed) remaining++;
        else possible[i] = 0;
      }
    }
    return true;
  }

  function snapshot() {
    return {
      pegs,
      colors,
      duplicates,
      remaining,
      total: n,
      history: history.map((turn) => ({
        guess: Array.from(turn.guess),
        black: turn.black,
        white: turn.white,
        remaining: turn.remaining,
      })),
      remainingCodes: remaining <= 24 ? remainingIndexes().map((i) => Array.from(codes[i])) : [],
      next: chooseGuess(),
      solved: history.length > 0 && history[history.length - 1].black === pegs,
    };
  }

  return {
    pegs,
    colors,
    duplicates,
    codes,
    chooseGuess,
    applyFeedback,
    undo,
    snapshot,
    remainingIndexes,
    scoreGuess: (guess, secret) => scoreGuess(guess, secret, pegs, colors),
    codesEqual: (a, b) => codesEqual(a, b, pegs),
  };
}

export function solveSecret(secret, options = {}) {
  const game = createGame(options);
  const pegs = game.pegs;
  const turns = [];
  for (let i = 0; i < 12; i++) {
    const next = game.chooseGuess();
    if (!next) break;
    const { black, white } = game.scoreGuess(next.code, secret);
    const result = game.applyFeedback(next.code, black, white);
    turns.push({ guess: Array.from(next.code), black, white, remaining: result.remaining });
    if (result.solved) return { solved: true, guesses: turns.length, turns };
  }
  return { solved: false, guesses: turns.length, turns };
}
