import { createGame, isValidFeedback } from "./solver.js";

const COLORS = [
  { name: "Red", hex: "#e23d3d", label: "R", light: true },
  { name: "Yellow", hex: "#f0c419", label: "Y", light: false },
  { name: "Green", hex: "#2fbf71", label: "G", light: false },
  { name: "Blue", hex: "#3b82f6", label: "B", light: true },
  { name: "White", hex: "#f4efe6", label: "W", light: false },
  { name: "Black", hex: "#2a2420", label: "K", light: true },
  { name: "Orange", hex: "#f08a24", label: "O", light: false },
  { name: "Purple", hex: "#9b6bff", label: "P", light: true },
];

const els = {
  turnLabel: document.getElementById("turn-label"),
  guessHeading: document.getElementById("guess-heading"),
  remainLabel: document.getElementById("remain-label"),
  suggested: document.getElementById("suggested-guess"),
  hint: document.getElementById("guess-hint"),
  feedbackBox: document.getElementById("feedback-box"),
  blackCount: document.getElementById("black-count"),
  whiteCount: document.getElementById("white-count"),
  error: document.getElementById("error"),
  submit: document.getElementById("submit-feedback"),
  undo: document.getElementById("undo"),
  solved: document.getElementById("solved"),
  solvedTitle: document.getElementById("solved-title"),
  solvedCopy: document.getElementById("solved-copy"),
  playAgain: document.getElementById("play-again"),
  reset: document.getElementById("reset"),
  history: document.getElementById("history"),
  historyEmpty: document.getElementById("history-empty"),
  candidates: document.getElementById("candidates"),
  setup: document.getElementById("setup"),
  pegs: document.getElementById("pegs"),
  colors: document.getElementById("colors"),
  duplicates: document.getElementById("duplicates"),
  legend: document.getElementById("legend"),
};

const state = {
  pegs: 4,
  colors: 6,
  duplicates: true,
  game: null,
  currentGuess: null,
  black: 0,
  white: 0,
};

function formatCount(n) {
  return n.toLocaleString("en-US");
}

function colorMeta(index) {
  return COLORS[index];
}

function pegFace(index, mini = false) {
  const meta = colorMeta(index);
  const el = document.createElement("span");
  el.className = mini ? "mini" : "peg-face";
  el.style.background = meta.hex;
  el.title = meta.name;
  if (!mini) {
    el.textContent = meta.label;
    if (meta.light) el.classList.add("light-label");
    if (meta.name === "White") el.style.boxShadow = "inset 0 0 0 1px rgba(0,0,0,0.18), inset 0 -8px 12px rgba(0,0,0,0.12), inset 0 8px 10px rgba(255,255,255,0.4), 0 8px 16px rgba(0,0,0,0.28)";
    if (meta.name === "Black") el.style.boxShadow = "inset 0 0 0 1px rgba(255,255,255,0.28), inset 0 -8px 12px rgba(0,0,0,0.45), inset 0 8px 10px rgba(255,255,255,0.12), 0 8px 16px rgba(0,0,0,0.28)";
  }
  return el;
}

function renderLegend() {
  els.legend.replaceChildren();
  for (let i = 0; i < state.colors; i++) {
    const item = document.createElement("li");
    item.append(pegFace(i, true), document.createTextNode(`${i + 1} · ${colorMeta(i).name}`));
    els.legend.append(item);
  }
}

function renderSuggested(code) {
  els.suggested.replaceChildren();
  for (const value of code) els.suggested.append(pegFace(value));
}

function renderHistory(history) {
  els.history.replaceChildren();
  els.historyEmpty.hidden = history.length > 0;
  history.forEach((turn, index) => {
    const li = document.createElement("li");
    const left = document.createElement("div");
    left.className = "mini-row";
    const num = document.createElement("span");
    num.textContent = `${index + 1}`;
    num.style.color = "var(--muted)";
    num.style.minWidth = "1.2rem";
    left.append(num);
    for (const value of turn.guess) left.append(pegFace(value, true));

    const right = document.createElement("div");
    right.className = "score-pegs";
    for (let i = 0; i < turn.black; i++) {
      const peg = document.createElement("span");
      peg.className = "mini score-black";
      peg.title = "Black";
      right.append(peg);
    }
    for (let i = 0; i < turn.white; i++) {
      const peg = document.createElement("span");
      peg.className = "mini score-white";
      peg.title = "White";
      right.append(peg);
    }
    const label = document.createElement("span");
    label.className = "score-label";
    label.textContent = `${turn.black} black, ${turn.white} white`;
    right.append(label);
    li.append(left, right);
    els.history.append(li);
  });
}

