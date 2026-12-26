"""Streaming Hub — dashboard backend, mounted at /api/plugins/streaming-hub/.

Routes
    GET    /status            config (secrets as presence flags), catalog + per-source health
    GET    /providers         every provider with its integration type and observed status
    GET    /catalog           hero + continue + rows for the home page
    GET    /titles            paged, filterable list over the merged catalog
    GET    /title/{id}        one title with on-open details (credits, trailer, full offers)
    GET    /tv/countries      countries that have channels, with counts; the user's own first
    GET    /tv/channels       country, category, q, paged — each with its last availability check
    GET    /tv/categories     categories (with counts) inside one country
    POST   /tv/check          probe up to 40 channels' playlists now
    GET    /search            q, providers, genre, freeOnly, maxRuntime
    GET    /recommend         ranked picks (same engine as the agent's streaming_recommend)
    GET    /library           continue-watching, saved, recently opened, taste
    POST   /config            services / region / language / keys (a key is verified before it is stored)
    POST   /keys/test         check a key against its service without storing it
    POST   /sources           add a YouTube channel/playlist, archive.org collection or RSS/Atom feed {url}
    POST   /sources/remove    remove one of those {id}
    GET    /subtitles/status  state of the speech model (idle | loading | ready | error)
    POST   /subtitles/warmup  start loading it (the first use downloads it)
    POST   /jellyfin          connect the user's Jellyfin server {url, key} (checked before it is stored)
    POST   /jellyfin/remove   forget it
    GET    /jellyfin/episodes  episodes of one series on it {series}
    POST   /jellyfin/play     where the page's player opens one episode {itemId}
    POST   /subtitles/chunk    {audio: base64 PCM16 16 kHz, lang: ro|en, prompt} -> caption text
    POST   /play              a title was opened: progress only if it plays in the hub
    POST   /progress          upsert continue-watching {titleId, progress}
    POST   /continue/remove   drop a title from continue-watching
    POST   /save              toggle a title in the saved list
    POST   /refresh           rebuild the catalog now
    GET    /command           poll fallback: commands newer than ?since=
    WS     /events            live command stream (agent → page)

Handlers are plain ``def`` on purpose: FastAPI runs them on its thread pool, so a slow
upstream can never stall the server's event loop. Only the WebSocket is async.
"""

from __future__ import annotations

import asyncio
import base64
import importlib
import importlib.util
import json
import logging
import sys
import time
import types
from pathlib import Path
from typing import Any, Optional

from fastapi import APIRouter, Body, HTTPException, WebSocket, WebSocketDisconnect, status as http_status

log = logging.getLogger(__name__)

_PACKAGE = "hermes_plugins.streaming_hub"


def _package() -> types.ModuleType:
    """The plugin package. The dashboard imports this file on its own, so when the agent
    loader has not put the package in ``sys.modules`` yet, load it from the folder above."""
    try:
        return importlib.import_module(_PACKAGE)
    except ModuleNotFoundError as exc:
        if exc.name not in {_PACKAGE, _PACKAGE.split(".")[0]}:
            raise
    root = Path(__file__).resolve().parent.parent
    parent = _PACKAGE.split(".")[0]
    if parent not in sys.modules:
        namespace = types.ModuleType(parent)
        namespace.__path__ = []  # type: ignore[attr-defined]
        sys.modules[parent] = namespace
    spec = importlib.util.spec_from_file_location(
        _PACKAGE, root / "__init__.py", submodule_search_locations=[str(root)]
    )
    module = importlib.util.module_from_spec(spec)  # type: ignore[arg-type]
    sys.modules[_PACKAGE] = module
    try:
        spec.loader.exec_module(module)  # type: ignore[union-attr]
    except BaseException:
        sys.modules.pop(_PACKAGE, None)
        raise
    return module


_package()
cat = importlib.import_module(f"{_PACKAGE}.catalog")
engine = importlib.import_module(f"{_PACKAGE}.engine")
net = importlib.import_module(f"{_PACKAGE}.net")
tv = importlib.import_module(f"{_PACKAGE}.tv")
providers = importlib.import_module(f"{_PACKAGE}.providers")
state = importlib.import_module(f"{_PACKAGE}.state")
tmdb = importlib.import_module(f"{_PACKAGE}.sources.tmdb")
jellyfin = importlib.import_module(f"{_PACKAGE}.sources.jellyfin")
custom = importlib.import_module(f"{_PACKAGE}.sources.custom")
subtitles = importlib.import_module(f"{_PACKAGE}.subtitles")

