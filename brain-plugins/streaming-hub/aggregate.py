"""Streaming Hub — fold every source's titles into one entry per film or show.

Two rows are the same title when they share an IMDb id, a TMDB id (same kind), or — only as
a fallback — the same kind, normalized title and year. The fallback needs a year on both
sides, so an undated upload is never merged into something it merely shares a name with.

The richer source wins descriptive fields (``PRIORITY`` order); offers, ids, ratings and
popularity are unioned; a playable stream from any source is kept.
"""

from __future__ import annotations

import re
import unicodedata
from typing import Any, Iterable, Optional

PRIORITY = ("tmdb", "tvmaze", "jellyfin", "archive", "curated", "custom")
_DESCRIPTIVE = (
    "title", "year", "releaseDate", "overview", "runtime", "language", "country", "poster", "posterFallback",
    "backdrop", "originalNetwork", "showStatus", "latestEpisode", "license",
)
_PLAY = ("playInApp", "playUrl", "playKind", "video", "quality", "subtitles")


def norm_title(title: str) -> str:
    text = unicodedata.normalize("NFKD", title or "").encode("ascii", "ignore").decode().lower()
    text = re.sub(r"[^a-z0-9]+", " ", text).strip()
    return re.sub(r"^(the|a|an) ", "", text)


def match_keys(row: dict[str, Any]) -> list[tuple]:
    ids, kind = row.get("ids") or {}, row.get("kind")
    keys: list[tuple] = []
    if ids.get("imdb"):
        keys.append(("imdb", ids["imdb"]))
    if ids.get("tmdb"):
        keys.append(("tmdb", kind, ids["tmdb"]))
    name = norm_title(row.get("title") or "")
    if name and row.get("year"):
        keys.append(("title", kind, name, int(row["year"])))
    return keys


def _priority(row: dict[str, Any]) -> int:
    ranks = [PRIORITY.index(s) for s in row.get("sources") or [] if s in PRIORITY]
    return min(ranks) if ranks else len(PRIORITY)


def _fold(base: dict[str, Any], other: dict[str, Any]) -> None:
    """Merge ``other`` into ``base`` (``base`` is the richer source)."""
    for field in _DESCRIPTIVE:
        if not base.get(field) and other.get(field):
            base[field] = other[field]
    if not base.get("genres") and other.get("genres"):
        base["genres"] = list(other["genres"])
    for field in ("ids", "ratings", "popularity"):
        base[field] = {**(other.get(field) or {}), **(base.get(field) or {})}
    seen = {(o["provider"], o["kind"], o.get("region")) for o in base.get("offers") or []}
    for o in other.get("offers") or []:
        if (o["provider"], o["kind"], o.get("region")) not in seen:
            base.setdefault("offers", []).append(o)
    if other.get("playInApp") and not base.get("playInApp"):
        for field in _PLAY:
            if field in other:
                base[field] = other[field]
    base["sources"] = sorted(set(base.get("sources") or []) | set(other.get("sources") or []), key=_source_rank)
    base.setdefault("aliases", [])
    for alias in [other["id"], *(other.get("aliases") or [])]:
        if alias != base["id"] and alias not in base["aliases"]:
            base["aliases"].append(alias)


def _source_rank(name: str) -> int:
    return PRIORITY.index(name) if name in PRIORITY else len(PRIORITY)


def display_rating(row: dict[str, Any]) -> tuple[Optional[float], Optional[str]]:
    """The one rating the page shows, with where it came from. Out of 10, or nothing."""
    ratings = row.get("ratings") or {}
    for source in ("tmdb", "tvmaze", "jellyfin"):
        entry = ratings.get(source)
        if entry and entry.get("value"):
            return round(float(entry["value"]), 1), source
    return None, None


def rank_rating(row: dict[str, Any]) -> Optional[float]:
    """A 0–10 ordering signal. Falls back to Internet Archive stars; never shown as a score."""
    value, _ = display_rating(row)
    if value is not None:
        return value
    stars = (row.get("ratings") or {}).get("archive")
    if stars and stars.get("value"):
        return round(float(stars["value"]) * 2, 1)
    return None


def sort_offers(offers: Iterable[dict[str, Any]]) -> list[dict[str, Any]]:
    """Free ways to watch first, then subscription, then paid-per-title."""
    order = {"free": 0, "ads": 1, "flatrate": 2, "rent": 3, "buy": 4}
    return sorted(offers, key=lambda o: order.get(o.get("kind"), 9))


def finalize(row: dict[str, Any]) -> dict[str, Any]:
    row["rating"], row["ratingSource"] = display_rating(row)
    row["rankRating"] = rank_rating(row)
    row["offers"] = sort_offers(row.get("offers") or [])
    return row


def merge(rows: Iterable[dict[str, Any]]) -> list[dict[str, Any]]:
    index: dict[tuple, dict[str, Any]] = {}
    merged: list[dict[str, Any]] = []
    for row in sorted(rows, key=_priority):
        keys = match_keys(row)
        base = next((index[k] for k in keys if k in index), None)
        if base is None:
            base = row
            merged.append(base)
        else:
            _fold(base, row)
        for key in match_keys(base) + keys:
            index.setdefault(key, base)
    return [finalize(r) for r in merged]
