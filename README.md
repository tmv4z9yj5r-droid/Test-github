# Mastermind Solver

A table-side helper for classic Mastermind. Your friend sets the secret code. The app tells you which guess to play, you enter the black and white pegs they score, and it narrows the remaining codes until the secret is found.

## Use it

```bash
python3 -m http.server 4173 --bind 127.0.0.1
```

Open `http://127.0.0.1:4173`.

Default rules are 4 holes, 6 colors, and repeated colors allowed. Super Mastermind (5 holes, 8 colors) is in Game setup.

## Tests

```bash
npm test
```

The classic solver is checked against every one of the 1,296 possible secrets and finishes each in at most 5 guesses.
