"""Streaming Hub — the unified catalog.

``build`` runs every source that can run, records each one's health, and merges the rows.
``refresh`` decides when to do that so a request never waits on the network when a cached
catalog exists: a stale cache is served immediately and rebuilt on a background thread.

Reading the catalog (``titles``) never touches the network.
"""

from __future__ import annotations

import logging
import threading
import time
from typing import Any, Iterable, Optional

from . import aggregate, net, providers, state
from .sources import archive, curated, custom, jellyfin, tmdb, tvmaze

log = logging.getLogger(__name__)

SCHEMA = 2
KEYLESS = (curated, archive, tvmaze, jellyfin, custom)

_build_lock = threading.Lock()
_background: Optional[threading.Thread] = None
_background_lock = threading.Lock()
_again = threading.Event()  # the setup changed while a rebuild ran
_done = threading.Event()  # the thread has decided to stop, though it may still be alive


def tmdb_key() -> str:
    return ((state.config().get("keys") or {}).get("tmdb") or "").strip()


def _run_source(source: Any, ctx: dict[str, Any]) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    started = time.time()
    try:
        rows = source.fetch(ctx)
        return rows, {"ok": True, "count": len(rows), "error": None, "at": int(started)}
    except Exception as exc:  # a source failing is a status, not a crash
        log.warning("streaming-hub source %s failed: %s", source.NAME, exc)
        return [], {"ok": False, "count": 0, "error": str(exc) or type(exc).__name__, "at": int(started)}


def build(previous: Optional[dict[str, Any]] = None) -> dict[str, Any]:
    cfg = state.config()
    region = (cfg.get("activeRegion") or "US").upper()
    key = tmdb_key()
    health: dict[str, Any] = {}

    region_map = None
    if key:
        try:
            region_map = tmdb.region_map(key, region)
        except Exception as exc:
            health["tmdb"] = {"ok": False, "count": 0, "error": str(exc), "at": int(time.time())}

    ctx = {
        "region": region,
        "language": cfg.get("language") or "en-US",
        "tmdb_key": key,
        "region_map": region_map,
        "enabled": state.enabled_services(),
        "archive_seeds": curated.load().get("archiveSeeds") or [],
        "custom_sources": state.custom_sources(),
    }
    active = list(KEYLESS) + ([tmdb] if key and region_map is not None else [])
    results = net.parallel([lambda s=s: _run_source(s, ctx) for s in active], workers=len(active))

    rows: list[dict[str, Any]] = []
    for source, (source_rows, source_health) in zip(active, results):
        health[source.NAME] = source_health
        if not source_health["ok"] and previous:
            # Keep what this source gave last time rather than emptying its shelf on a hiccup.
            source_rows = [r for r in previous.get("titles") or [] if r.get("sources") == [source.NAME]]
            source_health["count"] = len(source_rows)
            source_health["stale"] = bool(source_rows)
        rows.extend(source_rows)
    if not key:
        health["tmdb"] = {"ok": False, "count": 0, "error": None, "skipped": "no key", "at": int(time.time())}

    return {
        "schema": SCHEMA,
        "titles": aggregate.merge(rows),
        "sources": health,
        "region": region,
        "regionMap": region_map,
    }


def _usable(data: dict[str, Any]) -> bool:
    return data.get("schema") == SCHEMA and bool(data.get("titles"))


def _fresh(data: dict[str, Any]) -> bool:
    region = (state.config().get("activeRegion") or "US").upper()
    return _usable(data) and data.get("region") == region and state.catalog_fresh()


def _rebuild() -> dict[str, Any]:
    with _build_lock:
        previous = state.catalog()
        payload = build(previous if _usable(previous) else None)
        state.save_catalog(payload)
        return state.catalog()


def _rebuild_until_current() -> None:
    while True:
        _again.clear()
        _rebuild()
        with _background_lock:
            if not _again.is_set():
                _done.set()
                return


def refresh_in_background(changed: bool = False) -> bool:
    """Start a rebuild unless one is already running. Returns whether it started.

    ``changed``: the setup was just edited, so a rebuild already running read the old one and one more follows it.
    """
    global _background
    with _background_lock:
        if refreshing():
            if changed:
                _again.set()
            return False
        _done.clear()
        _background = threading.Thread(target=_rebuild_until_current, name="streaming-hub-refresh", daemon=True)
        _background.start()
        return True


def refreshing() -> bool:
    return _background is not None and _background.is_alive() and not _done.is_set()


def refresh(force: bool = False) -> dict[str, Any]:
    """The catalog, rebuilt when needed. Blocks only when there is nothing usable to serve."""
    data = state.catalog()
    if not force and _fresh(data):
        return data
    if _usable(data) and not force:
        refresh_in_background()
        return data
    return _rebuild()


