"""Streaming Hub — catalog sources.

A source is a module with ``NAME`` and ``fetch(ctx) -> list[title]``. Sources are additive:
the catalog runs every one that can run (keyless ones always, keyed ones when their key is
stored) and ``aggregate.merge`` folds their output into one entry per film or show.

The title shape every source returns (absent facts stay ``None`` / empty — never guessed):

    id            "<source>:<native id>"
    ids           {"tmdb": int, "imdb": "tt…", "tvmaze": int, "archive": str, "youtube": str}
    title, year, releaseDate, kind ("movie" | "show"), overview, genres, runtime (minutes)
    language, country, poster, backdrop
    ratings       {"tmdb": {"value": 7.8, "scale": 10, "votes": 1234}, …}  one entry per source
    popularity    {"tmdb": float, "archive": downloads, "tvmaze": weight}
    offers        [offer(...)]
    playInApp, playUrl, playKind ("mp4" | "youtube"), video {"width", "height"}, quality
    sources       [NAME]
"""

from __future__ import annotations

import html
import re
from typing import Any, Optional

from .. import providers


def strip_html(text: Optional[str]) -> str:
    plain = re.sub(r"<[^>]+>", " ", text or "")
    return re.sub(r"\s+", " ", html.unescape(plain)).strip()


def quality_from_height(height: Optional[int]) -> Optional[str]:
    if not height:
        return None
    for floor, tier in ((2160, "4k"), (1440, "1440p"), (1080, "1080p"), (720, "720p")):
        if height >= floor:
            return tier
    return "sd"


def offer(
    provider_id: str,
    kind: str,
    *,
    url: str,
    url_kind: str,
    source: str,
    region: Optional[str] = None,
    quality: Optional[str] = None,
) -> dict[str, Any]:
    """One way to watch a title.

    ``kind``     flatrate | free | ads | rent | buy
    ``urlKind``  title (opens the title itself) | listing (a where-to-watch page)
                 | search (the service's own search) | home (just the service)
    ``quality``  only ever set from a measured or source-reported value
    """
    return {
        "provider": provider_id,
        "label": providers.label(provider_id),
        "kind": kind,
        "free": kind in {"free", "ads"},
        "url": url,
        "urlKind": url_kind,
        "region": region,
        "quality": quality,
        "qualityVerified": quality is not None,
        "source": source,
    }


def handoff_url(provider_id: str, title: str) -> tuple[str, str]:
    """The best honest link the hub can build for a service that has no per-title API."""
    from urllib.parse import quote

    p = providers.get(provider_id)
    if p is None:
        return "", "home"
    if p.search:
        return p.search.replace("{q}", quote(title)), "search"
    return p.homepage, "home"


def blank_title(source: str, native_id: Any, kind: str) -> dict[str, Any]:
    return {
        "id": f"{source}:{native_id}",
        "ids": {},
        "title": "",
        "year": None,
        "releaseDate": None,
        "kind": kind,
        "overview": "",
        "genres": [],
        "runtime": None,
        "language": None,
        "country": None,
        "poster": None,
        "backdrop": None,
        "ratings": {},
        "popularity": {},
        "offers": [],
        "playInApp": False,
        "playUrl": None,
        "playKind": None,
        "video": None,
        "quality": None,
        "sources": [source],
    }