router = APIRouter()

POLL_SECONDS = 1.5
TVMAZE_ATTRIBUTION = "Series data from TVmaze (CC BY-SA)."


def _ws_authorized(ws: WebSocket) -> bool:
    """The dashboard's own WebSocket gate. If it cannot be reached the stream stays closed;
    the page's polling fallback keeps working through the authenticated REST routes."""
    try:
        from hermes_cli import web_server_chat as _ws

        return bool(_ws._ws_auth_ok(ws))
    except Exception as exc:
        log.warning("streaming-hub: WebSocket auth gate unavailable, refusing stream: %s", exc)
        return False


def _split(value: Optional[str]) -> Optional[list[str]]:
    if not value:
        return None
    parts = [p.strip() for p in value.split(",") if p.strip()]
    return parts or None


def _as_bool(value: Any) -> bool:
    if isinstance(value, bool):
        return value
    return str(value or "").strip().lower() in {"1", "true", "yes"}


def _title_id(payload: dict[str, Any]) -> str:
    title_id = (payload or {}).get("titleId")
    if not title_id:
        raise HTTPException(status_code=400, detail="titleId is required")
    return str(title_id)


def _plays_here(row: Optional[dict[str, Any]]) -> bool:
    return bool(row and row.get("playInApp") and row.get("playUrl"))


def _tracks_position(row: Optional[dict[str, Any]]) -> bool:
    """Only the hub's own <video> reports a position; an embedded YouTube player does not, and a
    series is many videos under one title."""
    return _plays_here(row) and (row or {}).get("playKind") not in {"youtube", "jellyfin-series"}


# --------------------------------------------------------------------------- reads


def _catalog_state() -> dict[str, Any]:
    data = state.catalog()
    return {
        "titles": len(data.get("titles") or []),
        "ageSeconds": (int(time.time()) - int(data["fetchedAt"])) if data.get("fetchedAt") else None,
        "region": data.get("region"),
        "sources": data.get("sources") or {},
        "refreshing": cat.refreshing(),
    }


@router.get("/status")
def status() -> dict[str, Any]:
    attribution = [TVMAZE_ATTRIBUTION]
    if cat.tmdb_key():
        attribution.insert(0, tmdb.ATTRIBUTION)
    return {
        "ok": True,
        "apiVersion": 5,
        "config": state.public_config(),
        "catalog": _catalog_state(),
        "attribution": attribution,
        "providers": {p.id: p.name for p in providers.all_providers()},
        "latestCommandSeq": state.latest_seq(),
    }


@router.get("/providers")
def get_providers() -> dict[str, Any]:
    return {
        "ok": True,
        "region": state.config().get("activeRegion"),
        "tmdbKeySet": bool(cat.tmdb_key()),
        "items": cat.provider_statuses(),
    }


def _rows_payload(rows: list[dict[str, Any]]) -> dict[str, Any]:
    """Hero, continue-watching and the rows of the home page."""
    watch = state.watch()
    by_id = {row.get("id"): row for row in rows}

    cont = []
    for entry in watch.get("continue") or []:
        row = by_id.get(entry.get("id"))
        # Entries left by the old page for titles whose position was never measured are skipped.
        if _tracks_position(row):
            cont.append({**row, "progress": float(entry.get("progress") or 0)})

    pool = [r for r in rows if r.get("id") not in {c.get("id") for c in cont}]
    ranked = sorted(pool, key=lambda r: float(r.get("rankRating") or 0), reverse=True)
    with_art = [r for r in ranked if r.get("backdrop")]
    hero = (with_art or ranked or rows or [None])[0]

    def carousel(title: str, key: str, items: list[dict[str, Any]]) -> dict[str, Any]:
        return {"key": key, "title": title, "items": items[:30]}

    newest = sorted(pool, key=lambda r: int(r.get("year") or 0), reverse=True)
    groups = [
        carousel("Plays right here", "free-now", [r for r in ranked if _plays_here(r)]),
        carousel("Top rated", "top", [r for r in ranked if r.get("rankRating")]),
        carousel("On your services", "paid", [r for r in ranked if any(not o.get("free") for o in r.get("offers") or [])]),
        carousel("Newest", "new", newest),
    ]
    groups = [g for g in groups if g["items"]]

    genres: dict[str, list[dict[str, Any]]] = {}
    for row in rows:
        for genre in row.get("genres") or []:
            genres.setdefault(genre, []).append(row)
    for genre, items in sorted(genres.items(), key=lambda kv: -len(kv[1]))[:8]:
        if len(items) >= 4:
            groups.append(carousel(genre, f"genre:{genre}", sorted(items, key=lambda r: -float(r.get("rankRating") or 0))))

    return {
        "hero": hero,
        "continue": cont[:20],
        "groups": groups,
        "total": len(rows),
        "sources": (state.catalog() or {}).get("sources") or {},
        "taste": watch.get("taste") or {},
    }


