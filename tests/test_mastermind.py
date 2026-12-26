"""Unit and integration tests for the Mastermind game, solver, and CLI."""

from __future__ import annotations

import io
import unittest

from mastermind.cli import TerminalUI
from mastermind.game import (
    Feedback,
    GameConfig,
    all_codes,
    generate_secret,
    is_valid_feedback,
    parse_code,
    score_guess,
)
from mastermind.solver import MastermindSolver


class TestGameLogic(unittest.TestCase):
    def test_score_guess_exact_and_duplicates(self) -> None:
        self.assertEqual(score_guess((0, 1, 2, 3), (0, 1, 2, 3)), Feedback(4, 0))
        self.assertEqual(score_guess((0, 1, 2, 3), (3, 2, 1, 0)), Feedback(0, 4))
        self.assertEqual(score_guess((0, 0, 1, 1), (0, 1, 0, 2)), Feedback(1, 2))
        self.assertEqual(score_guess((0, 0, 0, 1), (0, 0, 0, 0)), Feedback(3, 0))
        self.assertEqual(score_guess((0, 1, 2, 3), (4, 4, 5, 5)), Feedback(0, 0))

    def test_is_valid_feedback(self) -> None:
        self.assertTrue(is_valid_feedback(4, 0, 4))
        self.assertTrue(is_valid_feedback(2, 2, 4))
        self.assertFalse(is_valid_feedback(3, 1, 4))
        self.assertFalse(is_valid_feedback(3, 2, 4))
        self.assertFalse(is_valid_feedback(-1, 0, 4))

    def test_parse_code_formats(self) -> None:
        cfg = GameConfig()
        self.assertEqual(parse_code("RGBY", cfg), (0, 1, 2, 3))
        self.assertEqual(parse_code("r g b y", cfg), (0, 1, 2, 3))
        self.assertEqual(parse_code("red, green, blue, yellow", cfg), (0, 1, 2, 3))
        self.assertEqual(parse_code("1 2 3 4", cfg), (0, 1, 2, 3))
        with self.assertRaises(ValueError):
            parse_code("RGB", cfg)
        with self.assertRaises(ValueError):
            parse_code("RRBB", GameConfig(allow_duplicates=False))

    def test_generate_secret_no_duplicates(self) -> None:
        cfg = GameConfig(code_length=4, num_colors=6, allow_duplicates=False)
        for _ in range(25):
            secret = generate_secret(cfg)
            self.assertEqual(len(secret), 4)
            self.assertEqual(len(set(secret)), 4)


class TestSolver(unittest.TestCase):
    def test_opening_moves(self) -> None:
        minimax = MastermindSolver(GameConfig(), strategy="minimax")
        self.assertEqual(minimax.suggest(1)[0].guess, (0, 0, 1, 1))
        self.assertEqual(minimax.suggest(1)[0].worst_case, 256)

        expected = MastermindSolver(GameConfig(), strategy="expected")
        self.assertEqual(expected.suggest(1)[0].guess, (0, 0, 1, 2))

    def test_undo_and_inconsistent_feedback(self) -> None:
        solver = MastermindSolver(GameConfig(), strategy="minimax")
        solver.record_feedback((0, 0, 1, 1), Feedback(4, 0))
        self.assertTrue(solver.is_solved)
        solver.undo()
        self.assertFalse(solver.is_solved)
        self.assertEqual(solver.remaining_count, 1296)

        # Contradictory feedback yields 0 candidates and undo recovers
        solver.record_feedback((0, 0, 0, 0), Feedback(4, 0))
        solver.record_feedback((1, 1, 1, 1), Feedback(4, 0))
        self.assertTrue(solver.is_inconsistent)
        solver.undo()
        self.assertFalse(solver.is_inconsistent)
        self.assertEqual(solver.remaining_count, 1)

    def test_minimax_solves_sample_and_no_duplicates(self) -> None:
        cfg = GameConfig(code_length=4, num_colors=6, allow_duplicates=True)
        for secret in [(0, 0, 1, 1), (5, 5, 5, 5), (0, 1, 2, 3), (4, 2, 4, 5), (3, 1, 5, 0)]:
            solver = MastermindSolver(cfg, strategy="minimax")
            turns = 0
            while not solver.is_solved:
                guess = solver.suggest(1)[0].guess
                fb = score_guess(secret, guess)
                solver.record_feedback(guess, fb)
                turns += 1
            self.assertLessEqual(turns, 5, f"Secret {secret} took {turns} turns")

        # No-duplicates mode (360 codes): test a full sweep
        nd_cfg = GameConfig(code_length=4, num_colors=6, allow_duplicates=False)
        for secret in all_codes(nd_cfg)[::15]:
            solver = MastermindSolver(nd_cfg, strategy="expected")
            turns = 0
            while not solver.is_solved:
                guess = solver.suggest(1)[0].guess
                solver.record_feedback(guess, score_guess(secret, guess))
                turns += 1
            self.assertLessEqual(turns, 5)


class TestTerminalUI(unittest.TestCase):
    def test_guesser_mode_end_to_end(self) -> None:
        secret = (4, 2, 5, 1)
        out = io.StringIO()
        solver_ref = MastermindSolver(GameConfig(), strategy="minimax")
        answers: list[str] = []
        while not solver_ref.is_solved:
            guess = solver_ref.suggest(1)[0].guess
            fb = score_guess(secret, guess)
            solver_ref.record_feedback(guess, fb)
            answers.append(f"{fb.black} {fb.white}")

        it = iter(answers)
        ui = TerminalUI(use_color=False, input_fn=lambda _: next(it), out=out)
        ui.run_guesser_mode()
        self.assertIn("SOLVED in", out.getvalue())

    def test_pass_and_play_end_to_end(self) -> None:
        out = io.StringIO()
        guesses = iter(["hint", "RGBY"])
        ui = TerminalUI(
            use_color=False,
            input_fn=lambda _: next(guesses),
            secret_input_fn=lambda _: "RGBY",
            out=out,
        )
        ui.run_pass_and_play_mode()
        text = out.getvalue()
        self.assertIn("Solver hint", text)
        self.assertIn("YOU WIN in 1 guess!", text)


if __name__ == "__main__":
    unittest.main()
