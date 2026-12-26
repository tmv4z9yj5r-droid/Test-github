# Mastermind Game & Optimal Solver

An interactive Mastermind board and optimal solver — playable both as a **web app** and in the **terminal** — built for playing with friends.

## Features

- **Guesser / Solver Assistant** — Play against a friend's secret code. Suggests optimal moves using **Knuth's Minimax** (guarantees breaking any classic 4-peg, 6-color code in **5 guesses or fewer**) or **Expected-Size Reduction** (averages ~4.39 guesses). Supports custom guesses, one-click Copy Guess, Undo, top alternatives, and inconsistent-feedback detection.
- **Code-Setter (Play vs Computer)** — Generates a secret code and scores guesses with black/white pegs, plus optional on-demand solver hints.
- **Pass & Play (Friend vs Friend)** — Set a hidden secret on one device for a friend to break with automatic scoring, or generate a **Share Challenge Link** in the web app to text/message to a friend remotely.
- **Customizable Rules** — 3–5 pegs, 4–8 colors, duplicates on/off, and 8–12 max guesses.

## How to Run

### Option 1: Interactive Web App (Recommended)

Serve the `web/` folder locally and open it in your browser:

```bash
python3 -m http.server 8000 --directory web --bind 127.0.0.1
```

Then open [http://127.0.0.1:8000](http://127.0.0.1:8000) in any browser (or open `web/index.html` directly).

### Option 2: Interactive Terminal UI

```bash
python3 play.py
```

Or launch directly into a specific mode:

```bash
# Jump straight into the Solver Assistant (Guesser mode)
python3 play.py --mode guesser --strategy minimax

# Play against the computer (Code-Setter mode)
python3 play.py --mode setter

# Two-player hidden-secret mode on one terminal
python3 play.py --mode passplay

# Also works as a Python module
python3 -m mastermind
```

## How to Play Together with Friends

1. **On a Call, Physical Board, or Text (Guesser / Solver mode):**
   - Your friend sets a secret code on their side.
   - Read out (or click **Copy Guess**) the solver's recommended move.
   - Your friend replies with **Black pegs** (right color, exact position) and **White pegs** (right color, wrong position).
   - Tap those counts in the app to get the optimal next move.
2. **Same Screen (Pass & Play mode):**
   - Player 1 picks a secret and locks it (or enters it masked in the terminal), then hands over the device.
   - Player 2 guesses while the app handles all black/white peg scoring automatically.
3. **Remote Challenge Link (Web App → Pass & Play):**
   - Player 1 sets a secret and clicks **Copy Friend Challenge Link**.
   - Send the link to a friend — opening it loads the hidden secret directly into their board.

## Running Tests

```bash
# Python solver, game rules, and terminal UI tests
python3 -m unittest discover -s tests -v

# Exhaustive JS solver proof across all 1,296 classic Mastermind codes
node tests/test_web_solver.mjs
```
