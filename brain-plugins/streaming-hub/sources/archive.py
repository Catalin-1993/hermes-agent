"""Internet Archive — public-domain feature films that play inside the hub.

No key. Two calls matter:

``advancedsearch``  one request for the candidate list (popular, well-reviewed, dated)
``metadata/<id>``   one request per item to find the real video file. A title is listed only
                    after this confirms a playable MP4, and its picture size, running time and
                    subtitle tracks are read from that answer — nothing is typed in by hand.

Metadata answers are cached for a week: an item's file list almost never changes.
"""

from __future__ import annotations

import re
from typing import Any, Optional
from urllib.parse import quote

from .. import net
from . import blank_title, offer, quality_from_height, strip_html

NAME = "archive"
SEARCH = "https://archive.org/advancedsearch.php"
METADATA = "https://archive.org/metadata/{id}"
LIST_ROWS = 60
WEEK = 7 * 24 * 3600

# The collection's raw "most downloaded" order is dominated by exploitation shorts and
# mislabeled uploads; requiring a year, real review volume and a decent average keeps the
# list to films people actually sought out.
QUERY = (
    "collection:feature_films AND mediatype:movies AND year:[1900 TO 2100] "
    "AND num_reviews:[10 TO 1000000] AND avg_rating:[3.8 TO 5] "
    "AND NOT subject:(exploitation OR sexploitation OR stag OR burlesque OR nudist OR nudism) AND NOT title:(sex OR nude OR nudist)"
)

_SUB_LANGS = {
    "en": ("en", "English"), "eng": ("en", "English"), "english": ("en", "English"), "asr": ("en", "English (auto)"),
    "de": ("de", "German"), "ger": ("de", "German"), "deu": ("de", "German"), "german": ("de", "German"),
    "fr": ("fr", "French"), "fre": ("fr", "French"), "fra": ("fr", "French"), "french": ("fr", "French"),
    "es": ("es", "Spanish"), "spa": ("es", "Spanish"), "spanish": ("es", "Spanish"),
    "ro": ("ro", "Romanian"), "ron": ("ro", "Romanian"), "rum": ("ro", "Romanian"), "romanian": ("ro", "Romanian"),
    "it": ("it", "Italian"), "ita": ("it", "Italian"), "italian": ("it", "Italian"),
}


def _int(value: Any) -> Optional[int]:
    try:
        return int(float(value))
    except (TypeError, ValueError):
        return None


def _seconds(value: Any) -> Optional[int]:
    """Archive lengths come as ``5770.03`` or ``1:36:10``."""
    if value in (None, ""):
        return None
    text = str(value)
    if ":" in text:
        total = 0
        for part in text.split(":"):
            n = _int(part)
            if n is None:
                return None
            total = total * 60 + n
        return total
    return _int(text)


def _first(value: Any) -> Any:
    return value[0] if isinstance(value, list) and value else value


def pick_video(files: list[dict[str, Any]]) -> Optional[dict[str, Any]]:
    """The MP4 to stream: tallest picture first, then the smaller file (it starts faster)."""
    candidates = []
    for f in files:
        name = str(f.get("name") or "")
        if not name.lower().endswith((".mp4", ".m4v")) or f.get("private") == "true":
            continue
        candidates.append(f)
    if not candidates:
        return None
    return max(candidates, key=lambda f: (_int(f.get("height")) or 0, -(_int(f.get("size")) or 0)))


