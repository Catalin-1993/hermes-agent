"""Streaming Hub — recommendation engine plus the agent's tool handlers.

The same functions back the HTTP page and the agent tools, so "recommend me
something funny" from chat and the dashboard's "Pentru tine" row never disagree.
"""

from __future__ import annotations

import difflib
import re
from typing import Any, Optional

from . import catalog as _catalog
from . import providers, state

# --------------------------------------------------------------------------- text


def _norm(text: str) -> str:
    return re.sub(r"[^a-z0-9 ]+", " ", (text or "").lower()).strip()


def _tokens(text: str) -> set[str]:
    stop = {
        "the", "a", "an", "of", "and", "or", "de", "la", "cu", "in", "on", "for",
        "film", "movie", "show", "vreau", "sa", "să", "imi", "îmi", "ceva", "un", "o",
    }
    return {t for t in _norm(text).split() if t and t not in stop and len(t) > 1}


MIN_LIKENESS = 0.6


def _score_query(row: dict[str, Any], query: str) -> float:
    if not query.strip():
        return 0.0
    q = _norm(query)
    title = _norm(row.get("title") or "")
    score = 0.0
    if q == title:
        score += 100.0
    elif q and q in title:
        score += 40.0 + 10.0 * (len(q) / max(len(title), 1))
    else:
        ratio = difflib.SequenceMatcher(None, q, title).ratio()
        score += ratio * 35.0 if ratio >= MIN_LIKENESS else 0.0  # a typo, not merely the same letters
    q_tokens = _tokens(query)
    if q_tokens:
        haystack = _tokens(
            " ".join(
                [
                    row.get("title") or "",
                    " ".join(row.get("genres") or []),
                    row.get("overview") or "",
                ]
            )
        )
        score += 8.0 * len(q_tokens & haystack)
    for genre in row.get("genres") or []:
        g = _norm(genre)
        if g and g in q:
            score += 12.0
    # A small nudge for quality so ties resolve toward something worth watching.
    score += float(row.get("rankRating") or 0) * 0.4
    return score


# --------------------------------------------------------------------------- taste


def _taste_bonus(row: dict[str, Any], taste: dict[str, float]) -> float:
    if not taste:
        return 0.0
    return sum(float(taste.get(g) or 0) for g in (row.get("genres") or [])) * 1.5


def _provider_filter(rows: list[dict[str, Any]], providers: Optional[list[str]]) -> list[dict[str, Any]]:
    """Fill in ``label``/``free`` on every offer, then optionally keep only some providers."""
    normalized: list[dict[str, Any]] = []
    for row in rows:
        offers = []
        for offer in row.get("offers") or []:
            provider = offer.get("provider") or ""
            kind = offer.get("kind") or "flatrate"
            offers.append(
                {
                    **offer,
                    "provider": provider,
                    "kind": kind,
                    "label": offer.get("label") or providers.label(provider),
                    "free": kind in {"free", "ads"},
                }
            )
        copy = dict(row)
        copy["offers"] = offers
        normalized.append(copy)

    if not providers:
        return normalized
    wanted = {p.strip().lower() for p in providers if p}
    out = []
    for row in normalized:
        offers = [o for o in row["offers"] if o["provider"] in wanted]
        if offers:
            copy = dict(row)
            copy["offers"] = offers
            out.append(copy)
    return out


