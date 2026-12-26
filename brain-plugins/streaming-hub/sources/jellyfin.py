"""Jellyfin — the user's own media server, listed and played inside the hub.

The user gives the server's address and an API key made in Jellyfin (Dashboard → API Keys). Unlike the
links in ``custom``, the address may be on the home network: it is the user's own machine, typed by hand,
and nothing else is ever fetched from it but Jellyfin's API.

The key never enters the catalog. A row carries ``jellyfin://<item id>``, which only ``playback`` turns
into a real address, for the page that is about to play it. Files Chromium can read are played as they
are; the rest go through Jellyfin's own HLS conversion.
"""

from __future__ import annotations

import re
import uuid
from typing import Any, Optional
from urllib.parse import urlencode, urlparse


from .. import net, state
from . import blank_title, offer, quality_from_height

NAME = "jellyfin"
SCHEME = "jellyfin://"
PAGE = 500
MAX_ITEMS = 4000
_CONTAINERS = {"mp4", "m4v", "mov", "webm"}
_VIDEO = {"h264", "vp8", "vp9", "av1"}
_AUDIO = {"aac", "mp3", "opus", "vorbis", "flac"}
_TEXT_SUBS = {"srt", "subrip", "ass", "ssa", "vtt", "webvtt", "mov_text"}
_ID = re.compile(r"^[0-9a-fA-F-]{32,36}$")


def server() -> dict[str, Any]:
    cfg = state.config().get("jellyfin")
    return cfg if isinstance(cfg, dict) and cfg.get("url") and cfg.get("key") else {}


def _headers(key: str) -> dict[str, str]:
    return {"Authorization": f'MediaBrowser Token="{key}"'}


def _get(srv: dict[str, Any], path: str, params: Optional[dict[str, Any]] = None) -> Any:
    return net.get_json(f"{srv['url']}{path}", params, headers=_headers(srv["key"]))


def clean_url(url: str) -> str:
    url = (url or "").strip()
    if url and "://" not in url:
        url = f"http://{url}"
    parts = urlparse(url)
    try:
        port = parts.port
    except ValueError:
        port = None
        parts = parts._replace(netloc="")
    if parts.scheme not in ("http", "https") or not parts.hostname or parts.username or parts.password:
        raise net.SourceError("Give the server's address, for example http://192.168.1.20:8096.")
    host = f"[{parts.hostname}]" if ":" in parts.hostname else parts.hostname
    # A link copied from the browser ends in /web/…; the API lives above it.
    path = re.split(r"/web(?:/|$)", parts.path)[0].rstrip("/")
    return f"{parts.scheme}://{host}{f':{port}' if port else ''}{path}"


def connect(url: str, key: str) -> dict[str, Any]:
    """Check the address and the key, then store them. Raises ``SourceError`` and stores nothing otherwise."""
    srv = {"url": clean_url(url), "key": (key or "").strip()}
    if not re.fullmatch(r"[A-Za-z0-9_-]{8,128}", srv["key"]):
        raise net.SourceError("Paste an API key made in Jellyfin: Dashboard → API Keys.")
    info = _get(srv, "/System/Info/Public")
    if not isinstance(info, dict) or "Version" not in info:
        raise net.SourceError("That address answered, but it is not a Jellyfin server.")
    try:
        users = _get(srv, "/Users")
    except net.SourceError as exc:
        if exc.status in (401, 403):
            raise net.SourceError("Jellyfin did not accept this API key.") from exc
        raise
    if not users:
        raise net.SourceError("That server has no users yet. Finish its setup first.")
    users.sort(key=lambda u: not (u.get("Policy") or {}).get("IsAdministrator"))
    owner = next((u["Id"] for u in users if _opens_library(srv, u["Id"])), None)
    if not owner:
        raise net.SourceError("This API key cannot open the library on that server.")
    srv.update(name=str(info.get("ServerName") or "Jellyfin")[:80], userId=owner)
    state.save_config({"jellyfin": srv, "services": {NAME: {"enabled": True, "paid": False}}})
    return srv


def _opens_library(srv: dict[str, Any], user_id: str) -> bool:
    try:
        return isinstance(_get(srv, "/Items", {"UserId": user_id, "Recursive": "true", "Limit": 1}), dict)
    except net.SourceError as exc:
        if exc.status in (401, 403, 404):
            return False
        raise


def disconnect() -> None:
    state.save_config({"jellyfin": {}})


# --------------------------------------------------------------------------- catalog


def _int(value: Any) -> Optional[int]:
    return int(value) if str(value or "").isdigit() else None


def _streams(source: dict[str, Any], kind: str) -> list[dict[str, Any]]:
    return [s for s in source.get("MediaStreams") or [] if s.get("Type") == kind]


def _image(srv: dict[str, Any], item: str, kind: str, tag: Optional[str], width: int) -> Optional[str]:
    return f"{srv['url']}/Items/{item}/Images/{kind}?maxWidth={width}&tag={tag}" if tag else None