@router.get("/catalog")
def get_catalog(refresh: bool = False) -> dict[str, Any]:
    if refresh:
        cat.refresh(force=True)
    rows = engine._provider_filter(cat.filter_enabled(cat.titles()), None)
    return {"ok": True, **_rows_payload(rows)}


_SORTS = {
    "rank": lambda r: (float(r.get("rankRating") or 0), int(r.get("year") or 0)),
    "new": lambda r: (r.get("releaseDate") or str(r.get("year") or ""), float(r.get("rankRating") or 0)),
    "title": None,
}


@router.get("/titles")
def get_titles(
    kind: str = "",
    provider: str = "",
    genre: str = "",
    freeOnly: str = "false",
    playable: str = "false",
    availability: str = "all",
    sort: str = "rank",
    limit: int = 40,
    offset: int = 0,
) -> dict[str, Any]:
    if sort not in _SORTS:
        raise HTTPException(status_code=400, detail=f"sort must be one of {', '.join(_SORTS)}")
    rows = cat.filter_enabled(cat.titles(), keep_unknown=availability != "known")
    if kind in {"movie", "show"}:
        rows = [r for r in rows if r.get("kind") == kind]
    if provider:
        wanted = set(_split(provider) or [])
        rows = [r for r in rows if wanted & {o.get("provider") for o in r.get("offers") or []}]
    if genre:
        g = genre.strip().lower()
        rows = [r for r in rows if any(g == str(x).lower() for x in r.get("genres") or [])]
    if _as_bool(freeOnly):
        rows = [r for r in rows if any(o.get("free") for o in r.get("offers") or [])]
    if _as_bool(playable):
        rows = [r for r in rows if _plays_here(r)]
    if sort == "title":
        rows.sort(key=lambda r: str(r.get("title") or "").lower())
    else:
        rows.sort(key=_SORTS[sort], reverse=True)
    limit, offset = max(1, min(int(limit), 60)), max(0, int(offset))
    return {"ok": True, "total": len(rows), "offset": offset, "limit": limit, "items": rows[offset: offset + limit]}


@router.get("/title/{title_id:path}")
def get_title(title_id: str) -> dict[str, Any]:
    row = cat.detail(title_id)
    if row is None:
        raise HTTPException(status_code=404, detail="No such title in the catalog")
    entry = next((c for c in state.watch().get("continue") or [] if c.get("id") == row.get("id")), None)
    return {"ok": True, "title": {**row, "progress": float((entry or {}).get("progress") or 0)}}


@router.get("/search")
def get_search(
    q: str = "",
    providers: str = "",
    genre: str = "",
    freeOnly: str = "false",
    maxRuntime: Optional[int] = None,
    limit: int = 24,
) -> dict[str, Any]:
    rows = engine.search(
        query=q,
        providers=_split(providers),
        genre=genre,
        free_only=_as_bool(freeOnly),
        max_runtime=maxRuntime,
        limit=limit,
    )
    if not (providers or genre or maxRuntime or _as_bool(freeOnly)):
        everywhere = rows + cat.search_everywhere(q, rows, limit)
        rows = sorted(everywhere, key=lambda r: engine._score_query(r, q), reverse=True)
    return {"ok": True, "count": len(rows), "items": rows}


