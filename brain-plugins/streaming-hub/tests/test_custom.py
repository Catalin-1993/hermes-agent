"""Behaviour contracts for sources the user adds: what is recognised, what is refused, and what
reaches the catalog. Network is an httpx.MockTransport; DNS is replaced so no test resolves a name."""

from __future__ import annotations

import importlib

import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

BASE = "/api/plugins/streaming-hub"
PUBLIC = ["93.184.216.34"]

RSS = """<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">
<channel><title>My Channel</title>
<item><title>Short film</title><link>https://films.example/a</link><description>&lt;b&gt;Hello&lt;/b&gt; there</description>
<pubDate>Mon, 01 Jan 2024 10:00:00 GMT</pubDate><enclosure url="https://cdn.example/a.mp4" type="video/mp4"/>
<media:thumbnail url="https://cdn.example/a.jpg"/><itunes:duration>1:30:00</itunes:duration></item>
<item><title>Link only</title><link>https://films.example/b</link></item>
<item><title>No link at all</title></item>
<item><title>Stream only</title><link>https://films.example/c</link><enclosure url="https://cdn.example/c.m3u8" type="application/x-mpegURL"/></item>
</channel></rss>"""

ATOM_YT = """<?xml version="1.0"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom">
<title>Cool Channel</title>
<entry><yt:videoId>dQw4w9WgXcQ</yt:videoId><title>Video one</title><published>2023-05-01T10:00:00+00:00</published>
<media:group><media:description>A description</media:description></media:group></entry>
<entry><yt:videoId>bad id</yt:videoId><title>Broken</title></entry>
</feed>"""


@pytest.fixture
def custom(hub, monkeypatch):
    module = importlib.import_module("hermes_plugins.streaming_hub.sources.custom")
    monkeypatch.setattr(module, "_resolve", lambda host: PUBLIC)
    monkeypatch.setattr(hub.catalog, "refresh_in_background", lambda **_: True)
    return module


def serve(hub, routes):
    """Answer by exact URL prefix; anything else is a 404."""

    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        for prefix, response in routes.items():
            if url.startswith(prefix):
                return response(request) if callable(response) else response
        return httpx.Response(404)

    hub.net.set_transport(httpx.MockTransport(handler))


def xml(text):
    return httpx.Response(200, text=text, headers={"content-type": "application/xml"})


@pytest.fixture
def api(hub, custom):
    app = FastAPI()
    app.include_router(hub.api().router, prefix=BASE)
    return TestClient(app)


# ---------------------------------------------------------------- feeds


def test_a_feed_lists_playable_files_and_link_only_items_but_nothing_it_cannot_open(hub, custom):
    serve(hub, {"https://films.example/feed": xml(RSS)})
    record = custom.describe("https://films.example/feed")
    assert record["kind"] == "feed" and record["name"] == "My Channel"
    rows = custom.load({**record, "id": "s1"})
    assert [r["title"] for r in rows] == ["Short film", "Link only", "Stream only"]
    film, link_only, hls = rows
    assert film["playInApp"] and film["playUrl"] == "https://cdn.example/a.mp4" and film["runtime"] == 90 and film["year"] == 2024
    assert film["overview"] == "Hello there" and film["poster"] == "https://cdn.example/a.jpg"
    assert not link_only["playInApp"] and link_only["offers"][0]["url"] == "https://films.example/b"
    assert not hls["playInApp"], "HLS cannot play in a video element, so it is a link, not a stream"
    assert film["offers"][0]["provider"] == "custom" and film["offers"][0]["label"] == "My Channel"


def test_a_page_is_accepted_only_when_it_advertises_a_feed(hub, custom):
    page = '<html><head><link rel="alternate" type="application/rss+xml" href="/feed.xml"></head></html>'
    serve(hub, {"https://films.example/feed.xml": xml(RSS), "https://films.example": httpx.Response(200, text=page)})
    assert custom.describe("https://films.example/")["ref"] == "https://films.example/feed.xml"

    serve(hub, {"https://plain.example": httpx.Response(200, text="<html><body><a href='/movie.mp4'>watch</a></body></html>")})
    with pytest.raises(hub.net.SourceError, match="does not read ordinary web pages"):
        custom.describe("https://plain.example/")