def subtitles(identifier: str, files: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """WebVTT tracks that exist next to the video. SRT is skipped: ``<track>`` cannot render it."""
    by_lang: dict[str, dict[str, Any]] = {}
    for f in files:
        name = str(f.get("name") or "")
        if not name.lower().endswith(".vtt"):
            continue
        lang, label = "en", "English"
        for token in re.split(r"[.\-_ ]+", name.lower()):
            if token in _SUB_LANGS:
                lang, label = _SUB_LANGS[token]
                break
        by_lang.setdefault(lang, {
            "lang": lang, "label": label,
            "url": f"https://archive.org/download/{identifier}/{quote(name)}",
        })
    return list(by_lang.values())


def _clean_title(raw: str) -> tuple[str, Optional[int]]:
    """Strip a trailing ``(1968)`` and report it; uploads often carry the year in the title."""
    title = re.sub(r"\s+", " ", raw or "").strip()
    m = re.search(r"\s*[\(\[](\d{4})[\)\]]\s*$", title)
    if m:
        return title[: m.start()].strip(), int(m.group(1))
    return title, None


def resolve(identifier: str, hint: Optional[dict[str, Any]] = None) -> Optional[dict[str, Any]]:
    """Build a title from the item's own metadata, or None when it has no playable MP4."""
    data = net.get_json(METADATA.format(id=quote(identifier)), ttl=WEEK)
    files = data.get("files") or []
    video = pick_video(files)
    if not video:
        return None
    meta = data.get("metadata") or {}
    hint = hint or {}

    title, title_year = _clean_title(str(_first(meta.get("title")) or hint.get("title") or identifier))
    year = _int(_first(meta.get("year"))) or _int(hint.get("year")) or title_year
    if hint.get("pinned"):
        # A hand-picked seed carries the film's own name and year; uploads often do not.
        title, year = hint["title"], hint["year"]
    if year is None:
        date = str(_first(meta.get("date")) or "")
        year = _int(date[:4]) if date[:4].isdigit() else None

    row = blank_title(NAME, identifier, "movie")
    width, height = _int(video.get("width")), _int(video.get("height"))
    seconds = _seconds(video.get("length"))
    subjects = meta.get("subject") or hint.get("subject") or []
    if isinstance(subjects, str):
        subjects = [s.strip() for s in re.split(r"[;,]", subjects)]
    quality = quality_from_height(height)

    row.update(
        ids={"archive": identifier},
        title=title,
        year=year,
        overview=strip_html(_first(meta.get("description")) or hint.get("description") or "")[:900],
        genres=[s.strip().title() for s in subjects if s and len(s) < 24][:5],
        runtime=round(seconds / 60) if seconds else None,
        language=_first(meta.get("language")) or hint.get("language"),
        poster=f"https://archive.org/services/img/{quote(identifier)}",
        playInApp=True,
        playUrl=f"https://archive.org/download/{quote(identifier)}/{quote(str(video['name']))}",
        playKind="mp4",
        video={"width": width, "height": height} if height else None,
        quality=quality,
        subtitles=subtitles(identifier, files),
        license=_first(meta.get("licenseurl")),
    )
    # The page falls back to this when no wide artwork exists.
    row["posterFallback"] = row["poster"]
    if hint.get("avg_rating") and (_int(hint.get("num_reviews")) or 0) >= 10:
        row["ratings"]["archive"] = {
            "value": float(hint["avg_rating"]), "scale": 5, "votes": _int(hint.get("num_reviews")),
        }
    if hint.get("downloads"):
        row["popularity"]["archive"] = _int(hint["downloads"])
    row["offers"] = [
        offer("archive", "free", url=f"https://archive.org/details/{quote(identifier)}", url_kind="title",
              source=NAME, quality=quality)
    ]
    return row


def search(seeds: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Candidate hints: the hand-picked seeds first, then the filtered collection."""
    params = [
        ("q", QUERY), ("rows", LIST_ROWS), ("output", "json"), ("sort[]", "downloads desc"),
        *[("fl[]", f) for f in ("identifier", "title", "year", "description", "downloads", "avg_rating",
                               "num_reviews", "subject", "language")],
    ]
    data = net.get_json(SEARCH, dict(_flatten(params)), ttl=6 * 3600)
    docs = list((data.get("response") or {}).get("docs") or [])
    by_id = {d.get("identifier"): d for d in docs}
    pinned = [{**by_id.pop(s["identifier"], {}), **s, "pinned": True} for s in seeds]
    return pinned + list(by_id.values())


def _flatten(pairs: list[tuple[str, Any]]) -> list[tuple[str, Any]]:
    """httpx sends a list value as a repeated key, which is what ``fl[]`` needs."""
    merged: dict[str, Any] = {}
    for key, value in pairs:
        if key in merged:
            merged[key] = [*merged[key], value] if isinstance(merged[key], list) else [merged[key], value]
        else:
            merged[key] = value
    return list(merged.items())


def fetch(ctx: dict[str, Any]) -> list[dict[str, Any]]:
    hints = search(list(ctx.get("archive_seeds") or []))
    jobs = [lambda h=h: resolve(str(h["identifier"]), h) for h in hints if h.get("identifier")]
    results = net.parallel(jobs, workers=8)
    rows = [r for r in results if isinstance(r, dict)]
    if hints and not rows:
        first_error = next((r for r in results if isinstance(r, Exception)), None)
        raise net.SourceError(str(first_error) if first_error else "no playable items found")
    return rows