@router.get("/recommend")
def get_recommend(
    providers: str = "",
    genre: str = "",
    freeOnly: str = "false",
    maxRuntime: Optional[int] = None,
    limit: int = 18,
) -> dict[str, Any]:
    rows = engine.recommend(
        providers=_split(providers),
        genre=genre,
        free_only=_as_bool(freeOnly),
        max_runtime=maxRuntime,
        limit=limit,
    )
    return {"ok": True, "count": len(rows), "items": rows, "taste": state.watch().get("taste") or {}}


@router.get("/library")
def get_library() -> dict[str, Any]:
    watch = state.watch()
    by_id = {row.get("id"): row for row in cat.titles()}
    cont = [
        {**by_id[e["id"]], "progress": float(e.get("progress") or 0)}
        for e in watch.get("continue") or [] if _tracks_position(by_id.get(e.get("id")))
    ]
    saved = [by_id[t] for t in (watch.get("saved") or []) if t in by_id]
    recent = [by_id[e["id"]] for e in watch.get("recent") or [] if e.get("id") in by_id]
    return {"ok": True, "continue": cont, "saved": saved, "recent": recent, "taste": watch.get("taste") or {}}


# --------------------------------------------------------------------------- live TV


def _tv_index() -> dict[str, Any]:
    idx = tv.index()
    if idx is None:
        # First run: the list is downloaded in the background; the page polls until it is there.
        raise HTTPException(status_code=503, detail=tv.last_error() or "The channel list is still downloading.")
    return idx


@router.get("/tv/countries")
def get_tv_countries() -> dict[str, Any]:
    idx = _tv_index()
    yours = tv.country_for_region(str(state.config().get("activeRegion") or ""))
    return {
        "ok": True,
        "yours": yours if any(c["code"] == yours for c in idx["countries"]) else None,
        "items": idx["countries"],
        "total": len(idx["channels"]),
        "excluded": idx.get("excluded"),
        "updatedAt": idx.get("fetchedAt"),
        "refreshing": tv.building(),
        "attribution": tv.ATTRIBUTION,
    }


@router.get("/tv/categories")
def get_tv_categories(country: str) -> dict[str, Any]:
    return {"ok": True, "items": tv.categories_for(_tv_index(), country.upper())}


@router.get("/tv/channels")
def get_tv_channels(country: str = "", category: str = "", q: str = "", limit: int = 60, offset: int = 0) -> dict[str, Any]:
    if not country and len(q.strip()) < 2:
        raise HTTPException(status_code=400, detail="Give a country, or at least two letters to search")
    total, items = tv.query(_tv_index(), country.upper(), category, q, limit, offset)
    return {"ok": True, "total": total, "offset": max(0, int(offset)), "items": items}


@router.post("/tv/check")
def post_tv_check(payload: dict[str, Any] = Body(default_factory=dict)) -> dict[str, Any]:
    ids = [str(i) for i in (payload or {}).get("ids") or [] if i][: tv.MAX_CHECK]
    return {"ok": True, "results": tv.check(_tv_index(), ids)}


# --------------------------------------------------------------------------- writes


def _verify_key(name: str, value: str) -> None:
    """Raise an HTTP error unless the service accepts ``value``. Nothing is stored here."""
    if name != "tmdb":
        raise HTTPException(status_code=400, detail=f"Unknown key: {name}")
    try:
        tmdb.check_key(value)
    except net.SourceError as exc:
        if exc.status in (401, 403):
            raise HTTPException(status_code=400, detail="TMDB rejected this key.") from exc
        raise HTTPException(status_code=502, detail=f"Could not verify the key: {exc}") from exc


@router.post("/keys/test")
def post_keys_test(payload: dict[str, Any] = Body(default_factory=dict)) -> dict[str, Any]:
    name = str((payload or {}).get("name") or "tmdb")
    value = str((payload or {}).get("value") or "").strip() or (cat.tmdb_key() if name == "tmdb" else "")
    if not value:
        return {"ok": False, "error": "No key to test."}
    try:
        _verify_key(name, value)
    except HTTPException as exc:
        return {"ok": False, "error": exc.detail}
    return {"ok": True}


@router.get("/subtitles/status")
def get_subtitles_status() -> dict[str, Any]:
    return {"ok": True, **subtitles.status(), "targets": subtitles.TARGETS}


