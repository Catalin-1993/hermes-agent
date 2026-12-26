"""Streaming Hub — shared state between the HTTP router and the agent tools.

Kept in its own module (not in ``plugin_api.py``) because the dashboard imports
the router file with ``spec_from_file_location`` and no package entry; the agent
half must be able to import the SAME objects without doubling them.

Storage under ``$HERMES_HOME/plugin-data/streaming-hub/``:
    tv.json         the live-TV channel index (rebuilt daily from iptv-org)
    config.json     api keys (write-only to the UI), region, which providers are switched on
    watch.json      continue-watching, saved titles, recently opened, taste signals
    catalog.json    the merged catalog plus each source's health (TTL-limited)
    cache/          raw source responses, keyed by a hash that never includes a secret
    found.json      titles met through a live TMDB search, so they can be opened and saved
    commands.json   the agent → page command queue (append-only, capped)
"""

from __future__ import annotations

import json
import os
import threading
import time
from pathlib import Path
from typing import Any, Optional

from . import providers

_LOCK = threading.RLock()
CATALOG_TTL_SECONDS = 6 * 60 * 60
MAX_COMMANDS = 40
MAX_FOUND = 300


# --------------------------------------------------------------------------- paths


def home() -> Path:
    try:
        from hermes_constants import get_hermes_home

        return Path(get_hermes_home())
    except Exception:
        return Path(os.environ.get("HERMES_HOME") or (Path.home() / ".hermes"))


def data_dir() -> Path:
    path = home() / "plugin-data" / "streaming-hub"
    path.mkdir(parents=True, exist_ok=True)
    return path


def _file(name: str) -> Path:
    return data_dir() / name


def _read(name: str, default: Any) -> Any:
    path = _file(name)
    if not path.exists():
        return default
    try:
        with _LOCK, path.open("r", encoding="utf-8") as fh:
            return json.load(fh)
    except Exception:
        return default


def _write(name: str, payload: Any, indent: Optional[int] = 2) -> None:
    path = _file(name)
    tmp = path.with_suffix(".tmp")
    with _LOCK:
        with tmp.open("w", encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False, indent=indent, separators=None if indent else (",", ":"))
        os.chmod(tmp, 0o600)
        tmp.replace(path)


# --------------------------------------------------------------------------- config

REGIONS = {"DE": "Germany", "GB": "United Kingdom", "US": "United States", "RO": "Romania"}
KEY_NAMES = ("tmdb",)

DEFAULT_CONFIG: dict[str, Any] = {
    # The country availability is looked up for. It is a preference, not a location override.
    "regions": list(REGIONS),
    "activeRegion": "RO",
    "language": "en-US",
    # Which providers the hub shows. For a subscription service "enabled" means "I have it";
    # it is a preference the user sets, never a verified account.
    "services": providers.default_services(),
    # API keys live here on disk (0600) and are never returned by the API.
    "keys": {name: "" for name in KEY_NAMES},
    # Sources the user added in Setup: {id, kind, ref, name, url[, mode]}. Public links only, no secrets.
    "customSources": [],
    # The user's own media server: {url, key, userId, name}. The key is as private as the ones above.
    "jellyfin": {},
}


def config() -> dict[str, Any]:
    stored = _read("config.json", {})
    merged = json.loads(json.dumps(DEFAULT_CONFIG))
    for key, value in (stored or {}).items():
        if key == "services" and isinstance(value, dict):
            merged["services"].update(value)
        elif key == "keys" and isinstance(value, dict):
            merged["keys"].update({k: v for k, v in value.items() if k in KEY_NAMES})
        elif key in merged and key != "regions":
            merged[key] = value
    # A provider that no longer exists must not ride along and make every save fail validation.
    merged["services"] = {k: v for k, v in merged["services"].items() if providers.get(k) is not None}
    if merged["activeRegion"] not in REGIONS:
        merged["activeRegion"] = DEFAULT_CONFIG["activeRegion"]
    return merged


def save_config(patch: dict[str, Any]) -> dict[str, Any]:
    current = config()
    for key, value in (patch or {}).items():
        if key == "services" and isinstance(value, dict):
            current["services"].update(value)
        elif key == "keys" and isinstance(value, dict):
            for k, v in value.items():
                if k not in KEY_NAMES:
                    continue
                if isinstance(v, str) and v.strip():
                    current["keys"][k] = v.strip()
                elif v is None:
                    current["keys"][k] = ""
        elif key in DEFAULT_CONFIG and key != "regions":
            current[key] = value
    _write("config.json", current)
    return config()


def public_config() -> dict[str, Any]:
    """The config with secrets replaced by presence flags."""
    cfg = config()
    keys = cfg.get("keys") or {}
    return {
        "regions": [{"code": code, "name": REGIONS[code]} for code in REGIONS],
        "activeRegion": cfg.get("activeRegion"),
        "language": cfg.get("language"),
        "services": cfg.get("services"),
        "keysSet": {name: bool((keys.get(name) or "").strip()) for name in KEY_NAMES},
        "jellyfin": {k: (cfg.get("jellyfin") or {}).get(k) for k in ("name", "url")} if (cfg.get("jellyfin") or {}).get("key") else None,
        "customSources": [{k: s.get(k) for k in ("id", "kind", "name", "url")} for s in custom_sources()],
    }


def custom_sources() -> list[dict[str, Any]]:
    return [s for s in (config().get("customSources") or []) if isinstance(s, dict) and s.get("id") and s.get("ref")]


def save_custom_sources(sources: list[dict[str, Any]]) -> None:
    save_config({"customSources": sources})


