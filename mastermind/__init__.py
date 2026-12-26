"""Mastermind game and optimal solver."""

from .game import (
    PALETTE,
    ColorInfo,
    Feedback,
    GameConfig,
    all_codes,
    format_code,
    generate_secret,
    is_valid_feedback,
    parse_code,
    score_guess,
)
from .solver import MastermindSolver, Suggestion

__all__ = [
    "PALETTE",
    "ColorInfo",
    "Feedback",
    "GameConfig",
    "MastermindSolver",
    "Suggestion",
    "all_codes",
    "format_code",
    "generate_secret",
    "is_valid_feedback",
    "parse_code",
    "score_guess",
]
