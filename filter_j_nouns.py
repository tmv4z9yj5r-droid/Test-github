#!/usr/bin/env python3
"""Print English nouns that contain the letter "j".

The script uses WordNet's noun index as the dictionary source. WordNet lemmas
are dictionary-style entries, so multi-word nouns are represented with
underscores (for example, ``jack-o'-lantern`` or ``jigsaw_puzzle``).
"""

from __future__ import annotations

import argparse
import os
import sys
import tempfile
import urllib.request
import zipfile
from pathlib import Path
from typing import Iterable


WORDNET_ZIP_URL = (
    "https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/corpora/"
    "wordnet.zip"
)
WORDNET_NOUN_INDEX = "wordnet/index.noun"


def default_cache_dir() -> Path:
    """Return the directory used to cache the downloaded WordNet archive."""
    cache_home = os.environ.get("XDG_CACHE_HOME")
    if cache_home:
        return Path(cache_home) / "filter-j-nouns"
    return Path.home() / ".cache" / "filter-j-nouns"


def download_wordnet_zip(url: str, cache_dir: Path, refresh: bool = False) -> Path:
    """Download WordNet's zip archive if needed and return its cached path."""
    cache_dir.mkdir(parents=True, exist_ok=True)
    zip_path = cache_dir / "wordnet.zip"

    if zip_path.exists() and not refresh:
        return zip_path

    with tempfile.NamedTemporaryFile(
        dir=cache_dir, prefix="wordnet-", suffix=".zip", delete=False
    ) as temp_file:
        temp_path = Path(temp_file.name)
        try:
            with urllib.request.urlopen(url) as response:
                temp_file.write(response.read())
        except Exception:
            temp_path.unlink(missing_ok=True)
            raise

    temp_path.replace(zip_path)
    return zip_path


def iter_wordnet_nouns(zip_path: Path) -> Iterable[str]:
    """Yield noun lemmas from WordNet's noun index."""
    with zipfile.ZipFile(zip_path) as archive:
        with archive.open(WORDNET_NOUN_INDEX) as noun_index:
            for raw_line in noun_index:
                line = raw_line.decode("utf-8").strip()
                if not line or line.startswith(" "):
                    continue
                yield line.split()[0]


def filter_nouns_with_j(nouns: Iterable[str]) -> list[str]:
    """Return unique nouns that contain the letter j in any position."""
    return sorted({noun for noun in nouns if "j" in noun.lower()})


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Pull an English noun dictionary from WordNet and print nouns containing j."
    )
    parser.add_argument(
        "--cache-dir",
        type=Path,
        default=default_cache_dir(),
        help="directory used to cache the downloaded WordNet zip",
    )
    parser.add_argument(
        "--source-url",
        default=WORDNET_ZIP_URL,
        help="URL for the WordNet zip archive",
    )
    parser.add_argument(
        "--refresh",
        action="store_true",
        help="redownload WordNet even if a cached copy exists",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()

    try:
        zip_path = download_wordnet_zip(args.source_url, args.cache_dir, args.refresh)
        nouns_with_j = filter_nouns_with_j(iter_wordnet_nouns(zip_path))
    except (OSError, urllib.error.URLError, zipfile.BadZipFile, KeyError) as exc:
        print(f"error: failed to load WordNet noun dictionary: {exc}", file=sys.stderr)
        return 1

    for noun in nouns_with_j:
        print(noun)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