def _row(srv: dict[str, Any], item: dict[str, Any]) -> dict[str, Any]:
    show = item.get("Type") == "Series"
    out = blank_title(NAME, item["Id"], "show" if show else "movie")
    ids = {k.lower(): v for k, v in (item.get("ProviderIds") or {}).items()}
    video = next(iter(_streams((item.get("MediaSources") or [{}])[0], "Video")), {})
    tier = quality_from_height(video.get("Height"))
    link = offer(NAME, "free", url=f"{srv['url']}/web/#/details?id={item['Id']}", url_kind="title", source=NAME, quality=tier)
    link["label"] = srv.get("name") or "Jellyfin"
    out.update(
        ids={k: v for k, v in {"jellyfin": item["Id"], "imdb": ids.get("imdb"), "tmdb": _int(ids.get("tmdb"))}.items() if v},
        title=item.get("Name") or "",
        year=item.get("ProductionYear"),
        releaseDate=(item.get("PremiereDate") or "")[:10] or None,
        overview=item.get("Overview") or "",
        genres=list(item.get("Genres") or []),
        runtime=round(int(item["RunTimeTicks"]) / 600_000_000) or None if item.get("RunTimeTicks") else None,
        poster=_image(srv, item["Id"], "Primary", (item.get("ImageTags") or {}).get("Primary"), 500),
        backdrop=_image(srv, item["Id"], "Backdrop", next(iter(item.get("BackdropImageTags") or []), None), 1280),
        offers=[link],
        playInApp=True,
        playUrl=f"{SCHEME}{item['Id']}",
        playKind="jellyfin-series" if show else "jellyfin",
        quality=tier,
    )
    if video.get("Height"):
        out["video"] = {"width": video.get("Width"), "height": video.get("Height")}
    if item.get("CommunityRating"):
        out["ratings"][NAME] = {"value": float(item["CommunityRating"]), "scale": 10}
    return out


def fetch(ctx: dict[str, Any]) -> list[dict[str, Any]]:
    srv = server()
    if not srv:
        return []
    rows: list[dict[str, Any]] = []
    for start in range(0, MAX_ITEMS, PAGE):
        data = _get(srv, "/Items", {
            "UserId": srv.get("userId"), "Recursive": "true", "IncludeItemTypes": "Movie,Series",
            "Fields": "Overview,Genres,ProviderIds,MediaSources", "SortBy": "DateCreated", "SortOrder": "Descending",
            "StartIndex": start, "Limit": PAGE,
        })
        items = data.get("Items") or []
        rows.extend(_row(srv, item) for item in items if item.get("Id") and item.get("Name"))
        if len(items) < PAGE:
            break
    return rows


# --------------------------------------------------------------------------- playing


def item_id(play_url: Optional[str]) -> Optional[str]:
    value = (play_url or "").removeprefix(SCHEME)
    return value if (play_url or "").startswith(SCHEME) and _ID.fullmatch(value) else None


def episodes(series_id: str) -> list[dict[str, Any]]:
    srv = server()
    if not srv or not _ID.fullmatch(series_id or ""):
        raise net.SourceError("No Jellyfin server is connected.")
    data = _get(srv, f"/Shows/{series_id}/Episodes", {"UserId": srv.get("userId"), "Fields": "Overview"})
    return [
        {
            "id": e["Id"], "title": e.get("Name") or "", "season": e.get("ParentIndexNumber"), "episode": e.get("IndexNumber"),
            "thumb": _image(srv, e["Id"], "Primary", (e.get("ImageTags") or {}).get("Primary"), 400),
            "played": bool((e.get("UserData") or {}).get("Played")),
        }
        for e in data.get("Items") or []
        if e.get("Id") and e.get("LocationType") != "Virtual"  # listed by Jellyfin, but no file on the server
    ]


def first_episode(series_id: str) -> str:
    listed = episodes(series_id)
    if not listed:
        raise net.SourceError("This series has no episodes on your server yet.")
    regular = [e for e in listed if e["season"]] or listed  # season 0 is the extras
    return next((e for e in regular if not e["played"]), regular[0])["id"]


def _direct(source: dict[str, Any]) -> bool:
    containers = set(str(source.get("Container") or "").lower().split(","))
    video, audio = _streams(source, "Video"), _streams(source, "Audio")
    return bool(
        containers & _CONTAINERS and "mkv" not in containers and video
        and str(video[0].get("Codec")).lower() in _VIDEO and int(video[0].get("BitDepth") or 8) == 8
        and all(str(a.get("Codec")).lower() in _AUDIO for a in audio[:1])
    )


def playback(item: str) -> dict[str, Any]:
    """The address the page's own player opens for ``item``, and its text subtitles."""
    srv = server()
    if not srv or not _ID.fullmatch(item or ""):
        raise net.SourceError("No Jellyfin server is connected.")
    info = _get(srv, f"/Items/{item}/PlaybackInfo", {"UserId": srv.get("userId")})
    source = next(iter(info.get("MediaSources") or []), None)
    if source is None:
        raise net.SourceError("Your server has no file for this title.")
    base, media = f"{srv['url']}/Videos/{item}", source["Id"]
    if _direct(source):
        url = f"{base}/stream?{urlencode({'static': 'true', 'MediaSourceId': media, 'ApiKey': srv['key']})}"
    else:
        url = f"{base}/master.m3u8?" + urlencode({
            "MediaSourceId": media, "DeviceId": "brain-streaming", "PlaySessionId": uuid.uuid4().hex,
            "VideoCodec": "h264", "AudioCodec": "aac", "SegmentContainer": "ts", "ApiKey": srv["key"],
        })
    subtitles = [
        {
            "lang": s.get("Language") or f"track-{s['Index']}",
            "label": s.get("DisplayTitle") or s.get("Language") or "Subtitles",
            "url": f"{base}/{media}/Subtitles/{s['Index']}/0/Stream.vtt?{urlencode({'ApiKey': srv['key']})}",
        }
        for s in _streams(source, "Subtitle")
        if str(s.get("Codec")).lower() in _TEXT_SUBS and s.get("Index") is not None
    ]
    return {"playUrl": url, "hls": ".m3u8" in url, "subtitles": subtitles, "itemId": item}