def enabled_services() -> list[str]:
    cfg = config()
    return [
        name for name, meta in (cfg.get("services") or {}).items()
        if meta.get("enabled") and providers.get(name) is not None
    ]


# --------------------------------------------------------------------------- catalog


def catalog() -> dict[str, Any]:
    return _read("catalog.json", {"titles": [], "fetchedAt": 0})


def save_catalog(payload: dict[str, Any]) -> None:
    payload = dict(payload or {})
    payload["fetchedAt"] = int(time.time())
    _write("catalog.json", payload)


def found() -> list[dict[str, Any]]:
    """Titles met through a live search that the catalog itself does not list, newest first."""
    return _read("found.json", {"titles": []}).get("titles") or []


def remember_found(rows: list[dict[str, Any]]) -> None:
    fresh = {r["id"] for r in rows}
    with _LOCK:
        saved = set(watch().get("saved") or [])
        older = [r for r in found() if r["id"] not in fresh]
        # A saved title must stay readable however many searches follow it.
        room = max(0, MAX_FOUND - len(rows))
        kept = [r for i, r in enumerate(older) if i < room or r["id"] in saved]
        _write("found.json", {"titles": rows + kept}, indent=None)


def catalog_fresh() -> bool:
    data = catalog()
    return bool(data.get("titles")) and (time.time() - int(data.get("fetchedAt") or 0)) < CATALOG_TTL_SECONDS


# --------------------------------------------------------------------------- live TV


def tv_index() -> dict[str, Any]:
    return _read("tv.json", {})


def save_tv_index(payload: dict[str, Any]) -> None:
    payload = dict(payload or {})
    payload["fetchedAt"] = int(time.time())
    _write("tv.json", payload, indent=None)  # ~10k channels: compact, not pretty-printed


# --------------------------------------------------------------------------- watch


DEFAULT_WATCH: dict[str, Any] = {
    "continue": [],  # most recent first: {id, progress, at}
    "saved": [],
    "recent": [],  # most recent first: {id, at} — titles opened, whether or not they played here
    "hidden": [],
    "taste": {},  # genre -> weight learned from plays/saves
}


def watch() -> dict[str, Any]:
    stored = _read("watch.json", {})
    merged = json.loads(json.dumps(DEFAULT_WATCH))
    merged.update(stored or {})
    return merged


def save_watch(payload: dict[str, Any]) -> None:
    _write("watch.json", payload)


def record_progress(title_id: str, progress: float, genres: Optional[list[str]] = None) -> dict[str, Any]:
    """Upsert a title's position. Only ever called for something that is playing in the hub."""
    data = watch()
    before = next((float(r.get("progress") or 0) for r in data.get("continue", []) if r.get("id") == title_id), None)
    rows = [r for r in data.get("continue", []) if r.get("id") != title_id]
    pct = max(0.0, min(1.0, float(progress or 0)))
    if pct > 0.02:
        rows.insert(0, {"id": title_id, "progress": pct, "at": int(time.time())})
    data["continue"] = rows[:30]
    # Taste moves on two events only — starting a title and finishing it — so a long film
    # reporting its position every few seconds cannot inflate its genres.
    if before is None and pct > 0.02:
        _bump_taste(data, genres, 1.0)
    if pct >= 0.9 and (before or 0) < 0.9:
        _bump_taste(data, genres, 2.0)
    save_watch(data)
    return data


def remove_continue(title_id: str) -> dict[str, Any]:
    data = watch()
    data["continue"] = [r for r in data.get("continue", []) if r.get("id") != title_id]
    save_watch(data)
    return data


def record_opened(title_id: str) -> dict[str, Any]:
    data = watch()
    rows = [r for r in data.get("recent", []) if r.get("id") != title_id]
    rows.insert(0, {"id": title_id, "at": int(time.time())})
    data["recent"] = rows[:30]
    save_watch(data)
    return data


def toggle_saved(title_id: str, genres: Optional[list[str]] = None) -> dict[str, Any]:
    data = watch()
    saved = list(data.get("saved") or [])
    if title_id in saved:
        saved = [t for t in saved if t != title_id]
        delta = -1.0
    else:
        saved = [title_id] + saved
        delta = 2.0
    data["saved"] = saved[:200]
    _bump_taste(data, genres, delta)
    save_watch(data)
    return data


def _bump_taste(data: dict[str, Any], genres: Optional[list[str]], delta: float) -> None:
    if not genres:
        return
    taste = dict(data.get("taste") or {})
    for genre in genres:
        taste[genre] = round(float(taste.get(genre) or 0) + delta, 2)
    data["taste"] = taste


# --------------------------------------------------------------------------- commands


def push_command(kind: str, payload: dict[str, Any]) -> dict[str, Any]:
    """Queue a command the open page consumes over its WebSocket."""
    data = _read("commands.json", {"seq": 0, "items": []})
    data["seq"] = int(data.get("seq") or 0) + 1
    item = {"seq": data["seq"], "kind": kind, "payload": payload or {}, "at": int(time.time())}
    items = list(data.get("items") or [])
    items.append(item)
    data["items"] = items[-MAX_COMMANDS:]
    _write("commands.json", data)
    return item


def commands_since(seq: int) -> tuple[int, list[dict[str, Any]]]:
    data = _read("commands.json", {"seq": 0, "items": []})
    top = int(data.get("seq") or 0)
    since = max(0, int(seq or 0))
    return top, [c for c in (data.get("items") or []) if int(c.get("seq") or 0) > since]


def latest_seq() -> int:
    return int(_read("commands.json", {"seq": 0}).get("seq") or 0)
