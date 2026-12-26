"""Hand-picked YouTube titles — official uploads the hub plays through YouTube's embed.

YouTube has no keyless listing API, so this is a short fixed list (``curated.json``). It
carries only what was checked against YouTube itself; there are no ratings or resolutions.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from . import blank_title, offer

NAME = "curated"


def load() -> dict[str, Any]:
    path = Path(__file__).resolve().parent.parent / "curated.json"
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def fetch(ctx: dict[str, Any]) -> list[dict[str, Any]]:
    rows = []
    for item in load().get("youtube") or []:
        vid = item["youtubeId"]
        row = blank_title("yt", vid, item.get("kind") or "movie")
        row.update(
            ids={"youtube": vid},
            title=item["title"],
            year=item.get("year"),
            overview=item.get("overview") or "",
            genres=list(item.get("genres") or []),
            runtime=item.get("runtime"),
            poster=f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg",
            backdrop=f"https://i.ytimg.com/vi/{vid}/maxresdefault.jpg",
            playInApp=True,
            playUrl=f"https://www.youtube.com/embed/{vid}?rel=0",
            playKind="youtube",
            sources=[NAME],
        )
        row["offers"] = [
            offer("youtube", "free", url=f"https://www.youtube.com/watch?v={vid}", url_kind="title", source=NAME)
        ]
        rows.append(row)
    return rows