function renderCandidates(snapshot) {
  els.candidates.replaceChildren();
  if (snapshot.solved) {
    els.candidates.textContent = "The secret is the last guess.";
    return;
  }
  if (snapshot.remaining > 24) {
    els.candidates.textContent = `${formatCount(snapshot.remaining)} codes still fit every score so far.`;
    return;
  }
  for (const code of snapshot.remainingCodes) {
    const row = document.createElement("div");
    row.className = "mini-row";
    for (const value of code) row.append(pegFace(value, true));
    els.candidates.append(row);
  }
}

function setError(message) {
  els.error.hidden = !message;
  els.error.textContent = message || "";
}

function clampScores() {
  const pegs = state.pegs;
  if (state.black > pegs) state.black = pegs;
  if (state.white > pegs) state.white = pegs;
  if (state.black + state.white > pegs) {
    if (state.lastChanged === "black") state.white = pegs - state.black;
    else state.black = pegs - state.white;
  }
  if (state.black < 0) state.black = 0;
  if (state.white < 0) state.white = 0;
  els.blackCount.textContent = String(state.black);
  els.whiteCount.textContent = String(state.white);
}

function render() {
  const snapshot = state.game.snapshot();
  const guessNumber = snapshot.history.length + 1;
  els.remainLabel.textContent = `${formatCount(snapshot.remaining)} code${snapshot.remaining === 1 ? "" : "s"} left`;
  els.undo.disabled = snapshot.history.length === 0;
  renderHistory(snapshot.history);
  renderCandidates(snapshot);
  renderLegend();

  if (snapshot.solved) {
    const last = snapshot.history[snapshot.history.length - 1];
    els.feedbackBox.hidden = true;
    els.solved.hidden = false;
    els.turnLabel.textContent = `Solved in ${snapshot.history.length}`;
    els.guessHeading.textContent = "The secret code";
    els.suggested.replaceChildren();
    for (const value of last.guess) els.suggested.append(pegFace(value));
    els.hint.textContent = "That last row is the secret code.";
    els.solvedTitle.textContent = snapshot.history.length <= 5 ? "Clean win" : "Code cracked";
    els.solvedCopy.textContent = `The solver finished in ${snapshot.history.length} guess${snapshot.history.length === 1 ? "" : "es"}. Start another game when your friend sets a new code.`;
    return;
  }

  els.feedbackBox.hidden = false;
  els.solved.hidden = true;
  state.currentGuess = snapshot.next.code;
  els.turnLabel.textContent = `Guess ${guessNumber}`;
  els.guessHeading.textContent = "Play this code";
  renderSuggested(state.currentGuess);

  if (snapshot.history.length === 0) {
    els.hint.textContent =
      state.pegs === 4 && state.duplicates
        ? "Classic opening: two pairs. Play this on the board, then enter the black and white pegs."
        : "Play this opening guess, then enter the black and white pegs your friend gives you.";
  } else if (snapshot.remaining === 1) {
    els.hint.textContent = "Only one code still fits. Play it and collect the win.";
  } else if (snapshot.next.possible === false) {
    els.hint.textContent = "This probe is not a remaining candidate. It is chosen to split the leftover codes faster.";
  } else {
    els.hint.textContent = "Play this guess, then enter the score. Black means right color and spot; white means right color, wrong spot.";
  }
}

function startGame() {
  state.game = createGame({
    pegs: state.pegs,
    colors: state.colors,
    duplicates: state.duplicates,
  });
  state.black = 0;
  state.white = 0;
  state.lastChanged = "black";
  clampScores();
  setError("");
  render();
}

document.querySelectorAll(".step").forEach((button) => {
  button.addEventListener("click", () => {
    const key = button.dataset.score;
    const delta = Number(button.dataset.delta);
    state[key] += delta;
    state.lastChanged = key;
    clampScores();
    setError("");
  });
});

els.submit.addEventListener("click", () => {
  if (!isValidFeedback(state.black, state.white, state.pegs)) {
    setError("Those peg counts cannot happen. If every hole is almost right, you cannot also have a white peg.");
    return;
  }
  const result = state.game.applyFeedback(state.currentGuess, state.black, state.white);
  if (!result.ok) {
    setError(result.error);
    return;
  }
  state.black = 0;
  state.white = 0;
  clampScores();
  setError("");
  render();
});

els.undo.addEventListener("click", () => {
  state.game.undo();
  state.black = 0;
  state.white = 0;
  clampScores();
  setError("");
  render();
});

els.reset.addEventListener("click", startGame);
els.playAgain.addEventListener("click", startGame);

els.setup.addEventListener("submit", (event) => {
  event.preventDefault();
  const pegs = Number(els.pegs.value);
  const colors = Number(els.colors.value);
  const duplicates = els.duplicates.checked;
  if (!duplicates && pegs > colors) {
    setError("Without repeats, you need at least as many colors as holes.");
    return;
  }
  state.pegs = pegs;
  state.colors = colors;
  state.duplicates = duplicates;
  startGame();
});

startGame();
