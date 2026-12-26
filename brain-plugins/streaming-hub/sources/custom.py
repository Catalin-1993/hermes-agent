"""Streaming Hub — sources the user adds in Setup.

Only structured sources are supported, because each one publishes what it wants shown:

``youtube``   a channel or playlist, read from YouTube's own Atom feed
``archive``   an Internet Archive collection or a single item, read from archive.org's API
``feed``      any RSS or Atom feed that lists videos (a page is accepted only when it advertises one)

Nothing is scraped: the hub never parses a site's pages for video links. Every request refuses
addresses on private networks (checked on each redirect hop), reads at most ``MAX_BYTES`` and
rejects XML with entity declarations. DNS is resolved once for the check and again by the HTTP
client, so a host that changes its answer between the two is not covered.
"""

from __future__ import annotations

import hashlib
import ipaddress
import re
import socket
import xml.etree.ElementTree as ET
from typing import Any, Optional
from urllib.parse import quote, urljoin, urlparse

import httpx

try:  # hardened parser when installed; the entity check in _xml() covers the stdlib one
    from defusedxml.common import DefusedXmlException
    from defusedxml.ElementTree import fromstring as _fromstring
except ImportError:  # pragma: no cover - depends on the environment

    class DefusedXmlException(Exception):  # type: ignore[no-redef]
        """Stands in so the except clause below is valid; only defusedxml ever raises it."""

    _fromstring = ET.fromstring  # noqa: S314 - _xml() refuses entity declarations first

from .. import net, state
from . import archive, blank_title, offer, strip_html

NAME = "custom"
MAX_SOURCES = 12
MAX_BYTES = 2_000_000
HEAD_BYTES = 1_500_000
MAX_ITEMS = 60
MAX_REDIRECTS = 4
YT_FEED = "https://www.youtube.com/feeds/videos.xml"
FEED_TYPES = ("application/rss+xml", "application/atom+xml")
FEED_ROOTS = ("rss", "feed", "RDF")
SUPPORTED = "a YouTube channel or playlist, an Internet Archive collection, or a link to an RSS/Atom video feed"

_PLAYABLE_EXT = (".mp4", ".m4v", ".webm")
_UC = r"UC[\w-]{22}"
_CHANNEL_SIGNALS = (
    r'<link rel="alternate" type="application/rss\+xml"[^>]*channel_id=(' + _UC + ")",
    r'<link rel="canonical" href="https://www\.youtube\.com/channel/(' + _UC + ')"',
    r'<meta property="og:url" content="https://www\.youtube\.com/channel/(' + _UC + ')"',
    r'<meta itemprop="identifier" content="(' + _UC + ')"',
)


# ---------------------------------------------------------------- safe fetching


def _resolve(host: str) -> list[str]:
    """Addresses ``host`` resolves to. Tests replace this; production uses the system resolver."""
    return [info[4][0] for info in socket.getaddrinfo(host, None)]


def _public(host: str) -> None:
    try:
        addresses = _resolve(host)
    except OSError as exc:
        raise net.SourceError(f"Could not find {host}.") from exc
    for raw in addresses:
        ip = ipaddress.ip_address(raw.split("%")[0])
        if ip.version == 6 and ip.ipv4_mapped:
            ip = ip.ipv4_mapped
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast or ip.is_unspecified:
            raise net.SourceError("That address is on a private network, so it cannot be added.")


def _get(url: str, headers: Optional[dict[str, str]] = None, head_only: bool = False) -> tuple[str, str]:
    """GET ``url`` as text. Returns ``(final_url, text)``; every redirect hop is checked.

    ``head_only`` keeps just the first ``HEAD_BYTES`` instead of failing: enough to read a page's <head>.
    """
    current = url
    base = {"User-Agent": net.USER_AGENT, "Accept": "application/atom+xml, application/rss+xml, application/xml, text/xml, text/html;q=0.8, */*;q=0.5"}
    with httpx.Client(timeout=net.TIMEOUT, headers={**base, **(headers or {})}, follow_redirects=False, transport=net._transport) as c:
        for _ in range(MAX_REDIRECTS + 1):
            parts = urlparse(current)
            if parts.scheme not in ("http", "https") or not parts.hostname:
                raise net.SourceError("Only http and https links can be added.")
            _public(parts.hostname)
            try:
                with c.stream("GET", current) as r:
                    if r.status_code in (301, 302, 303, 307, 308) and r.headers.get("location"):
                        current = urljoin(current, r.headers["location"])
                        continue
                    if r.status_code >= 400:
                        raise net.SourceError(f"HTTP {r.status_code} from {parts.hostname}", status=r.status_code)
                    body = bytearray()
                    for chunk in r.iter_bytes():
                        body.extend(chunk)
                        if head_only and len(body) >= HEAD_BYTES:
                            break
                        if len(body) > MAX_BYTES:
                            raise net.SourceError("That page is too large to read.")
                    return current, bytes(body).decode(r.encoding or "utf-8", errors="replace")
            except httpx.HTTPError as exc:
                raise net.SourceError(f"{type(exc).__name__}: could not reach {parts.hostname}") from exc
    raise net.SourceError("Too many redirects.")


