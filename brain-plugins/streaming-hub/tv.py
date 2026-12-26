"""Streaming Hub — live TV channels, organised by country.

Source: the iptv-org public database (https://github.com/iptv-org/api), a community-kept
list of channels and the *publicly available* stream addresses their broadcasters or
platforms expose. The hub does not host, rebroadcast or proxy any stream; the page plays the
address directly, exactly as a browser pointed at it would.

What is kept, and what is deliberately left out:

* adult channels and channels marked closed are dropped;
* a stream that needs a special Referer / User-Agent header is dropped — a page cannot set
  those, so listing it would be a channel that can never play;
* streams the database labels ``Geo-blocked`` stay listed with that label and are never
  retried through anything: the hub does not work around regional restrictions.

Whether a channel is up *now* is not in the database, so ``check`` asks the stream itself:
one short request for its playlist, remembered for ``CHECK_TTL``. A channel is only called
online after its playlist answered; a playlist that answers without letting the page read it
(no CORS) is reported as such, because that stream cannot play inside Brain.
"""

from __future__ import annotations

import logging
import threading
import time
from typing import Any, Optional

from . import net, state

log = logging.getLogger(__name__)

API = "https://iptv-org.github.io/api"
SCHEMA = 1
INDEX_TTL = 24 * 3600
CHECK_TTL = 30 * 60
MAX_CHECK = 40
ATTRIBUTION = "Channel list from the iptv-org database (public domain). Streams belong to their broadcasters."

# The hub's region codes -> iptv-org's (it uses UK where ISO has GB).
REGION_TO_COUNTRY = {"GB": "UK"}

_lock = threading.Lock()
_building: Optional[threading.Thread] = None
_memory: dict[str, Any] = {"stamp": None, "index": None}
_checks: dict[str, dict[str, Any]] = {}
_error: Optional[str] = None


def country_for_region(region: str) -> str:
    return REGION_TO_COUNTRY.get(region.upper(), region.upper())


# --------------------------------------------------------------------------- index


def _height(quality: Optional[str]) -> int:
    digits = "".join(ch for ch in (quality or "") if ch.isdigit())
    return int(digits) if digits else 0


def _stream_rank(stream: dict[str, Any]) -> tuple:
    """Best first: not geo-blocked, https, tallest picture."""
    blocked = "Geo-blocked" in (stream.get("labels") or [])
    return (blocked, not stream["url"].startswith("https"), -_height(stream.get("quality")))


def build_index(data: dict[str, Any]) -> dict[str, Any]:
    """Join the four iptv-org tables into one compact structure. Pure: takes parsed JSON."""
    countries = {c["code"]: c for c in data["countries"]}
    categories = {c["id"]: c["name"] for c in data["categories"]}
    channels = {c["id"]: c for c in data["channels"]}
    logos: dict[str, str] = {}
    for logo in sorted(data["logos"], key=lambda l: (l.get("feed") is not None, -(l.get("width") or 0))):
        if logo.get("channel") and logo.get("url") and logo["url"].startswith("https"):
            logos.setdefault(logo["channel"], logo["url"])

    excluded = {"adult": 0, "closed": 0, "needsHeaders": 0, "noChannel": 0}
    streams_by_channel: dict[str, list[dict[str, Any]]] = {}
    for s in data["streams"]:
        ch = channels.get(s.get("channel") or "")
        if ch is None:
            excluded["noChannel"] += 1
        elif ch.get("is_nsfw"):
            excluded["adult"] += 1
        elif ch.get("closed"):
            excluded["closed"] += 1
        elif s.get("referrer") or s.get("user_agent"):
            excluded["needsHeaders"] += 1
        elif s.get("url", "").startswith(("http://", "https://")):
            streams_by_channel.setdefault(s["channel"], []).append(
                {"url": s["url"], "quality": s.get("quality"), "labels": list(s.get("labels") or [])}
            )

    rows = []
    for cid, streams in streams_by_channel.items():
        ch = channels[cid]
        if ch.get("country") not in countries:
            continue
        streams.sort(key=_stream_rank)
        best = streams[0]
        rows.append({
            "id": cid,
            "name": ch["name"],
            "country": ch["country"],
            "categories": [categories[c] for c in ch.get("categories") or [] if c in categories and c != "xxx"],
            "website": ch.get("website"),
            "logo": logos.get(cid),
            "quality": best.get("quality"),
            "geoBlocked": "Geo-blocked" in best["labels"],
            "not247": "Not 24/7" in best["labels"],
            "streams": streams[:3],
        })
    rows.sort(key=lambda r: r["name"].lower())

    counts: dict[str, int] = {}
    for r in rows:
        counts[r["country"]] = counts.get(r["country"], 0) + 1
    country_rows = [
        {"code": code, "name": countries[code]["name"], "flag": countries[code].get("flag") or "",
         "languages": countries[code].get("languages") or [], "count": n}
        for code, n in counts.items()
    ]
    country_rows.sort(key=lambda c: c["name"].lower())
    return {"schema": SCHEMA, "countries": country_rows, "channels": rows, "excluded": excluded}


def _download() -> dict[str, Any]:
    # 4–8 MB each, fetched together; the raw responses are not kept (ttl=0), only the index is.
    names = ("channels", "streams", "countries", "categories", "logos")
    results = net.parallel([lambda n=n: net.get_json(f"{API}/{n}.json") for n in names], workers=5)
    for name, result in zip(names, results):
        if isinstance(result, Exception):
            raise net.SourceError(f"iptv-org {name}: {result}")
    return dict(zip(names, results))


