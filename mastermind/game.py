"""Core Mastermind rules, scoring, code parsing, and ANSI rendering."""

from __future__ import annotations

from dataclasses import dataclass
import itertools
import random
import re
from typing import NamedTuple, Sequence


@dataclass(frozen=True)
class ColorInfo:
    index: int
    letter: str
    name: str
    ansi_bg: str


PALETTE: tuple[ColorInfo, ...] = (
    ColorInfo(0, "R", "Red", "\033[41;97m"),
    ColorInfo(1, "G", "Green", "\033[42;97m"),
    ColorInfo(2, "B", "Blue", "\033[44;97m"),
    ColorInfo(3, "Y", "Yellow", "\033[43;30m"),
    ColorInfo(4, "O", "Orange", "\033[48;5;208;97m"),
    ColorInfo(5, "P", "Purple", "\033[45;97m"),
    ColorInfo(6, "C", "Cyan", "\033[46;30m"),
    ColorInfo(7, "W", "White", "\033[47;30m"),
)

ANSI_RESET = "\033[0m"
Code = tuple[int, ...]


class Feedback(NamedTuple):
    black: int
    white: int

    def __str__(self) -> str:
        return f"{self.black}B {self.white}W"


@dataclass(frozen=True)
class GameConfig:
    code_length: int = 4
    num_colors: int = 6
    allow_duplicates: bool = True
    max_guesses: int = 10

    def __post_init__(self) -> None:
        if not 2 <= self.code_length <= 5:
            raise ValueError("code_length must be between 2 and 5.")
        if not 2 <= self.num_colors <= len(PALETTE):
            raise ValueError(f"num_colors must be between 2 and {len(PALETTE)}.")
        if not self.allow_duplicates and self.code_length > self.num_colors:
            raise ValueError("code_length cannot exceed num_colors without duplicates.")
        if not 1 <= self.max_guesses <= 30:
            raise ValueError("max_guesses must be between 1 and 30.")

    @property
    def colors(self) -> tuple[ColorInfo, ...]:
        return PALETTE[: self.num_colors]


def score_guess(secret: Sequence[int], guess: Sequence[int]) -> Feedback:
    """Return (black, white) peg feedback for a guess against a secret."""
    if len(secret) != len(guess):
        raise ValueError("Secret and guess must have the same length.")

    black = 0
    secret_unmatched: dict[int, int] = {}
    guess_unmatched: dict[int, int] = {}

    for s, g in zip(secret, guess):
        if s == g:
            black += 1
        else:
            secret_unmatched[s] = secret_unmatched.get(s, 0) + 1
            guess_unmatched[g] = guess_unmatched.get(g, 0) + 1

    white = sum(
        min(count, guess_unmatched.get(color, 0))
        for color, count in secret_unmatched.items()
    )
    return Feedback(black, white)


def is_valid_feedback(black: int, white: int, code_length: int) -> bool:
    """Check whether (black, white) is a mathematically possible Mastermind score."""
    if black < 0 or white < 0:
        return False
    if black + white > code_length:
        return False
    if black == code_length - 1 and white == 1:
        return False
    return True


def all_codes(config: GameConfig) -> list[Code]:
    """Generate every legal code for the given configuration."""
    color_ids = range(config.num_colors)
    if config.allow_duplicates:
        return list(itertools.product(color_ids, repeat=config.code_length))
    return list(itertools.permutations(color_ids, config.code_length))


def generate_secret(config: GameConfig, rng: random.Random | None = None) -> Code:
    """Generate a random secret code matching the configuration."""
    r = rng or random
    if config.allow_duplicates:
        return tuple(r.randrange(config.num_colors) for _ in range(config.code_length))
    return tuple(r.sample(range(config.num_colors), config.code_length))


def parse_code(raw: str, config: GameConfig) -> Code:
    """Parse user input like 'RGBY', 'r g b y', 'red green blue yellow', or '1 2 3 4'."""
    cleaned = raw.strip()
    if not cleaned:
        raise ValueError("Please enter a code.")

    active = config.colors
    lookup: dict[str, int] = {}
    for color in active:
        lookup[color.letter.lower()] = color.index
        lookup[color.name.lower()] = color.index
        lookup[str(color.index + 1)] = color.index

    tokens = [t for t in re.split(r"[\s,;-]+", cleaned) if t]
    if len(tokens) == 1 and len(tokens[0]) == config.code_length:
        tokens = list(tokens[0])

    if len(tokens) != config.code_length:
        letters = " ".join(c.letter for c in active)
        raise ValueError(
            f"Expected {config.code_length} pegs (e.g. '{''.join(c.letter for c in active[:config.code_length])}'). "
            f"Valid colors: {letters}."
        )

    parsed: list[int] = []
    for token in tokens:
        key = token.lower()
        if key not in lookup:
            valid = ", ".join(f"{c.letter}={c.name}" for c in active)
            raise ValueError(f"Unknown color '{token}'. Valid colors: {valid}.")
        parsed.append(lookup[key])

    if not config.allow_duplicates and len(set(parsed)) != len(parsed):
        raise ValueError("Duplicate colors are disabled in the current settings.")

    return tuple(parsed)


def format_code(code: Sequence[int], use_color: bool = True, names: bool = False) -> str:
    """Format a code for terminal display with optional ANSI peg badges."""
    if names:
        return ", ".join(PALETTE[c].name for c in code)
    if use_color:
        return " ".join(f"{PALETTE[c].ansi_bg} {PALETTE[c].letter} {ANSI_RESET}" for c in code)
    return " ".join(f"[{PALETTE[c].letter}]" for c in code)


def format_feedback(feedback: Feedback, code_length: int, use_color: bool = True) -> str:
    """Render black and white feedback pegs alongside numeric counts."""
    empty = code_length - feedback.black - feedback.white
    if use_color:
        pins = (
            ["\033[93m●\033[0m"] * feedback.black
            + ["\033[97m○\033[0m"] * feedback.white
            + ["\033[90m·\033[0m"] * empty
        )
        return f"{''.join(pins)}  ({feedback.black}B {feedback.white}W)"
    pins_plain = "B" * feedback.black + "W" * feedback.white + "." * empty
    return f"[{pins_plain}] ({feedback.black}B {feedback.white}W)"