# ---------------------------------------------------------------- xml helpers


def _local(tag: Any) -> str:
    return str(tag).rsplit("}", 1)[-1]


class UnsafeXml(net.SourceError):
    """The document declares entities. Never retried as anything else."""


def _xml(text: str) -> ET.Element:
    if "<!entity" in text.lower():
        raise UnsafeXml("That feed uses XML features that are not allowed.")
    try:
        return _fromstring(re.sub(r"^\s*<\?xml[^>]*\?>", "", text, count=1))
    except DefusedXmlException as exc:
        raise UnsafeXml("That feed uses XML features that are not allowed.") from exc
    except ET.ParseError as exc:
        raise net.SourceError("That link is not a valid feed.") from exc


def _child(el: ET.Element, *names: str) -> Optional[ET.Element]:
    for c in el:
        if _local(c.tag) in names:
            return c
    return None


def _desc(el: ET.Element, *names: str) -> Optional[ET.Element]:
    for c in el.iter():
        if c is not el and _local(c.tag) in names:
            return c
    return None


def _text(el: ET.Element, *names: str) -> str:
    found = _desc(el, *names)
    return (found.text or "").strip() if found is not None else ""


def _year(value: str) -> Optional[int]:
    m = re.search(r"\b(19|20)\d{2}\b", value or "")
    return int(m.group()) if m else None


def _minutes(value: str) -> Optional[int]:
    """iTunes durations come as ``5400`` or ``1:30:00``."""
    if not value:
        return None
    try:
        seconds = 0
        for part in value.split(":"):
            seconds = seconds * 60 + int(float(part))
    except ValueError:
        return None
    return round(seconds / 60) or None


def _entries(root: ET.Element) -> list[ET.Element]:
    return [e for e in root.iter() if _local(e.tag) in ("item", "entry")][:MAX_ITEMS]


def _feed_title(root: ET.Element) -> str:
    channel = _child(root, "channel") if _local(root.tag) != "feed" else root
    holder = channel if channel is not None else root
    node = _child(holder, "title")
    return strip_html(node.text if node is not None else "")[:80]


# ---------------------------------------------------------------- rows


def _offer(src: dict[str, Any], url: str, quality: Optional[str] = None) -> dict[str, Any]:
    o = offer("custom", "free", url=url, url_kind="title", source=NAME, quality=quality)
    o["label"] = src["name"]
    return o


def _link(entry: ET.Element) -> str:
    for c in entry:
        if _local(c.tag) != "link":
            continue
        if c.get("href") and c.get("rel", "alternate") == "alternate":
            return c.get("href", "").strip()
        if c.text and c.text.strip():
            return c.text.strip()
    return ""


def _video_url(entry: ET.Element) -> Optional[str]:
    """A file the video element can play. HLS and DASH are skipped: Chromium cannot play them natively."""
    for c in entry.iter():
        if _local(c.tag) not in ("enclosure", "content", "link"):
            continue
        url = (c.get("url") or c.get("href") or "").strip()
        kind = (c.get("type") or "").lower()
        if not url.startswith(("http://", "https://")):
            continue
        if c.tag and _local(c.tag) == "link" and c.get("rel") != "enclosure":
            continue
        if kind in ("video/mp4", "video/webm", "video/x-m4v") or urlparse(url).path.lower().endswith(_PLAYABLE_EXT):
            return url
    return None


def _thumb(entry: ET.Element) -> Optional[str]:
    for c in entry.iter():
        name = _local(c.tag)
        if name == "thumbnail" and c.get("url"):
            return c.get("url")
        if name == "image" and c.get("href"):
            return c.get("href")
    return None


