"""Interactive terminal UI for playing Mastermind with friends."""

from __future__ import annotations

import argparse
import getpass
import re
import sys
from typing import Callable, TextIO

from .game import (
    Feedback,
    GameConfig,
    format_code,
    format_feedback,
    generate_secret,
    is_valid_feedback,
    parse_code,
    score_guess,
)
from .solver import MastermindSolver, Strategy


def _parse_feedback(raw: str, code_length: int) -> Feedback:
    parts = [p for p in re.split(r"[\s,:/-]+", raw.strip()) if p]
    if len(parts) != 2 or not all(p.isdigit() for p in parts):
        raise ValueError("Enter two numbers: '<black> <white>' (e.g. '1 2').")
    black, white = int(parts[0]), int(parts[1])
    if not is_valid_feedback(black, white, code_length):
        raise ValueError(
            f"({black} black, {white} white) is impossible for a {code_length}-peg code."
        )
    return Feedback(black, white)


class TerminalUI:
    """Clean, playable terminal interface supporting all Mastermind roles."""

    def __init__(
        self,
        config: GameConfig | None = None,
        strategy: Strategy = "minimax",
        use_color: bool | None = None,
        input_fn: Callable[[str], str] = input,
        secret_input_fn: Callable[[str], str] = getpass.getpass,
        out: TextIO | None = None,
    ) -> None:
        self.config = config or GameConfig()
        self.strategy: Strategy = strategy
        self.out = out or sys.stdout
        self.use_color = (
            use_color if use_color is not None else (hasattr(self.out, "isatty") and self.out.isatty())
        )
        self._input = input_fn
        self._secret_input = secret_input_fn

    def println(self, text: str = "") -> None:
        self.out.write(text + "\n")
        self.out.flush()

    def ask(self, prompt: str) -> str:
        try:
            return self._input(prompt).strip()
        except EOFError:
            return "quit"

    def print_palette(self) -> None:
        items = [
            f"{format_code([c.index], self.use_color)}={c.name}"
            for c in self.config.colors
        ]
        self.println("Colors: " + "  ".join(items))

    def print_rules(self) -> None:
        self.println()
        self.println("=== HOW TO PLAY MASTERMIND WITH FRIENDS ===")
        self.println("Feedback pegs:")
        self.println("  Black (B) = right color in the EXACT right position.")
        self.println("  White (W) = right color in the WRONG position.")
        self.println()
        self.println("Three ways to play:")
        self.println("  1. Guesser / Solver Assistant (beat a friend):")
        self.println("     Your friend sets a secret code. Read them the solver's move,")
        self.println("     enter the black & white peg counts, and break any classic code in <= 5 turns.")
        self.println("  2. Code-Setter (solo or co-op vs computer):")
        self.println("     The computer generates a hidden code and scores your guesses.")
        self.println("     Type 'hint' anytime for the optimal next move.")
        self.println("  3. Pass & Play (2 friends on one terminal):")
        self.println("     Player 1 enters a hidden secret (masked), then Player 2 guesses")
        self.println("     with guaranteed-accurate scoring.")
        self.println()

    def run_guesser_mode(self) -> None:
        solver = MastermindSolver(self.config, self.strategy)
        self.println()
        self.println(
            f"=== GUESSER / SOLVER MODE ({self.strategy.upper()}) — "
            f"{self.config.code_length} pegs, {self.config.num_colors} colors ==="
        )
        self.print_palette()
        self.println(
            "Commands at feedback prompt: '<black> <white>' (e.g. '1 2'), "
            "'custom' (enter a different guess), 'top', 'undo', 'menu'."
        )

        while True:
            if solver.is_solved:
                last = solver.history[-1]
                self.println()
                self.println(
                    f"SOLVED in {len(solver.history)} "
                    f"{'guess' if len(solver.history) == 1 else 'guesses'}! "
                    f"Secret: {format_code(last.guess, self.use_color)} "
                    f"({format_code(last.guess, False, names=True)})"
                )
                return

            if solver.is_inconsistent:
                self.println()
                self.println("WARNING: 0 possible codes remain — a previous score was likely miscounted.")
                cmd = self.ask("Type 'undo' to revert the last turn, or 'menu' to exit: ").lower()
                if cmd == "undo":
                    solver.undo()
                    continue
                return

            suggestions = solver.suggest(top_k=3)
            best = suggestions[0]
            active_guess = best.guess

            self.println()
            turn_num = len(solver.history) + 1
            label = "GUARANTEED SECRET" if solver.remaining_count == 1 else f"Turn {turn_num} Optimal Guess"
            self.println(
                f"{label}: {format_code(active_guess, self.use_color)}  "
                f"({format_code(active_guess, False, names=True)})"
            )
            self.println(
                f"  Remaining: {solver.remaining_count} | "
                f"Worst case: {best.worst_case} | "
                f"Expected left: {best.expected_remaining:.1f}"
            )
            if 1 < solver.remaining_count <= 10:
                preview = ", ".join(
                    "".join(self.config.colors[c].letter for c in cand)
                    for cand in solver.candidates
                )
                self.println(f"  Candidates: {preview}")

            while True:
                raw = self.ask("Enter feedback '<black> <white>' (or custom/top/undo/menu): ")
                low = raw.lower()
                if low in ("menu", "quit", "q", "exit"):
                    return
                if low == "undo":
                    if solver.undo():
                        self.println("Undid last turn.")
                        break
                    self.println("Nothing to undo.")
                    continue
                if low == "top":
                    for rank, s in enumerate(suggestions, 1):
                        self.println(
                            f"  {rank}. {format_code(s.guess, self.use_color)} "
                            f"(worst={s.worst_case}, expected={s.expected_remaining:.1f})"
                        )
                    continue
                if low == "custom":
                    custom_raw = self.ask("Enter the guess you actually played (e.g. RGBY): ")
                    try:
                        active_guess = parse_code(custom_raw, self.config)
                        self.println(f"Using custom guess: {format_code(active_guess, self.use_color)}")
                    except ValueError as exc:
                        self.println(f"  {exc}")
                    continue
                try:
                    fb = _parse_feedback(raw, self.config.code_length)
                except ValueError as exc:
                    self.println(f"  {exc}")
                    continue

                solver.record_feedback(active_guess, fb)
                break

    def _play_guessing_loop(self, secret: tuple[int, ...], title: str, allow_hints: bool = True) -> None:
        solver = MastermindSolver(self.config, self.strategy)
        self.println()
        self.println(f"=== {title} ===")
        self.print_palette()
        hint_note = ", 'hint'" if allow_hints else ""
        self.println(
            f"Enter {self.config.code_length} colors (e.g. RGBY or R G B Y). "
            f"Commands: 'history'{hint_note}, 'reveal', 'menu'."
        )

        guesses: list[tuple[tuple[int, ...], Feedback]] = []

        while len(guesses) < self.config.max_guesses:
            turn = len(guesses) + 1
            raw = self.ask(f"Guess {turn}/{self.config.max_guesses}: ")
            low = raw.lower()

            if low in ("menu", "quit", "q", "exit"):
                return
            if low == "reveal":
                self.println(
                    f"Secret revealed: {format_code(secret, self.use_color)} "
                    f"({format_code(secret, False, names=True)})"
                )
                return
            if low == "history":
                if not guesses:
                    self.println("No guesses yet.")
                for i, (g, fb) in enumerate(guesses, 1):
                    self.println(
                        f"  #{i:2d}  {format_code(g, self.use_color)}  ->  "
                        f"{format_feedback(fb, self.config.code_length, self.use_color)}"
                    )
                continue
            if low == "hint" and allow_hints:
                best = solver.suggest(1)[0]
                self.println(
                    f"  Solver hint ({self.strategy}): {format_code(best.guess, self.use_color)} "
                    f"({solver.remaining_count} possibilities left)"
                )
                continue

            try:
                guess = parse_code(raw, self.config)
            except ValueError as exc:
                self.println(f"  {exc}")
                continue

            fb = score_guess(secret, guess)
            guesses.append((guess, fb))
            solver.record_feedback(guess, fb)
            self.println(
                f"  #{turn:2d}  {format_code(guess, self.use_color)}  ->  "
                f"{format_feedback(fb, self.config.code_length, self.use_color)}"
            )

            if fb.black == self.config.code_length:
                self.println()
                self.println(
                    f"YOU WIN in {turn} {'guess' if turn == 1 else 'guesses'}! "
                    f"Secret: {format_code(secret, self.use_color)}"
                )
                return

        self.println()
        self.println(
            f"Out of guesses! Secret was: {format_code(secret, self.use_color)} "
            f"({format_code(secret, False, names=True)})"
        )

    def run_setter_mode(self) -> None:
        secret = generate_secret(self.config)
        self._play_guessing_loop(secret, "CODE-SETTER MODE (Play vs Computer)", allow_hints=True)

    def run_pass_and_play_mode(self) -> None:
        self.println()
        self.println("=== PASS & PLAY (Friend vs Friend) ===")
        self.print_palette()
        self.println("Player 1: enter the secret code (input is hidden so Player 2 can't peek).")
        while True:
            raw = self._secret_input("Player 1 secret (or 'menu' to cancel): ").strip()
            if raw.lower() in ("menu", "quit", "q"):
                return
            try:
                secret = parse_code(raw, self.config)
                break
            except ValueError as exc:
                self.println(f"  {exc}")

        self.println("Secret locked! Hand the keyboard to Player 2.")
        self._play_guessing_loop(secret, "PASS & PLAY — Player 2 Guesses", allow_hints=True)

    def run_settings(self) -> None:
        self.println()
        self.println("=== SETTINGS ===")
        self.println(
            f"Current: length={self.config.code_length}, colors={self.config.num_colors}, "
            f"duplicates={'yes' if self.config.allow_duplicates else 'no'}, "
            f"max_guesses={self.config.max_guesses}, strategy={self.strategy}"
        )
        try:
            length_raw = self.ask(f"Code length 2-5 [{self.config.code_length}]: ")
            length = int(length_raw) if length_raw else self.config.code_length

            colors_raw = self.ask(f"Number of colors 2-8 [{self.config.num_colors}]: ")
            num_colors = int(colors_raw) if colors_raw else self.config.num_colors

            dup_default = "y" if self.config.allow_duplicates else "n"
            dup_raw = self.ask(f"Allow duplicates y/n [{dup_default}]: ").lower()
            allow_dup = self.config.allow_duplicates if not dup_raw else dup_raw.startswith("y")

            max_raw = self.ask(f"Max guesses 1-30 [{self.config.max_guesses}]: ")
            max_g = int(max_raw) if max_raw else self.config.max_guesses

            strat_raw = self.ask(f"Solver strategy minimax/expected [{self.strategy}]: ").lower()
            strat: Strategy = (
                "expected"
                if strat_raw.startswith("e")
                else ("minimax" if strat_raw.startswith("m") else self.strategy)
            )

            self.config = GameConfig(length, num_colors, allow_dup, max_g)
            self.strategy = strat
            self.println("Settings updated.")
        except ValueError as exc:
            self.println(f"Invalid setting: {exc}")

    def run_menu(self) -> None:
        self.println("=== MASTERMIND GAME & SOLVER ===")
        while True:
            self.println()
            self.println(
                f"Board: {self.config.code_length} pegs, {self.config.num_colors} colors, "
                f"{'duplicates' if self.config.allow_duplicates else 'no duplicates'} | "
                f"Strategy: {self.strategy}"
            )
            self.println("  1. Guesser / Solver Assistant (play against a friend's secret)")
            self.println("  2. Code-Setter (guess the computer's secret)")
            self.println("  3. Pass & Play (2 friends on this terminal)")
            self.println("  4. How to Play with Friends")
            self.println("  5. Settings")
            self.println("  6. Quit")

            choice = self.ask("Choose an option [1-6]: ").lower()
            if choice in ("1", "guesser", "solver"):
                self.run_guesser_mode()
            elif choice in ("2", "setter"):
                self.run_setter_mode()
            elif choice in ("3", "pass", "passplay"):
                self.run_pass_and_play_mode()
            elif choice in ("4", "help", "rules"):
                self.print_rules()
            elif choice in ("5", "settings"):
                self.run_settings()
            elif choice in ("6", "q", "quit", "exit"):
                self.println("Thanks for playing Mastermind!")
                return
            else:
                self.println("Please enter a number from 1 to 6.")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Interactive Mastermind game and optimal solver.")
    parser.add_argument(
        "--mode",
        choices=("menu", "guesser", "setter", "passplay"),
        default="menu",
        help="Start directly in a mode instead of the main menu.",
    )
    parser.add_argument(
        "--strategy",
        choices=("minimax", "expected"),
        default="minimax",
        help="Solver strategy: Knuth minimax or expected-size reduction.",
    )
    parser.add_argument("--length", type=int, default=4, help="Code length (2-5, default 4).")
    parser.add_argument("--colors", type=int, default=6, help="Number of colors (2-8, default 6).")
    parser.add_argument("--max-guesses", type=int, default=10, help="Max guesses in play modes.")
    parser.add_argument("--no-duplicates", action="store_true", help="Disallow duplicate colors.")
    parser.add_argument("--no-color", action="store_true", help="Disable ANSI terminal colors.")
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    config = GameConfig(
        code_length=args.length,
        num_colors=args.colors,
        allow_duplicates=not args.no_duplicates,
        max_guesses=args.max_guesses,
    )
    ui = TerminalUI(
        config=config,
        strategy=args.strategy,
        use_color=False if args.no_color else None,
    )
    if args.mode == "guesser":
        ui.run_guesser_mode()
    elif args.mode == "setter":
        ui.run_setter_mode()
    elif args.mode == "passplay":
        ui.run_pass_and_play_mode()
    else:
        ui.run_menu()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