def _free_only(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    out = []
    for row in rows:
        offers = [o for o in (row.get("offers") or []) if o.get("free")]
        if offers:
            copy = dict(row)
            copy["offers"] = offers
            out.append(copy)
    return out


def _runtime_ok(row: dict[str, Any], max_runtime: Optional[int]) -> bool:
    if not max_runtime:
        return True
    minutes = int(row.get("runtime") or 0)
    return minutes == 0 or minutes <= int(max_runtime)


# --------------------------------------------------------------------------- search


def search(query: str = "", limit: int = 20, providers: Optional[list[str]] = None,
           genre: str = "", free_only: bool = False, max_runtime: Optional[int] = None) -> list[dict[str, Any]]:
    rows = _catalog.filter_enabled(_catalog.titles())
    rows = _provider_filter(rows, providers)
    if free_only:
        rows = _free_only(rows)
    if genre:
        g = _norm(genre)
        rows = [r for r in rows if any(g in _norm(x) for x in (r.get("genres") or []))]
    rows = [r for r in rows if _runtime_ok(r, max_runtime)]
    if not query.strip():
        rows.sort(key=lambda r: (float(r.get("rankRating") or 0), int(r.get("year") or 0)), reverse=True)
        return rows[: max(1, min(int(limit), 100))]
    scored = sorted(rows, key=lambda r: _score_query(r, query), reverse=True)
    return [r for r in scored if _score_query(r, query) > 12.0][: max(1, min(int(limit), 100))]


def recommend(limit: int = 12, providers: Optional[list[str]] = None,
              free_only: bool = False, genre: str = "", max_runtime: Optional[int] = None,
              exclude_continue: bool = True) -> list[dict[str, Any]]:
    watch = state.watch()
    taste = watch.get("taste") or {}
    rows = _catalog.filter_enabled(_catalog.titles())
    rows = _provider_filter(rows, providers)
    if free_only:
        rows = _free_only(rows)
    if genre:
        g = _norm(genre)
        rows = [r for r in rows if any(g in _norm(x) for x in (r.get("genres") or []))]
    rows = [r for r in rows if _runtime_ok(r, max_runtime)]
    if exclude_continue:
        busy = {c.get("id") for c in watch.get("continue") or [] if float(c.get("progress") or 0) < 0.95}
        rows = [r for r in rows if r.get("id") not in busy]

    def score(row: dict[str, Any]) -> float:
        base = float(row.get("rankRating") or 0) * 2.0
        base += _taste_bonus(row, taste)
        base += 6.0 if row.get("playInApp") else 0.0
        year = int(row.get("year") or 0)
        if year >= 2015:
            base += 1.5
        return base

    rows.sort(key=score, reverse=True)
    return rows[: max(1, min(int(limit), 50))]


# --------------------------------------------------------------------------- actions


def _find(title: str) -> Optional[dict[str, Any]]:
    if not title:
        return None
    hits = search(title, limit=5)
    return hits[0] if hits else None


def _pick_offer(row: dict[str, Any]) -> Optional[dict[str, Any]]:
    """Prefer something that plays in-app, then anything the user pays for."""
    offers = row.get("offers") or []
    if not offers:
        return None
    ranked = sorted(
        offers,
        key=lambda o: (
            0 if (row.get("playInApp") and o.get("free")) else 1,
            0 if o.get("kind") in {"flatrate", "free"} else 1,
            o.get("provider") != "archive",
        ),
    )
    return ranked[0]


def play(title: str) -> dict[str, Any]:
    row = _find(title)
    if not row:
        return {"ok": False, "error": f"N-am găsit nimic pentru „{title}”.", "suggestions": [r["title"] for r in search(title, limit=3)]}
    offer = _pick_offer(row)
    in_app = bool(row.get("playInApp") and row.get("playUrl"))
    progress = next(
        (float(c.get("progress") or 0) for c in state.watch().get("continue") or [] if c.get("id") == row.get("id")),
        0.0,
    )
    subtitles = row.get("subtitles") or []
    command = state.push_command(
        "play",
        {
            "titleId": row.get("id"),
            "title": row.get("title"),
            "playUrl": row.get("playUrl"),
            "playKind": row.get("playKind"),
            "inApp": in_app,
            "externalUrl": None if in_app else (offer or {}).get("url"),
            "provider": (offer or {}).get("provider"),
            "resumeAt": progress,
            # The page renders these as <track> elements in its own <video>.
            # Paid titles never get any: the provider's player owns its tracks.
            "subtitles": subtitles if in_app else [],
        },
    )
    return {
        "ok": True,
        "title": row.get("title"),
        "year": row.get("year"),
        "inApp": in_app,
        "url": row.get("playUrl") if in_app else (offer or {}).get("url"),
        "provider": (offer or {}).get("label"),
        "subtitles": [t.get("label") for t in subtitles] if in_app else [],
        "seq": command["seq"],
        "note": (
            "Redă în dashboard."
            if in_app
            else "Se deschide în aplicația/site-ul platformei — nu putem reda conținut DRM în afara playerului lor."
        ),
    }


def summarize(rows: list[dict[str, Any]], limit: int = 10) -> list[dict[str, Any]]:
    """The compact shape tool results carry back to the model."""
    out = []
    for row in rows[:limit]:
        out.append(
            {
                "title": row.get("title"),
                "year": row.get("year"),
                "kind": row.get("kind"),
                "genres": (row.get("genres") or [])[:4],
                "rating": row.get("rating"),
                "runtime": row.get("runtime"),
                "providers": [o.get("provider") for o in row.get("offers") or []],
                "free": any(o.get("free") for o in row.get("offers") or []),
                "playInApp": bool(row.get("playInApp")),
            }
        )
    return out
