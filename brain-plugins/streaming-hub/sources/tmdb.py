"""TMDB — film and series metadata, plus per-country availability (JustWatch data).

Needs the user's own TMDB key (v3 key or v4 read token). What it gives the hub:

``region_map``  the live list of services TMDB knows in a country — the hub's only source
                for "is this provider available here"
``fetch``       one ``discover`` request per enabled provider and kind, so availability
                arrives with the list instead of one extra request per title
``search``      one request per name looked up, over everything TMDB knows
``detail``      one request per opened title: cast, director, trailer, seasons, and the
                full subscription / free / ads / rent / buy breakdown

TMDB reports *which* services carry a title, not a link to it and not its resolution, so
offers built here point at the service's own search and never state a quality.
Attribution is a licence condition; ``ATTRIBUTION`` is returned by the API for the page.
"""

from __future__ import annotations

from typing import Any, Optional

from .. import net, providers
from . import blank_title, handoff_url, offer

NAME = "tmdb"
API = "https://api.themoviedb.org/3"
IMG = "https://image.tmdb.org/t/p"
ATTRIBUTION = "Film and series data from TMDB. Availability data from JustWatch, via TMDB."
DAY = 24 * 3600
_KINDS = (("movie", "movie"), ("tv", "show"))
PAGES = 4  # of 20 titles, per service and kind


def _auth(key: str) -> dict[str, Any]:
    """v4 read tokens are JWTs and go in a header; v3 keys go in the query string."""
    key = key.strip()
    if key.startswith("eyJ"):
        return {"headers": {"Authorization": f"Bearer {key}"}}
    return {"secret_params": {"api_key": key}}


def _get(key: str, path: str, params: Optional[dict[str, Any]] = None, ttl: int = 0) -> Any:
    return net.get_json(f"{API}{path}", params, ttl=ttl, **_auth(key))


def check_key(key: str) -> None:
    """Raise ``SourceError`` unless TMDB accepts ``key``. Never cached."""
    try:
        _get(key, "/configuration")
    except net.SourceError as exc:
        if exc.status in (401, 403):
            raise net.SourceError("TMDB rejected this key.", status=exc.status) from exc
        raise


def region_map(key: str, region: str) -> dict[str, list[int]]:
    """Normalized service name -> TMDB provider ids, for the services TMDB lists in ``region``."""
    out: dict[str, list[int]] = {}
    for kind, _ in _KINDS:
        data = _get(key, f"/watch/providers/{kind}", {"watch_region": region}, ttl=DAY)
        for entry in data.get("results") or []:
            name, pid = providers.norm_name(entry.get("provider_name") or ""), entry.get("provider_id")
            if name and pid is not None and int(pid) not in out.setdefault(name, []):
                out[name].append(int(pid))
    return out


def _genres(key: str, language: str) -> dict[str, dict[int, str]]:
    maps: dict[str, dict[int, str]] = {}
    for kind, _ in _KINDS:
        data = _get(key, f"/genre/{kind}/list", {"language": language}, ttl=7 * DAY)
        maps[kind] = {int(g["id"]): g["name"] for g in data.get("genres") or []}
    return maps


def _row(row: dict[str, Any], tmdb_kind: str, kind: str, genres: dict[int, str]) -> Optional[dict[str, Any]]:
    title = row.get("title") or row.get("name")
    if not row.get("id") or not title:
        return None
    date = row.get("release_date") or row.get("first_air_date") or None
    out = blank_title(NAME, f"{tmdb_kind}:{row['id']}", kind)
    out.update(
        ids={"tmdb": int(row["id"])},
        title=title,
        year=int(date[:4]) if date and date[:4].isdigit() else None,
        releaseDate=date,
        overview=row.get("overview") or "",
        genres=[genres[g] for g in row.get("genre_ids") or [] if g in genres],
        language=row.get("original_language"),
        poster=f"{IMG}/w500{row['poster_path']}" if row.get("poster_path") else None,
        backdrop=f"{IMG}/w1280{row['backdrop_path']}" if row.get("backdrop_path") else None,
    )
    if row.get("vote_count"):
        out["ratings"]["tmdb"] = {"value": float(row.get("vote_average") or 0), "scale": 10, "votes": int(row["vote_count"])}
    if row.get("popularity") is not None:
        out["popularity"]["tmdb"] = float(row["popularity"])
    return out


def _monetization(cost: str) -> list[tuple[str, str]]:
    """(TMDB monetization filter, offer kind) pairs to query for a provider's cost model."""
    if cost == "subscription":
        return [("flatrate", "flatrate")]
    if cost == "ads":
        return [("ads|free", "ads")]
    if cost == "free":
        return [("free|ads", "free")]
    return [("flatrate", "flatrate"), ("free|ads", "ads")]