def test_youtube_feed_rows_use_the_embedded_player(hub, custom):
    serve(hub, {"https://www.youtube.com/feeds/videos.xml": xml(ATOM_YT)})
    record = custom.describe("https://www.youtube.com/channel/UC" + "a" * 22)
    assert record["kind"] == "youtube" and record["name"] == "Cool Channel"
    rows = custom.load({**record, "id": "s1"})
    assert len(rows) == 1, "an entry without a valid video id is dropped"
    row = rows[0]
    assert row["playUrl"] == "https://www.youtube.com/embed/dQw4w9WgXcQ" and row["playKind"] == "youtube"
    assert row["ids"] == {"youtube": "dQw4w9WgXcQ"} and row["year"] == 2023


def test_a_single_youtube_video_is_not_a_source(hub, custom):
    with pytest.raises(hub.net.SourceError, match="channel or playlist"):
        custom.describe("https://www.youtube.com/watch?v=dQw4w9WgXcQ")


# ---------------------------------------------------------------- refusals


@pytest.mark.parametrize("url", ["http://127.0.0.1/feed", "http://localhost/feed", "http://192.168.1.5/feed", "http://[::1]/feed", "ftp://films.example/feed"])
def test_private_addresses_and_other_schemes_are_refused(hub, url):
    hub.net.set_transport(httpx.MockTransport(lambda r: pytest.fail("a refused address must never be requested")))
    custom = importlib.import_module("hermes_plugins.streaming_hub.sources.custom")
    with pytest.raises(hub.net.SourceError):
        custom.describe(url)


def test_a_redirect_to_a_private_address_is_refused(hub, custom, monkeypatch):
    monkeypatch.setattr(custom, "_resolve", lambda host: ["10.0.0.5"] if host == "10.0.0.5" else PUBLIC)
    serve(hub, {"https://films.example/feed": httpx.Response(302, headers={"location": "http://10.0.0.5/secret"})})
    with pytest.raises(hub.net.SourceError, match="private network"):
        custom.describe("https://films.example/feed")


def test_xml_with_entity_declarations_is_refused(hub, custom):
    bomb = '<?xml version="1.0"?><!DOCTYPE x [<!ENTITY a "aaaa">]><rss><channel><title>&a;</title></channel></rss>'
    serve(hub, {"https://films.example/feed": xml(bomb)})
    with pytest.raises(hub.net.SourceError, match="not allowed"):
        custom.describe("https://films.example/feed")


def test_an_oversized_answer_is_refused(hub, custom, monkeypatch):
    monkeypatch.setattr(custom, "MAX_BYTES", 100)
    serve(hub, {"https://films.example/feed": xml(RSS)})
    with pytest.raises(hub.net.SourceError, match="too large"):
        custom.describe("https://films.example/feed")


# ---------------------------------------------------------------- internet archive


def archive_routes():
    item = {
        "metadata": {"title": "Night of the Living Dead", "year": "1968", "mediatype": "movies"},
        "files": [{"name": "n.mp4", "height": "1080", "width": "1920", "length": "5760"}],
    }
    return {
        "https://archive.org/metadata/mycoll": httpx.Response(200, json={"metadata": {"mediatype": "collection", "title": "My Collection"}}),
        "https://archive.org/metadata/film1": httpx.Response(200, json=item),
        "https://archive.org/advancedsearch.php": httpx.Response(200, json={"response": {"docs": [{"identifier": "film1", "title": "Night"}]}}),
    }