@router.post("/subtitles/warmup")
def post_subtitles_warmup() -> dict[str, Any]:
    return {"ok": True, **subtitles.warm_up()}


@router.post("/subtitles/chunk")
def post_subtitles_chunk(payload: dict[str, Any] = Body(default_factory=dict)) -> dict[str, Any]:
    lang = str((payload or {}).get("lang") or "")
    if lang not in subtitles.TARGETS:
        raise HTTPException(status_code=400, detail=f"lang must be one of {', '.join(subtitles.TARGETS)}")
    try:
        pcm = base64.b64decode(str((payload or {}).get("audio") or ""), validate=True)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="audio must be base64") from exc
    if len(pcm) > subtitles.MAX_SECONDS * subtitles.RATE * 2:
        raise HTTPException(status_code=413, detail=f"send at most {subtitles.MAX_SECONDS} seconds at a time")
    if len(pcm) < subtitles.RATE:  # under half a second of 16-bit audio: nothing to caption
        return {"ok": True, "text": "", "spoken": "", "translated": False}
    try:
        return {"ok": True, **subtitles.transcribe(pcm, lang, str((payload or {}).get("prompt") or "")[:300])}
    except subtitles.NotReady:
        raise HTTPException(status_code=503, detail="Subtitles are still getting ready.") from None
    except Exception as exc:
        log.warning("subtitles failed: %s", exc)
        raise HTTPException(status_code=500, detail=f"Could not caption that: {exc}") from exc


def _jellyfin(call: Any) -> Any:
    try:
        return call()
    except net.SourceError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.post("/jellyfin")
def post_jellyfin(payload: dict[str, Any] = Body(default_factory=dict)) -> dict[str, Any]:
    try:
        jellyfin.connect(str((payload or {}).get("url") or ""), str((payload or {}).get("key") or ""))
    except net.SourceError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    cat.refresh_in_background(changed=True)
    return {"ok": True, "config": state.public_config()}


@router.post("/jellyfin/remove")
def post_jellyfin_remove() -> dict[str, Any]:
    jellyfin.disconnect()
    cat.refresh_in_background(changed=True)
    return {"ok": True, "config": state.public_config()}


@router.get("/jellyfin/episodes")
def get_jellyfin_episodes(series: str) -> dict[str, Any]:
    return {"ok": True, "items": _jellyfin(lambda: jellyfin.episodes(series))}


@router.post("/jellyfin/play")
def post_jellyfin_play(payload: dict[str, Any] = Body(default_factory=dict)) -> dict[str, Any]:
    return {"ok": True, **_jellyfin(lambda: jellyfin.playback(str((payload or {}).get("itemId") or "")))}


@router.post("/sources")
def post_source(payload: dict[str, Any] = Body(default_factory=dict)) -> dict[str, Any]:
    url = str((payload or {}).get("url") or "").strip()
    if not url:
        raise HTTPException(status_code=400, detail="Paste a link first.")
    try:
        record = custom.add(url)
    except net.SourceError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    cat.refresh_in_background(changed=True)
    return {"ok": True, "source": {k: record.get(k) for k in ("id", "kind", "name", "url", "count")}, "config": state.public_config()}


@router.post("/sources/remove")
def post_source_remove(payload: dict[str, Any] = Body(default_factory=dict)) -> dict[str, Any]:
    if not custom.remove(str((payload or {}).get("id") or "")):
        raise HTTPException(status_code=404, detail="No such source.")
    cat.refresh_in_background(changed=True)
    return {"ok": True, "config": state.public_config()}


@router.post("/config")
def post_config(payload: dict[str, Any] = Body(default_factory=dict)) -> dict[str, Any]:
    allowed = {"services", "activeRegion", "language", "keys"}
    patch = {k: v for k, v in (payload or {}).items() if k in allowed}
    if "activeRegion" in patch and patch["activeRegion"] not in state.REGIONS:
        raise HTTPException(status_code=400, detail=f"activeRegion must be one of {', '.join(state.REGIONS)}")
    if isinstance(patch.get("services"), dict):
        unknown = [name for name in patch["services"] if providers.get(name) is None]
        if unknown:
            raise HTTPException(status_code=400, detail=f"Unknown provider: {', '.join(unknown)}")
    # A key is stored only after the service has accepted it.
    for name, value in (patch.get("keys") or {}).items():
        if isinstance(value, str) and value.strip():
            _verify_key(name, value.strip())
    state.save_config(patch)
    if patch:
        cat.refresh_in_background(changed=True)
    return {"ok": True, "config": state.public_config(), "refreshing": cat.refreshing()}


