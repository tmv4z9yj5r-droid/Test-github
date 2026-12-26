# PegPilot — Mastermind solver

Open `public/index.html` in a browser. No install, account, or internet connection is needed. For a single file to carry to a game, run `node offline.js` and open the resulting `PegPilot.html`. To serve the site locally instead, run `python3 -m http.server 8000 --directory public` and visit `http://localhost:8000`.

## At the table

1. Match your board in **Settings**. The default is four positions, six colors, repeats allowed.
2. Play the suggested colors from left to right. Joining a game in progress? Use **Edit guess** to enter each prior guess and its feedback in order.
3. Count exact matches first (black feedback pegs), then matching colors in other positions (white). Count each peg only once. For example, Red Red Blue Blue against Red Green Red Yellow gives one exact and one color only.
4. Press **Get next guess**. Repeat until the code is solved. If the feedback is inconsistent, check your counts. **Undo** restores the previous guess and its counts for correction.

The current game is saved in browser storage when available. **New game** clears the guesses but keeps your settings.

## Strategy and tests

PegPilot filters all legal codes against every clue. On the standard board it opens with two pairs and uses Knuth's minimax strategy: choose the guess whose worst possible clue leaves the fewest candidates, preferring a possible answer when tied. A guess can be informative even if it cannot be the answer.

Run `node --test` with Node.js 22 or later. The tests use an independent scorer to check every branch for all 1,296 standard codes. With accurate feedback and the suggested guesses, the standard game takes at most five guesses. That guarantee does not cover custom guesses or rule variants. On larger boards the solver may sample guesses to keep computation responsive, but it still checks every possible secret.

The bundled DM Sans font is distributed under the [SIL Open Font License](public/dm-sans-LICENSE.txt).
