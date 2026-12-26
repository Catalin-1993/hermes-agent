"""Live TV: what the index keeps and drops, the honest availability check, and the routes."""

from __future__ import annotations

import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

BASE = "/api/plugins/streaming-hub"

DATA = {
    "countries": [
        {"code": "DE", "name": "Germany", "flag": "🇩🇪", "languages": ["deu"]},
        {"code": "UK", "name": "United Kingdom", "flag": "🇬🇧", "languages": ["eng"]},
        {"code": "RO", "name": "Romania", "flag": "🇷🇴", "languages": ["ron"]},
    ],
    "categories": [{"id": "news", "name": "News"}, {"id": "xxx", "name": "XXX"}, {"id": "music", "name": "Music"}],
    "channels": [
        {"id": "A.de", "name": "Alpha News", "country": "DE", "categories": ["news"], "is_nsfw": False, "closed": None, "website": "https://a.de"},
        {"id": "B.uk", "name": "Beta One", "country": "UK", "categories": ["music"], "is_nsfw": False, "closed": None, "website": None},
        {"id": "C.de", "name": "Closed TV", "country": "DE", "categories": [], "is_nsfw": False, "closed": "2020-01-01", "website": None},
        {"id": "N.de", "name": "Adult TV", "country": "DE", "categories": ["xxx"], "is_nsfw": True, "closed": None, "website": None},
        {"id": "H.ro", "name": "Header TV", "country": "RO", "categories": [], "is_nsfw": False, "closed": None, "website": None},
    ],
    "streams": [
        {"channel": "A.de", "url": "http://a.de/low.m3u8", "quality": "480p", "labels": [], "referrer": None, "user_agent": None},
        {"channel": "A.de", "url": "https://a.de/hd.m3u8", "quality": "1080p", "labels": [], "referrer": None, "user_agent": None},
        {"channel": "A.de", "url": "https://a.de/blocked.m3u8", "quality": "2160p", "labels": ["Geo-blocked"], "referrer": None, "user_agent": None},
        {"channel": "B.uk", "url": "https://b.uk/live.m3u8", "quality": None, "labels": ["Not 24/7"], "referrer": None, "user_agent": None},
        {"channel": "C.de", "url": "https://c.de/x.m3u8", "quality": "720p", "labels": [], "referrer": None, "user_agent": None},
        {"channel": "N.de", "url": "https://n.de/x.m3u8", "quality": "720p", "labels": [], "referrer": None, "user_agent": None},
        {"channel": "H.ro", "url": "https://h.ro/x.m3u8", "quality": "720p", "labels": [], "referrer": "https://h.ro/", "user_agent": None},
        {"channel": None, "url": "https://orphan/x.m3u8", "quality": "720p", "labels": [], "referrer": None, "user_agent": None},
    ],
    "logos": [
        {"channel": "A.de", "feed": None, "url": "https://img/a.png", "width": 200},
        {"channel": "A.de", "feed": "HD", "url": "https://img/a-hd.png", "width": 900},
        {"channel": "B.uk", "feed": None, "url": "http://img/b.png", "width": 100},
    ],
}


def test_index_drops_what_can_never_play_and_says_how_much(hub):
    idx = hub.tv.build_index(DATA)
    assert [c["id"] for c in idx["channels"]] == ["A.de", "B.uk"]
    assert idx["excluded"] == {"adult": 1, "closed": 1, "needsHeaders": 1, "noChannel": 1}
    assert [(c["name"], c["count"]) for c in idx["countries"]] == [("Germany", 1), ("United Kingdom", 1)]


def test_best_stream_prefers_open_https_and_tall_pictures_and_keeps_geo_labels(hub):
    alpha, beta = hub.tv.build_index(DATA)["channels"]
    assert [s["url"] for s in alpha["streams"]] == ["https://a.de/hd.m3u8", "http://a.de/low.m3u8", "https://a.de/blocked.m3u8"]
    assert alpha["quality"] == "1080p" and alpha["geoBlocked"] is False
    assert alpha["logo"] == "https://img/a.png"  # the channel's own logo, not a feed variant
    assert beta["not247"] is True and beta["logo"] is None  # an http logo is dropped, never mixed-content


def test_channel_whose_only_stream_is_geo_blocked_is_listed_as_such(hub):
    data = {**DATA, "streams": [{**DATA["streams"][2], "channel": "A.de"}]}
    (only,) = hub.tv.build_index(data)["channels"]
    assert only["geoBlocked"] is True