def _key(src: dict[str, Any], *parts: str) -> str:
    digest = hashlib.sha1("|".join(parts).encode(), usedforsecurity=False).hexdigest()[:12]
    return f"{src['id']}:{digest}"


def feed_rows(root: ET.Element, src: dict[str, Any]) -> list[dict[str, Any]]:
    rows = []
    for entry in _entries(root):
        title = strip_html(_text(entry, "title"))
        if not title:
            continue
        link, video = _link(entry), _video_url(entry)
        if not (link or video):
            continue
        thumb = _thumb(entry)
        row = blank_title(NAME, _key(src, link or video or "", title), "movie")
        row.update(
            title=title,
            year=_year(_text(entry, "pubDate", "published", "updated")),
            overview=strip_html(_text(entry, "description", "summary", "content", "encoded"))[:900],
            runtime=_minutes(_text(entry, "duration")),
            poster=thumb,
            backdrop=thumb,
            playInApp=bool(video),
            playUrl=video,
            playKind="mp4" if video else None,
        )
        row["offers"] = [_offer(src, link or video or "")]
        rows.append(row)
    return rows


def youtube_rows(root: ET.Element, src: dict[str, Any]) -> list[dict[str, Any]]:
    rows = []
    for entry in _entries(root):
        vid, title = _text(entry, "videoId"), strip_html(_text(entry, "title"))
        if not (vid and title and re.fullmatch(r"[\w-]{11}", vid)):
            continue
        thumb = f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg"
        row = blank_title(NAME, _key(src, vid), "movie")
        row.update(
            ids={"youtube": vid},
            title=title,
            year=_year(_text(entry, "published")),
            overview=strip_html(_text(entry, "description"))[:900],
            poster=thumb,
            backdrop=thumb,
            playInApp=True,
            playUrl=f"https://www.youtube.com/embed/{vid}",
            playKind="youtube",
        )
        row["offers"] = [_offer(src, f"https://www.youtube.com/watch?v={vid}")]
        rows.append(row)
    return rows


def archive_rows(src: dict[str, Any]) -> list[dict[str, Any]]:
    ident = src["ref"]
    if src.get("mode") == "item":
        hints = [{"identifier": ident}]
    else:
        params = {
            "q": f"collection:({ident}) AND mediatype:movies",
            "rows": MAX_ITEMS,
            "output": "json",
            "sort[]": "downloads desc",
            "fl[]": ["identifier", "title", "year", "description", "downloads", "subject", "language"],
        }
        hints = list((net.get_json(archive.SEARCH, params, ttl=3600).get("response") or {}).get("docs") or [])
    results = net.parallel([lambda h=h: archive.resolve(str(h["identifier"]), h) for h in hints if h.get("identifier")], workers=8)
    rows = []
    for row in (r for r in results if isinstance(r, dict)):
        first = row["offers"][0] if row.get("offers") else {}
        row["id"] = f"{NAME}:{src['id']}:{row['ids'].get('archive')}"
        row["sources"] = [NAME]
        row["offers"] = [_offer(src, first.get("url") or f"https://archive.org/details/{quote(ident)}", quality=row.get("quality"))]
        rows.append(row)
    return rows


# ---------------------------------------------------------------- loading and describing


def load(src: dict[str, Any]) -> list[dict[str, Any]]:
    if src["kind"] == "archive":
        return archive_rows(src)
    _, text = _get(src["ref"])
    root = _xml(text)
    return youtube_rows(root, src) if src["kind"] == "youtube" else feed_rows(root, src)


def _youtube_feed(url: str) -> str:
    parts = urlparse(url)
    query = dict(p.split("=", 1) for p in parts.query.split("&") if "=" in p)
    if query.get("list"):
        return f"{YT_FEED}?playlist_id={quote(query['list'])}"
    m = re.match(r"^/channel/(" + _UC + ")", parts.path)
    if m:
        return f"{YT_FEED}?channel_id={m.group(1)}"
    if parts.path.startswith(("/@", "/c/", "/user/")):
        _, page = _get(url, headers={"Cookie": "CONSENT=YES+1"}, head_only=True)
        # Only signals that name the page's OWN channel. Ids found in the body (channelId, browseId)
        # also appear for recommended channels, so using them could add the wrong one.
        for pattern in _CHANNEL_SIGNALS:
            found = re.search(pattern, page)
            if found:
                return f"{YT_FEED}?channel_id={found.group(1)}"
        raise net.SourceError("Could not read that channel. Paste its /channel/UC… link or one of its playlists instead.")
    raise net.SourceError("Paste a YouTube channel or playlist link, not a single video.")