@router.post("/play")
def post_play(payload: dict[str, Any] = Body(default_factory=dict)) -> dict[str, Any]:
    title_id = _title_id(payload)
    row = cat.find(title_id)
    if row is None:
        raise HTTPException(status_code=404, detail="No such title in the catalog")
    state.record_opened(row["id"])
    # Something handed off to another app, or playing in an embed, has no position the hub
    # can see — so it is remembered as opened, never as partly watched.
    if _tracks_position(row):
        state.record_progress(row["id"], float((payload or {}).get("progress") or 0.03), row.get("genres"))
    # The catalog never holds a Jellyfin address: it carries the server's key, so it is made here, when asked for.
    stream: dict[str, Any] = {}
    item = jellyfin.item_id(row.get("playUrl"))
    if item:
        series = row.get("playKind") == "jellyfin-series"
        stream = _jellyfin(lambda: jellyfin.playback(jellyfin.first_episode(item) if series else item))
    return {"ok": True, **stream, "tracksPosition": _tracks_position(row), "continue": (state.watch().get("continue") or [])[:20]}


@router.post("/progress")
def post_progress(payload: dict[str, Any] = Body(default_factory=dict)) -> dict[str, Any]:
    title_id = _title_id(payload)
    row = cat.find(title_id)
    if not _tracks_position(row):
        raise HTTPException(status_code=409, detail="This title does not play in the hub's own player")
    data = state.record_progress(row["id"], float((payload or {}).get("progress") or 0), row.get("genres"))
    return {"ok": True, "progress": next((c for c in data["continue"] if c["id"] == row["id"]), None)}


@router.post("/continue/remove")
def post_continue_remove(payload: dict[str, Any] = Body(default_factory=dict)) -> dict[str, Any]:
    data = state.remove_continue(_title_id(payload))
    return {"ok": True, "continue": (data.get("continue") or [])[:20]}


@router.post("/save")
def post_save(payload: dict[str, Any] = Body(default_factory=dict)) -> dict[str, Any]:
    title_id = _title_id(payload)
    row = cat.find(title_id)
    if row is None:
        raise HTTPException(status_code=404, detail="No such title in the catalog")
    data = state.toggle_saved(row["id"], row.get("genres"))
    return {"ok": True, "saved": data.get("saved") or [], "isSaved": row["id"] in (data.get("saved") or [])}


@router.post("/refresh")
def post_refresh() -> dict[str, Any]:
    cat.refresh(force=True)
    return {"ok": True, "catalog": _catalog_state()}


# --------------------------------------------------------------------------- commands


@router.get("/command")
def get_command(since: int = 0) -> dict[str, Any]:
    top, items = state.commands_since(since)
    return {"ok": True, "seq": top, "items": items}


@router.websocket("/events")
async def stream_commands(ws: WebSocket):
    if not _ws_authorized(ws):
        await ws.close(code=http_status.WS_1008_POLICY_VIOLATION)
        return
    await ws.accept()
    try:
        since = int(ws.query_params.get("since") or state.latest_seq())
    except ValueError:
        since = state.latest_seq()
    try:
        await ws.send_json({"type": "hello", "seq": since})
        while True:
            try:
                msg = await asyncio.wait_for(ws.receive_text(), timeout=POLL_SECONDS)
                if msg == "ping":
                    await ws.send_json({"type": "pong"})
                    continue
                try:
                    frame = json.loads(msg)
                except ValueError:
                    frame = {}
                if isinstance(frame, dict) and "cursor" in frame:
                    since = int(frame["cursor"])
            except TimeoutError:
                pass  # no client frame — poll for new commands
            top, items = await asyncio.to_thread(state.commands_since, since)
            if items:
                since = top
                await ws.send_json({"type": "commands", "seq": top, "items": items})
    except (WebSocketDisconnect, asyncio.CancelledError):
        return
    except Exception as exc:  # never crash the dashboard worker
        log.warning("streaming-hub event stream error: %s", exc)
        try:
            await ws.close()
        except Exception:
            pass