def fetch(ctx: dict[str, Any]) -> list[dict[str, Any]]:
    key, region, language = ctx["tmdb_key"], ctx["region"], ctx.get("language") or "en-US"
    rmap = ctx.get("region_map") or {}
    genre_maps = _genres(key, language)
    enabled = set(ctx.get("enabled") or [])

    jobs = []
    for provider in providers.all_providers():
        ids = providers.tmdb_ids(provider, rmap)
        if provider.id not in enabled or not ids or provider.integration == "native":
            continue
        for types, offer_kind in _monetization(provider.cost):
            for tmdb_kind, kind in _KINDS:
                for page in range(1, PAGES + 1):
                    params = {
                        "watch_region": region, "language": language, "sort_by": "popularity.desc", "page": page,
                        "with_watch_providers": "|".join(str(i) for i in ids),
                        "with_watch_monetization_types": types,
                    }
                    jobs.append((provider.id, offer_kind, tmdb_kind, kind,
                                 lambda k=tmdb_kind, p=params: _get(key, f"/discover/{k}", p, ttl=6 * 3600)))
    for tmdb_kind, kind in _KINDS:
        jobs.append((None, None, tmdb_kind, kind,
                     lambda k=tmdb_kind: _get(key, f"/trending/{k}/week", {"language": language}, ttl=6 * 3600)))

    results = net.parallel([job[-1] for job in jobs], workers=8)
    if results and all(isinstance(r, Exception) for r in results):
        raise results[0]

    titles: dict[str, dict[str, Any]] = {}
    for (provider_id, offer_kind, tmdb_kind, kind, _), data in zip(jobs, results):
        if isinstance(data, Exception):
            continue
        for raw in data.get("results") or []:
            row = _row(raw, tmdb_kind, kind, genre_maps[tmdb_kind])
            if row is None:
                continue
            row = titles.setdefault(row["id"], row)
            if provider_id is None:
                continue  # trending: listed, availability filled in when the title is opened
            if any(o["provider"] == provider_id and o["kind"] == offer_kind for o in row["offers"]):
                continue
            url, url_kind = handoff_url(provider_id, row["title"])
            row["offers"].append(offer(provider_id, offer_kind, url=url, url_kind=url_kind, source=NAME, region=region))
    return list(titles.values())


def search(key: str, query: str, language: str = "en-US") -> list[dict[str, Any]]:
    """Films and series by name from the whole of TMDB. Where each can be watched comes when it is opened."""
    genre_maps = _genres(key, language)
    data = _get(key, "/search/multi", {"query": query, "language": language, "include_adult": "false"}, ttl=DAY)
    kinds = dict(_KINDS)
    rows = [
        _row(raw, raw["media_type"], kinds[raw["media_type"]], genre_maps[raw["media_type"]])
        for raw in data.get("results") or [] if raw.get("media_type") in kinds
    ]
    return [r for r in rows if r]


def detail(key: str, tmdb_kind: str, tmdb_id: int, region: str, language: str = "en-US") -> dict[str, Any]:
    """Everything the detail page needs for one title, in one request, cached for a day."""
    data = _get(
        key, f"/{tmdb_kind}/{tmdb_id}",
        {"language": language, "append_to_response": "credits,videos,watch/providers,external_ids"},
        ttl=DAY,
    )
    credits = data.get("credits") or {}
    videos = [v for v in (data.get("videos") or {}).get("results") or [] if v.get("site") == "YouTube" and v.get("key")]
    videos.sort(key=lambda v: (v.get("type") != "Trailer", not v.get("official")))
    block = ((data.get("watch/providers") or {}).get("results") or {}).get(region) or {}
    by_tmdb_id = providers.match_tmdb(region_map(key, region))

    offers = []
    title = data.get("title") or data.get("name") or ""
    for bucket in ("flatrate", "free", "ads", "rent", "buy"):
        for entry in block.get(bucket) or []:
            provider_id = by_tmdb_id.get(int(entry.get("provider_id") or 0))
            if not provider_id or any(o["provider"] == provider_id and o["kind"] == bucket for o in offers):
                continue
            url, url_kind = handoff_url(provider_id, title)
            offers.append(offer(provider_id, bucket, url=url, url_kind=url_kind, source=NAME, region=region))

    runtime = data.get("runtime") or next(iter(data.get("episode_run_time") or []), None)
    return {
        "ids": {k: v for k, v in {"tmdb": tmdb_id, "imdb": (data.get("external_ids") or {}).get("imdb_id") or data.get("imdb_id")}.items() if v},
        "runtime": runtime,
        "genres": [g["name"] for g in data.get("genres") or []],
        "tagline": data.get("tagline") or None,
        "cast": [{"name": c.get("name"), "role": c.get("character")} for c in (credits.get("cast") or [])[:12]],
        "directors": [c.get("name") for c in credits.get("crew") or [] if c.get("job") == "Director"]
        or [c.get("name") for c in data.get("created_by") or []],
        "trailerYoutubeId": videos[0]["key"] if videos else None,
        "seasons": [
            {"number": s.get("season_number"), "name": s.get("name"), "episodes": s.get("episode_count"), "airDate": s.get("air_date")}
            for s in data.get("seasons") or [] if s.get("season_number")
        ],
        "offers": offers,
        "offersRegion": region,
        "whereToWatchUrl": block.get("link"),
    }