def _rebuild() -> None:
    global _error
    try:
        index = build_index(_download())
        state.save_tv_index(index)
        with _lock:
            _memory.update(stamp=None, index=None)
            _error = None
    except Exception as exc:  # the list keeps serving its last good copy
        log.warning("streaming-hub: channel list refresh failed: %s", exc)
        with _lock:
            _error = str(exc) or type(exc).__name__


def rebuild_now() -> None:
    """Synchronous rebuild (tests, and the explicit refresh route)."""
    _rebuild()


def _start_background() -> None:
    global _building
    with _lock:
        if _building is not None and _building.is_alive():
            return
        _building = threading.Thread(target=_rebuild, name="streaming-hub-tv", daemon=True)
        _building.start()


def building() -> bool:
    return _building is not None and _building.is_alive()


def last_error() -> Optional[str]:
    return _error


def index() -> Optional[dict[str, Any]]:
    """The channel index, or None while the very first download is still running."""
    stored = state.tv_index()
    usable = stored.get("schema") == SCHEMA and bool(stored.get("channels"))
    if not usable or time.time() - int(stored.get("fetchedAt") or 0) > INDEX_TTL:
        _start_background()
    if not usable:
        return None
    with _lock:
        if _memory["stamp"] != stored.get("fetchedAt"):
            _memory.update(stamp=stored.get("fetchedAt"), index=stored)
        return _memory["index"]


# --------------------------------------------------------------------------- queries


def countries(idx: dict[str, Any]) -> list[dict[str, Any]]:
    return idx["countries"]


def categories_for(idx: dict[str, Any], country: str) -> list[dict[str, Any]]:
    counts: dict[str, int] = {}
    for r in idx["channels"]:
        if r["country"] == country:
            for c in r["categories"] or ["Other"]:
                counts[c] = counts.get(c, 0) + 1
    return [{"name": n, "count": c} for n, c in sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))]


def query(idx: dict[str, Any], country: str = "", category: str = "", q: str = "",
          limit: int = 60, offset: int = 0) -> tuple[int, list[dict[str, Any]]]:
    needle = q.strip().lower()
    wanted = category.strip().lower()
    rows = []
    for r in idx["channels"]:
        if country and r["country"] != country:
            continue
        if wanted and wanted not in {c.lower() for c in (r["categories"] or ["Other"])}:
            continue
        if needle and needle not in r["name"].lower():
            continue
        rows.append(r)
    limit, offset = max(1, min(int(limit), 120)), max(0, int(offset))
    return len(rows), [with_check(r) for r in rows[offset: offset + limit]]


def find(idx: dict[str, Any], channel_id: str) -> Optional[dict[str, Any]]:
    return next((r for r in idx["channels"] if r["id"] == channel_id), None)


def with_check(row: dict[str, Any]) -> dict[str, Any]:
    out = dict(row)
    out["check"] = _fresh_check(row["id"])
    return out


# --------------------------------------------------------------------------- liveness


def _fresh_check(channel_id: str) -> Optional[dict[str, Any]]:
    entry = _checks.get(channel_id)
    return entry if entry and time.time() - entry["at"] < CHECK_TTL else None


def probe(url: str) -> dict[str, Any]:
    """Ask a stream for its playlist, as the page would. Nothing is stored but the verdict."""
    started = time.time()
    verdict: dict[str, Any] = {"ok": False, "corsOk": False, "error": None, "at": int(started)}
    try:
        with net.client() as c:
            # The renderer's origin is "null" (file://) or a local one; ask as that.
            with c.stream("GET", url, headers={"Accept": "*/*", "Origin": "null"}, timeout=8.0) as r:
                head = next(r.iter_bytes(2048), b"")
                acao = r.headers.get("access-control-allow-origin")
                if r.status_code >= 400:
                    verdict["error"] = f"HTTP {r.status_code}"
                elif not head.lstrip().startswith(b"#EXTM3U"):
                    verdict["error"] = "Answered, but not with an HLS playlist"
                else:
                    verdict["ok"] = True
                    verdict["corsOk"] = acao in ("*", "null")
                    verdict["cors"] = acao
    except Exception as exc:
        verdict["error"] = f"{type(exc).__name__}: no answer"
    verdict["ms"] = int((time.time() - started) * 1000)
    return verdict


def check(idx: dict[str, Any], ids: list[str]) -> dict[str, dict[str, Any]]:
    """Probe up to ``MAX_CHECK`` channels in parallel, trying each one's best stream."""
    wanted = []
    for cid in ids[:MAX_CHECK]:
        row = find(idx, cid)
        if row is not None and _fresh_check(cid) is None:
            wanted.append(row)
    results = net.parallel([lambda r=r: probe(r["streams"][0]["url"]) for r in wanted], workers=16)
    for row, verdict in zip(wanted, results):
        if isinstance(verdict, Exception):
            verdict = {"ok": False, "corsOk": False, "error": "check failed", "at": int(time.time())}
        _checks[row["id"]] = verdict
    return {cid: _fresh_check(cid) for cid in ids[:MAX_CHECK] if _fresh_check(cid)}


def reset_for_tests() -> None:
    global _error
    _checks.clear()
    _memory.update(stamp=None, index=None)
    _error = None
