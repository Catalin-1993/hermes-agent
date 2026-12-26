"""Streaming Hub — agent tool schemas and handlers."""

from __future__ import annotations

from typing import Any

from . import catalog, engine, providers, state

_PROVIDER_ENUM = [p.id for p in providers.all_providers()]

SCHEMAS: dict[str, dict[str, Any]] = {
    "streaming_search": {
        "name": "streaming_search",
        "description": (
            "Search the Streaming Hub catalog (the user's services + free sources) for movies and shows. "
            "Returns compact rows with title, year, genres, rating, runtime and which providers carry it. "
            "Use this before streaming_play so you pick a real title."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "Free text — title, actor, theme ('film noir', 'timeless sci-fi')."},
                "providers": {
                    "type": "array",
                    "items": {"type": "string", "enum": _PROVIDER_ENUM},
                    "description": "Restrict to these services. Omit for everything the user enabled.",
                },
                "genre": {"type": "string", "description": "Genre substring, e.g. 'Horror', 'Comedy'."},
                "free_only": {"type": "boolean", "description": "Only titles on free/ads-supported sources."},
                "max_runtime": {"type": "integer", "description": "Longest acceptable runtime in minutes."},
                "limit": {"type": "integer", "description": "Max rows (default 15, max 50)."},
            },
            "required": ["query"],
        },
    },
    "streaming_recommend": {
        "name": "streaming_recommend",
        "description": (
            "Ranked recommendations from the Streaming Hub, weighted by the user's taste profile learned "
            "from what they play and save. Use when the user asks what to watch without naming a title."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "providers": {"type": "array", "items": {"type": "string", "enum": _PROVIDER_ENUM}},
                "genre": {"type": "string"},
                "free_only": {"type": "boolean"},
                "max_runtime": {"type": "integer"},
                "limit": {"type": "integer", "description": "Default 10, max 30."},
            },
            "required": [],
        },
    },
    "streaming_play": {
        "name": "streaming_play",
        "description": (
            "Start a title in the Streaming Hub page. Internet Archive films and the hand-picked YouTube titles "
            "play INSIDE the page. Every other service (Netflix, Prime Video, Disney+, Tubi, Pluto TV, ...) can "
            "only be opened in its own app or site, usually at its search page for the title. "
            "Tell the user which of the two happened."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "title": {"type": "string", "description": "Title as the user said it, or a nearby match."},
            },
            "required": ["title"],
        },
    },
    "streaming_status": {
        "name": "streaming_status",
        "description": (
            "Streaming Hub configuration and catalog state: enabled services, active region, the health of "
            "each catalog source (Internet Archive, TVmaze, TMDB), whether a TMDB key is stored, catalog size and age. "
            "Use when the user asks what's connected or why a title is missing."
        ),
        "parameters": {"type": "object", "properties": {}, "required": []},
    },
    "streaming_library": {
        "name": "streaming_library",
        "description": (
            "The user's Streaming Hub library: continue-watching (with progress) and saved titles, plus the "
            "learned taste profile. Use to answer 'where was I', 'ce am salvat', 'ce-mi place'."
        ),
        "parameters": {"type": "object", "properties": {}, "required": []},
    },
}


# --------------------------------------------------------------------------- handlers


def handle_search(query: str = "", **kw: Any) -> dict[str, Any]:
    rows = engine.search(
        query=query or "",
        providers=kw.get("providers"),
        genre=kw.get("genre") or "",
        free_only=bool(kw.get("free_only")),
        max_runtime=kw.get("max_runtime"),
        limit=min(int(kw.get("limit") or 15), 50),
    )
    return {
        "ok": True,
        "count": len(rows),
        "results": engine.summarize(rows),
        "sources": sorted((state.catalog() or {}).get("sources") or {}),
    }


def handle_recommend(**kw: Any) -> dict[str, Any]:
    rows = engine.recommend(
        providers=kw.get("providers"),
        genre=kw.get("genre") or "",
        free_only=bool(kw.get("free_only")),
        max_runtime=kw.get("max_runtime"),
        limit=min(int(kw.get("limit") or 10), 30),
    )
    return {
        "ok": True,
        "count": len(rows),
        "results": engine.summarize(rows),
        "taste": state.watch().get("taste") or {},
    }


def handle_play(title: str = "", **_: Any) -> dict[str, Any]:
    return engine.play(title or "")


def handle_status(**_: Any) -> dict[str, Any]:
    data = state.catalog()
    import time as _t

    age = int(_t.time()) - int(data.get("fetchedAt") or 0)
    return {
        "ok": True,
        "config": state.public_config(),
        "catalog": {
            "sources": data.get("sources") or {},
            "titles": len(data.get("titles") or []),
            "ageSeconds": age if data.get("fetchedAt") else None,
            "region": data.get("region"),
        },
        "learning": {
            "continue": len(state.watch().get("continue") or []),
            "saved": len(state.watch().get("saved") or []),
        },
    }


def handle_library(**_: Any) -> dict[str, Any]:
    watch = state.watch()
    by_id = {row.get("id"): row for row in catalog.titles()}
    cont = []
    for entry in watch.get("continue") or []:
        row = by_id.get(entry.get("id"))
        if not row:
            continue
        cont.append(
            {
                "title": row.get("title"),
                "year": row.get("year"),
                "progressPercent": round(float(entry.get("progress") or 0) * 100),
                "inApp": bool(row.get("playInApp")),
                "resumeUrl": row.get("playUrl") if row.get("playInApp") else None,
            }
        )
    saved = []
    for tid in watch.get("saved") or []:
        row = by_id.get(tid)
        if row:
            saved.append({"title": row.get("title"), "year": row.get("year"), "id": tid})
    return {
        "ok": True,
        "continue": cont,
        "saved": saved,
        "taste": watch.get("taste") or {},
    }


HANDLERS = {
    "streaming_search": handle_search,
    "streaming_recommend": handle_recommend,
    "streaming_play": handle_play,
    "streaming_status": handle_status,
    "streaming_library": handle_library,
}
