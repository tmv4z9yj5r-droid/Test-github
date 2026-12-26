"""Optimal Mastermind solver supporting Minimax (Knuth) and Expected-Size strategies."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal, Sequence

from .game import Code, Feedback, GameConfig, all_codes, is_valid_feedback

Strategy = Literal["minimax", "expected"]


@dataclass(frozen=True)
class Suggestion:
    guess: Code
    worst_case: int
    expected_remaining: float
    in_candidates: bool


@dataclass(frozen=True)
class TurnRecord:
    guess: Code
    feedback: Feedback
    remaining_after: int


def _canonical_opening_codes(config: GameConfig) -> list[Code]:
    """Return one symmetry-unique representative per color-multiplicity partition."""
    if not config.allow_duplicates:
        return [tuple(range(config.code_length))]

    partitions: list[list[int]] = []

    def build(remaining: int, max_part: int, parts: list[int]) -> None:
        if remaining == 0:
            partitions.append(parts.copy())
            return
        if len(parts) >= config.num_colors:
            return
        for part in range(min(remaining, max_part), 0, -1):
            parts.append(part)
            build(remaining - part, part, parts)
            parts.pop()

    build(config.code_length, config.code_length, [])
    representatives: list[Code] = []
    for parts in partitions:
        code: list[int] = []
        for color_idx, count in enumerate(parts):
            code.extend([color_idx] * count)
        representatives.append(tuple(code))
    return representatives


def _score_key(secret: Code, guess: Code, num_colors: int, stride: int) -> int:
    black = 0
    s_counts = [0] * num_colors
    g_counts = [0] * num_colors
    for s, g in zip(secret, guess):
        if s == g:
            black += 1
        else:
            s_counts[s] += 1
            g_counts[g] += 1
    white = 0
    for sc, gc in zip(s_counts, g_counts):
        white += sc if sc < gc else gc
    return black * stride + white


class MastermindSolver:
    """Stateful Mastermind solver using Minimax (Knuth) or Expected-Size reduction."""

    def __init__(self, config: GameConfig | None = None, strategy: Strategy = "minimax") -> None:
        self.config = config or GameConfig()
        self.strategy: Strategy = "expected" if strategy == "expected" else "minimax"
        self.all_codes: list[Code] = all_codes(self.config)
        self.candidates: list[Code] = list(self.all_codes)
        self.history: list[TurnRecord] = []
        self._snapshots: list[list[Code]] = []

    def reset(self) -> None:
        self.candidates = list(self.all_codes)
        self.history.clear()
        self._snapshots.clear()

    @property
    def remaining_count(self) -> int:
        return len(self.candidates)

    @property
    def is_solved(self) -> bool:
        return bool(self.history) and self.history[-1].feedback.black == self.config.code_length

    @property
    def is_inconsistent(self) -> bool:
        return len(self.candidates) == 0

    def record_feedback(self, guess: Sequence[int], feedback: Feedback) -> int:
        """Filter remaining candidates using feedback received for `guess`."""
        code = tuple(guess)
        if len(code) != self.config.code_length:
            raise ValueError(f"Guess must have length {self.config.code_length}.")
        if not is_valid_feedback(feedback.black, feedback.white, self.config.code_length):
            raise ValueError(f"Invalid feedback: {feedback}.")

        stride = self.config.code_length + 1
        target_key = feedback.black * stride + feedback.white
        num_colors = self.config.num_colors

        self._snapshots.append(self.candidates)
        self.candidates = [
            cand
            for cand in self.candidates
            if _score_key(cand, code, num_colors, stride) == target_key
        ]
        self.history.append(TurnRecord(code, feedback, len(self.candidates)))
        return len(self.candidates)

    def undo(self) -> TurnRecord | None:
        """Revert the most recent recorded turn."""
        if not self.history:
            return None
        self.candidates = self._snapshots.pop()
        return self.history.pop()

    def suggest(self, top_k: int = 1) -> list[Suggestion]:
        """Return up to `top_k` optimal next guesses ranked by the active strategy."""
        n = len(self.candidates)
        if n == 0:
            return []
        if n == 1:
            return [Suggestion(self.candidates[0], 1, 1.0, True)]
        if n == 2:
            return [Suggestion(c, 1, 1.0, True) for c in self.candidates[:top_k]]

        num_colors = self.config.num_colors
        stride = self.config.code_length + 1
        candidate_set = set(self.candidates)

        if n == len(self.all_codes):
            pool = _canonical_opening_codes(self.config)
        elif len(self.all_codes) * n <= 2_500_000:
            pool = self.all_codes
        else:
            max_pool = max(500, 2_500_000 // n)
            if n <= max_pool:
                pool = self.candidates
            else:
                step = max(1, n // max_pool)
                pool = self.candidates[::step][:max_pool]

        scored: list[Suggestion] = []
        for guess in pool:
            buckets: dict[int, int] = {}
            for cand in self.candidates:
                key = _score_key(cand, guess, num_colors, stride)
                buckets[key] = buckets.get(key, 0) + 1

            worst_case = max(buckets.values())
            expected_remaining = sum(count * count for count in buckets.values()) / n
            scored.append(
                Suggestion(
                    guess=guess,
                    worst_case=worst_case,
                    expected_remaining=expected_remaining,
                    in_candidates=(guess in candidate_set),
                )
            )

        if self.strategy == "minimax":
            scored.sort(
                key=lambda s: (
                    s.worst_case,
                    0 if s.in_candidates else 1,
                    round(s.expected_remaining, 9),
                    s.guess,
                )
            )
        else:
            scored.sort(
                key=lambda s: (
                    round(s.expected_remaining, 9),
                    0 if s.in_candidates else 1,
                    s.worst_case,
                    s.guess,
                )
            )

        return scored[: max(1, top_k)]