def _tv_client(hub):
    hub.state.save_tv_index(hub.tv.build_index(DATA))
    app = FastAPI()
    app.include_router(hub.api().router, prefix=BASE)
    return TestClient(app)


def test_first_run_answers_503_not_an_empty_list(hub, monkeypatch):
    monkeypatch.setattr(hub.tv, "_start_background", lambda: None)
    app = FastAPI()
    app.include_router(hub.api().router, prefix=BASE)
    assert TestClient(app).get(f"{BASE}/tv/countries").status_code == 503


def test_countries_put_the_users_own_first_and_map_gb_to_uk(hub):
    client = _tv_client(hub)
    hub.state.save_config({"activeRegion": "GB"})
    body = client.get(f"{BASE}/tv/countries").json()
    assert body["yours"] == "UK" and body["total"] == 2
    hub.state.save_config({"activeRegion": "RO"})
    assert client.get(f"{BASE}/tv/countries").json()["yours"] is None  # Romania has no playable channel in this data


def test_channels_filter_by_country_category_and_name_and_need_a_scope(hub):
    client = _tv_client(hub)
    assert client.get(f"{BASE}/tv/channels").status_code == 400
    assert client.get(f"{BASE}/tv/channels?q=a").status_code == 400
    assert [c["id"] for c in client.get(f"{BASE}/tv/channels?country=de").json()["items"]] == ["A.de"]
    assert client.get(f"{BASE}/tv/channels?country=DE&category=Music").json()["total"] == 0
    assert [c["id"] for c in client.get(f"{BASE}/tv/channels?q=beta").json()["items"]] == ["B.uk"]
    assert client.get(f"{BASE}/tv/categories?country=DE").json()["items"] == [{"name": "News", "count": 1}]


def _serve(hub, handler):
    hub.net.set_transport(httpx.MockTransport(handler))


def test_check_calls_a_channel_online_only_after_its_playlist_answered(hub):
    client = _tv_client(hub)
    seen = []

    def streams(request: httpx.Request) -> httpx.Response:
        seen.append((str(request.url), request.headers.get("origin")))
        if "a.de" in request.url.host:
            return httpx.Response(200, content=b"#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1\nx.m3u8", headers={"access-control-allow-origin": "*"})
        return httpx.Response(200, content=b"<html>not a playlist</html>")

    _serve(hub, streams)
    out = client.post(f"{BASE}/tv/check", json={"ids": ["A.de", "B.uk", "nope"]}).json()["results"]
    assert out["A.de"]["ok"] is True and out["A.de"]["corsOk"] is True
    assert out["B.uk"]["ok"] is False and "not with an HLS playlist" in out["B.uk"]["error"]
    assert "nope" not in out
    assert seen[0][1] == "null"  # asked the way the page's origin would ask
    assert [url for url, _ in seen].count("https://a.de/hd.m3u8") == 1  # the best stream, once
    n = len(seen)
    client.post(f"{BASE}/tv/check", json={"ids": ["A.de", "B.uk"]})
    assert len(seen) == n  # remembered, not re-probed
    listed = {c["id"]: c["check"] for c in client.get(f"{BASE}/tv/channels?country=DE").json()["items"]}
    assert listed["A.de"]["ok"] is True


def test_a_playlist_the_page_cannot_read_is_reported_as_unplayable_here(hub):
    client = _tv_client(hub)
    _serve(hub, lambda r: httpx.Response(200, content=b"#EXTM3U\n"))
    verdict = client.post(f"{BASE}/tv/check", json={"ids": ["A.de"]}).json()["results"]["A.de"]
    assert verdict["ok"] is True and verdict["corsOk"] is False


def test_an_unreachable_stream_is_offline_with_a_reason(hub):
    client = _tv_client(hub)

    def down(request):
        raise httpx.ConnectError("refused")

    _serve(hub, down)
    verdict = client.post(f"{BASE}/tv/check", json={"ids": ["A.de"]}).json()["results"]["A.de"]
    assert verdict["ok"] is False and verdict["error"]


def test_check_is_capped(hub):
    client = _tv_client(hub)
    _serve(hub, lambda r: httpx.Response(404))
    ids = [f"x{i}" for i in range(100)]
    assert client.post(f"{BASE}/tv/check", json={"ids": ids}).json()["results"] == {}