def test_an_archive_collection_yields_titles_that_play_here_with_their_measured_quality(hub, custom):
    serve(hub, archive_routes())
    record = custom.describe("https://archive.org/details/mycoll")
    assert record["kind"] == "archive" and record["mode"] == "collection" and record["name"] == "My Collection"
    rows = custom.load({**record, "id": "s1"})
    assert len(rows) == 1 and rows[0]["id"] == "custom:s1:film1" and rows[0]["sources"] == ["custom"]
    assert rows[0]["playInApp"] and rows[0]["quality"] == "1080p"
    assert rows[0]["offers"][0]["provider"] == "custom" and rows[0]["offers"][0]["label"] == "My Collection"


def test_an_archive_page_that_is_neither_collection_nor_video_is_refused(hub, custom):
    serve(hub, {"https://archive.org/metadata/doc": httpx.Response(200, json={"metadata": {"mediatype": "texts"}})})
    with pytest.raises(hub.net.SourceError, match="not a collection"):
        custom.describe("https://archive.org/details/doc")


# ---------------------------------------------------------------- catalog and API


def test_one_failing_source_does_not_hide_the_others(hub, custom):
    serve(hub, {"https://films.example/feed": xml(RSS)})
    good = {**custom.describe("https://films.example/feed"), "id": "g"}
    bad = {"kind": "feed", "ref": "https://gone.example/feed", "name": "Gone", "url": "https://gone.example/feed", "id": "b"}
    assert len(custom.fetch({"custom_sources": [bad, good]})) == 3
    with pytest.raises(hub.net.SourceError, match="Gone"):
        custom.fetch({"custom_sources": [bad]})
    assert custom.fetch({"custom_sources": []}) == []


def test_custom_titles_are_on_by_default_and_survive_the_enabled_filter(hub, custom):
    serve(hub, {"https://films.example/feed": xml(RSS)})
    rows = custom.load({**custom.describe("https://films.example/feed"), "id": "g"})
    assert hub.providers.default_services()["custom"]["enabled"] is True
    assert len(hub.catalog.filter_enabled(rows)) == len(rows)


def test_adding_and_removing_a_source_through_the_api(hub, api):
    serve(hub, {"https://films.example/feed": xml(RSS)})
    added = api.post(f"{BASE}/sources", json={"url": "https://films.example/feed"})
    assert added.status_code == 200
    source = added.json()["source"]
    assert source["name"] == "My Channel" and source["count"] == 3
    assert [s["name"] for s in api.get(f"{BASE}/status").json()["config"]["customSources"]] == ["My Channel"]
    assert "ref" not in added.text, "only public fields are returned"

    assert api.post(f"{BASE}/sources", json={"url": "https://films.example/feed"}).status_code == 400  # duplicate
    assert api.post(f"{BASE}/sources", json={"url": ""}).status_code == 400
    assert api.post(f"{BASE}/sources", json={"url": "http://127.0.0.1/x"}).status_code == 400

    assert api.post(f"{BASE}/sources/remove", json={"id": "nope"}).status_code == 404
    assert api.post(f"{BASE}/sources/remove", json={"id": source["id"]}).status_code == 200
    assert api.get(f"{BASE}/status").json()["config"]["customSources"] == []


def test_a_feed_without_anything_to_show_is_not_added(hub, api):
    serve(hub, {"https://films.example/feed": xml("<rss><channel><title>Empty</title></channel></rss>")})
    r = api.post(f"{BASE}/sources", json={"url": "https://films.example/feed"})
    assert r.status_code == 400 and "no videos" in r.json()["detail"]
    assert api.get(f"{BASE}/status").json()["config"]["customSources"] == []


def test_the_number_of_sources_is_capped(hub, custom, monkeypatch):
    monkeypatch.setattr(custom, "MAX_SOURCES", 1)
    serve(hub, {"https://a.example/feed": xml(RSS), "https://b.example/feed": xml(RSS)})
    custom.add("https://a.example/feed")
    with pytest.raises(hub.net.SourceError, match="up to 1"):
        custom.add("https://b.example/feed")