def titles(with_found: bool = False) -> list[dict[str, Any]]:
    """The catalog plus saved titles from a live search; ``with_found`` adds every other searched title."""
    rows = refresh().get("titles") or []
    watch = state.watch()
    hidden = set(watch.get("hidden") or [])
    continuing = {row.get("id") for row in watch.get("continue") or []}
    saved = set(watch.get("saved") or [])
    known = {i for row in rows for i in (row.get("id"), *(row.get("aliases") or []))}
    rows = rows + [r for r in state.found() if r["id"] not in known and (with_found or r["id"] in saved)]
    out = []
    for row in rows:
        if row.get("id") in hidden:
            continue
        out.append({**row, "inContinue": row.get("id") in continuing, "saved": row.get("id") in saved})
    return out


def find(title_id: str) -> Optional[dict[str, Any]]:
    """Look a title up by its id or by an id it had before sources were merged."""
    for row in titles(with_found=True):
        if row.get("id") == title_id or title_id in (row.get("aliases") or []):
            return row
    return None


def search_everywhere(query: str, known: list[dict[str, Any]], limit: int) -> list[dict[str, Any]]:
    """Titles named like ``query`` that ``known`` misses, from the whole of TMDB. Empty without a key or an answer."""
    key = tmdb_key()
    if not key or len(query.strip()) < 2:
        return []
    try:
        rows = tmdb.search(key, query.strip(), state.config().get("language") or "en-US")
    except net.SourceError as exc:
        log.warning("streaming-hub: live search failed: %s", exc)
        return []
    shown = {k for row in known for k in aggregate.match_keys(row)}
    listed = {k: row for row in titles() for k in aggregate.match_keys(row)}
    out, new = [], []
    for row in rows:
        keys = aggregate.match_keys(row)
        if shown.intersection(keys):
            continue
        # The catalog may hold it on a service that is switched off; its own entry is the one to open.
        own = next((listed[k] for k in keys if k in listed), None)
        if own is None:
            new.append(aggregate.finalize(row))
        out.append(own or new[-1])
    if new:
        state.remember_found(new)
    return out[:limit]


def filter_enabled(rows: Iterable[dict[str, Any]], keep_unknown: bool = False) -> list[dict[str, Any]]:
    """Keep titles watchable on a switched-on provider, trimming offers to those providers.

    ``keep_unknown`` also keeps titles with no offers at all — availability not known yet.
    """
    enabled = set(state.enabled_services())
    out = []
    for row in rows:
        offers = [o for o in (row.get("offers") or []) if o.get("provider") in enabled]
        if not offers and not (keep_unknown and not row.get("offers")):
            continue
        out.append({**row, "offers": offers})
    return out


def detail(title_id: str) -> Optional[dict[str, Any]]:
    """A title with the facts only worth fetching once it is opened (TMDB credits, offers)."""
    row = find(title_id)
    if row is None:
        return None
    key, tmdb_id = tmdb_key(), (row.get("ids") or {}).get("tmdb")
    if not (key and tmdb_id):
        return row
    cfg = state.config()
    region = (cfg.get("activeRegion") or "US").upper()
    try:
        extra = tmdb.detail(key, "tv" if row.get("kind") == "show" else "movie", int(tmdb_id), region,
                            cfg.get("language") or "en-US")
    except net.SourceError as exc:
        return {**row, "detailError": str(exc)}
    merged = {**row, **{k: v for k, v in extra.items() if k not in {"offers", "ids", "genres", "runtime"}}}
    merged["ids"] = {**(row.get("ids") or {}), **extra["ids"]}
    merged["runtime"] = row.get("runtime") or extra.get("runtime")
    merged["genres"] = row.get("genres") or extra.get("genres") or []
    # TMDB's per-title breakdown replaces its own list-level offers; other sources' stay.
    kept = [o for o in row.get("offers") or [] if o.get("source") != tmdb.NAME]
    merged["offers"] = aggregate.sort_offers(kept + extra["offers"])
    return merged


def provider_statuses() -> list[dict[str, Any]]:
    cfg = state.config()
    data = state.catalog()
    region = (cfg.get("activeRegion") or "US").upper()
    # A map fetched for another country says nothing about this one.
    current = data.get("schema") == SCHEMA and data.get("region") == region
    return [
        providers.describe(
            p,
            services=cfg.get("services") or {},
            region=region,
            region_map=data.get("regionMap") if current else None,
            source_health=data.get("sources") or {},
            tmdb_keyed=bool(tmdb_key()),
        )
        for p in providers.all_providers()
    ]