def _discover_feed(url: str, page: str) -> Optional[str]:
    for tag in re.findall(r"<link\b[^>]*>", page, flags=re.IGNORECASE):
        if "alternate" in tag.lower() and any(t in tag.lower() for t in FEED_TYPES):
            href = re.search(r'href=["\']([^"\']+)["\']', tag, flags=re.IGNORECASE)
            if href:
                return urljoin(url, href.group(1))
    return None


def describe(url: str) -> dict[str, Any]:
    """Recognise ``url`` and return its source record (without an id). Raises ``SourceError`` when unsupported."""
    url = url.strip()
    parts = urlparse(url if "://" in url else f"https://{url}")
    if parts.scheme not in ("http", "https") or not parts.hostname:
        raise net.SourceError("That does not look like a link.")
    url = parts.geturl()
    host = (parts.hostname or "").lower().removeprefix("www.").removeprefix("m.")

    if host == "youtube.com":
        feed = _youtube_feed(url)
        root = _xml(_get(feed)[1])
        return {"kind": "youtube", "ref": feed, "name": _feed_title(root) or "YouTube", "url": url}

    if host == "archive.org":
        m = re.match(r"^/details/([\w.\-]+)", parts.path)
        if not m:
            raise net.SourceError("Paste an archive.org collection or item link (it contains /details/).")
        ident = m.group(1)
        meta = net.get_json(archive.METADATA.format(id=quote(ident)), ttl=3600)
        kind = ((meta.get("metadata") or {}).get("mediatype") or "")
        if kind not in ("collection", "movies"):
            raise net.SourceError("That archive.org page is not a collection or a video.")
        title = (meta.get("metadata") or {}).get("title")
        title = title[0] if isinstance(title, list) and title else title
        return {"kind": "archive", "mode": "collection" if kind == "collection" else "item", "ref": ident, "name": strip_html(str(title or ident))[:80], "url": url}

    final, text = _get(url)
    root: Optional[ET.Element] = None
    try:
        root = _xml(text)
    except UnsafeXml:
        raise
    except net.SourceError:
        pass  # most pages are not XML at all; they may still advertise a feed
    if root is None or _local(root.tag) not in FEED_ROOTS:
        feed = _discover_feed(final, text)
        if not feed:
            raise net.SourceError(f"No video feed found there. Streaming adds {SUPPORTED}; it does not read ordinary web pages.")
        final, text = _get(feed)
        root = _xml(text)
        if _local(root.tag) not in FEED_ROOTS:
            raise net.SourceError(f"That is not a feed. Streaming adds {SUPPORTED}.")
    return {"kind": "feed", "ref": final, "name": _feed_title(root) or parts.hostname, "url": url}


# ---------------------------------------------------------------- user-facing operations


def add(url: str) -> dict[str, Any]:
    """Validate ``url``, make sure it yields at least one video, and store it."""
    sources = state.custom_sources()
    if len(sources) >= MAX_SOURCES:
        raise net.SourceError(f"You can add up to {MAX_SOURCES} sources. Remove one first.")
    record = describe(url)
    record["id"] = hashlib.sha1(f"{record['kind']}|{record['ref']}".encode(), usedforsecurity=False).hexdigest()[:10]
    if any(s["id"] == record["id"] for s in sources):
        raise net.SourceError("That source is already added.")
    count = len(load(record))
    if not count:
        raise net.SourceError("That source has no videos Streaming can show. Feeds need a playable file or a link per item.")
    state.save_custom_sources([*sources, record])
    return {**record, "count": count}


def remove(source_id: str) -> bool:
    sources = state.custom_sources()
    kept = [s for s in sources if s["id"] != source_id]
    if len(kept) == len(sources):
        return False
    state.save_custom_sources(kept)
    return True


def fetch(ctx: dict[str, Any]) -> list[dict[str, Any]]:
    sources = list(ctx.get("custom_sources") or [])
    if not sources:
        return []
    results = net.parallel([lambda s=s: load(s) for s in sources], workers=4)
    rows: list[dict[str, Any]] = []
    errors: list[str] = []
    for src, result in zip(sources, results):
        if isinstance(result, Exception):
            errors.append(f"{src['name']}: {result}")
        else:
            rows.extend(result)
    if errors and not rows:
        raise net.SourceError("; ".join(errors)[:300])
    return rows
