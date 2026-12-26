"""TVmaze — series metadata and what aired recently. No key.

TVmaze knows a show's *original* network or streaming service, which is not the same as
where it can be watched in the user's country. So this source never creates offers: a show
that only TVmaze knows about is listed with its availability unknown, and gains offers when
TMDB (matched through the IMDb id) reports them.

Data is CC BY-SA; the page credits TVmaze wherever this data is shown.
"""

from __future__ import annotations

import datetime as _dt
from typing import Any, Optional

from .. import net
from . import blank_title, strip_html

NAME = "tvmaze"
API = "https://api.tvmaze.com"
DAYS_BACK = 3
LIMIT = 60
# TVmaze "type" values worth surfacing as a genre the page can build a row from.
_TYPE_GENRES = {"Animation", "Documentary", "Reality", "News", "Sports", "Talk Show", "Game Show"}


def _show_to_title(show: dict[str, Any], episode: Optional[dict[str, Any]]) -> Optional[dict[str, Any]]:
    if not show.get("id") or not show.get("name"):
        return None
    row = blank_title(NAME, show["id"], "show")
    externals = show.get("externals") or {}
    premiered = show.get("premiered") or None
    genres = list(show.get("genres") or [])
    if show.get("type") in _TYPE_GENRES and show["type"] not in genres:
        genres.append(show["type"])
    image = show.get("image") or {}
    home = show.get("webChannel") or show.get("network") or {}
    rating = (show.get("rating") or {}).get("average")

    row.update(
        ids={k: v for k, v in {"tvmaze": show["id"], "imdb": externals.get("imdb"), "tvdb": externals.get("thetvdb")}.items() if v},
        title=show["name"],
        year=int(premiered[:4]) if premiered and premiered[:4].isdigit() else None,
        releaseDate=premiered,
        overview=strip_html(show.get("summary")),
        genres=genres,
        runtime=show.get("averageRuntime") or show.get("runtime"),
        language=show.get("language"),
        country=((home.get("country") or {}).get("code")),
        poster=image.get("original") or image.get("medium"),
        originalNetwork=home.get("name"),
        showStatus=show.get("status"),
    )
    row["posterFallback"] = image.get("medium")
    if rating:
        row["ratings"]["tvmaze"] = {"value": float(rating), "scale": 10, "votes": None}
    if show.get("weight") is not None:
        row["popularity"]["tvmaze"] = show["weight"]
    if episode and episode.get("airdate"):
        row["latestEpisode"] = {
            "season": episode.get("season"),
            "number": episode.get("number"),
            "name": episode.get("name"),
            "airdate": episode.get("airdate"),
        }
    return row


def fetch(ctx: dict[str, Any]) -> list[dict[str, Any]]:
    today = ctx.get("today") or _dt.date.today()
    region = (ctx.get("region") or "US").upper()
    days = [(today - _dt.timedelta(days=n)).isoformat() for n in range(DAYS_BACK)]

    jobs = [lambda d=d: net.get_json(f"{API}/schedule/web", {"date": d}, ttl=6 * 3600) for d in days]
    jobs.append(lambda: net.get_json(f"{API}/schedule", {"country": region, "date": days[0]}, ttl=6 * 3600))
    results = net.parallel(jobs, workers=4)

    answered = [r for r in results if isinstance(r, list)]
    if not answered:
        raise next(r for r in results if isinstance(r, Exception))

    shows: dict[int, dict[str, Any]] = {}
    for episodes in answered:
        for episode in episodes:
            show = (episode.get("_embedded") or {}).get("show") or episode.get("show") or {}
            row = _show_to_title(show, episode)
            if row is None:
                continue
            kept = shows.get(show["id"])
            # Keep the most recently aired episode as the show's "latest".
            if kept is None or (row.get("latestEpisode") or {}).get("airdate", "") > (kept.get("latestEpisode") or {}).get("airdate", ""):
                shows[show["id"]] = row

    ranked = sorted(shows.values(), key=lambda r: r["popularity"].get("tvmaze") or 0, reverse=True)
    return ranked[:LIMIT]
