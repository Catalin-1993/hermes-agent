"""Behaviour contracts for the foundation: merging, honest statuses, non-blocking reads,
truthful progress, and key handling. Network is replaced by an httpx.MockTransport."""

from __future__ import annotations

import json

import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient


def title(hub, source, native, kind="movie", **kw):
    from hermes_plugins.streaming_hub.sources import blank_title

    row = blank_title(source, native, kind)
    row.update(kw)
    return row


# ---------------------------------------------------------------- merging


def test_same_film_from_two_sources_becomes_one_entry_with_both_ways_to_watch(hub):
    from hermes_plugins.streaming_hub.sources import offer

    rich = title(hub, "tmdb", "movie:1", title="Charade", year=1963, ids={"tmdb": 1}, overview="Paris.",
                 offers=[offer("prime", "flatrate", url="u", url_kind="search", source="tmdb", region="DE")])
    free = title(hub, "archive", "charade-x", title="Charade", year=1963, ids={"archive": "charade-x"},
                 playInApp=True, playUrl="https://archive.org/download/charade-x/c.mp4", playKind="mp4", quality="720p",
                 offers=[offer("archive", "free", url="a", url_kind="title", source="archive", quality="720p")])
    merged = hub.aggregate.merge([free, rich])
    assert len(merged) == 1
    one = merged[0]
    assert one["id"] == "tmdb:movie:1" and "archive:charade-x" in one["aliases"]
    assert [o["provider"] for o in one["offers"]] == ["archive", "prime"]  # free first
    assert one["playInApp"] and one["playUrl"].endswith("c.mp4") and one["overview"] == "Paris."


def test_undated_or_differently_dated_titles_are_not_merged(hub):
    a = title(hub, "archive", "a", title="Dracula", year=None)
    b = title(hub, "tmdb", "movie:2", title="Dracula", year=1931, ids={"tmdb": 2})
    c = title(hub, "tmdb", "movie:3", title="Dracula", year=1958, ids={"tmdb": 3})
    assert len(hub.aggregate.merge([a, b, c])) == 3


def test_show_matches_across_sources_by_imdb_id_even_when_names_differ(hub):
    a = title(hub, "tvmaze", 9, kind="show", title="Shogun", year=2024, ids={"tvmaze": 9, "imdb": "tt2788316"})
    b = title(hub, "tmdb", "tv:5", kind="show", title="Shōgun", year=2024, ids={"tmdb": 5, "imdb": "tt2788316"})
    merged = hub.aggregate.merge([a, b])
    assert len(merged) == 1 and merged[0]["ids"] == {"tvmaze": 9, "imdb": "tt2788316", "tmdb": 5}


def test_archive_stars_order_titles_but_are_never_shown_as_a_rating(hub):
    row = title(hub, "archive", "x", title="X", year=1950, ratings={"archive": {"value": 4.5, "scale": 5, "votes": 30}})
    out = hub.aggregate.merge([row])[0]
    assert out["rating"] is None and out["rankRating"] == 9.0


# ---------------------------------------------------------------- archive source


def test_archive_picks_the_tallest_playable_mp4_and_reads_facts_from_the_file(hub):
    files = [
        {"name": "film.ogv", "height": "1080"},
        {"name": "film_512kb.mp4", "height": "240", "width": "320", "size": "100", "length": "5400.5"},
        {"name": "film.mp4", "height": "720", "width": "1280", "size": "900", "length": "1:30:00"},
        {"name": "film.en.vtt"}, {"name": "film.srt"},
    ]

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"files": files, "metadata": {"title": "Some Film (1955)"}})

    hub.net.set_transport(httpx.MockTransport(handler))
    row = hub.archive.resolve("some-film")
    assert row["playUrl"] == "https://archive.org/download/some-film/film.mp4"
    assert (row["title"], row["year"], row["runtime"], row["quality"]) == ("Some Film", 1955, 90, "720p")
    assert row["offers"][0]["qualityVerified"] is True
    assert [s["lang"] for s in row["subtitles"]] == ["en"]  # the .srt cannot be rendered, so it is not offered


def test_archive_item_without_a_playable_file_is_not_listed(hub):
    hub.net.set_transport(httpx.MockTransport(lambda r: httpx.Response(200, json={"files": [{"name": "a.avi"}]})))
    assert hub.archive.resolve("no-video") is None


# ---------------------------------------------------------------- catalog behaviour


def _fake_sources(hub, monkeypatch, fail=()):
    def make(source, rows):
        def fetch(ctx):
            if source.NAME in fail:
                raise hub.net.SourceError("upstream down")
            return rows
        monkeypatch.setattr(source, "fetch", fetch)

    from hermes_plugins.streaming_hub.sources import offer
    make(hub.curated, [])
    make(hub.archive, [title(hub, "archive", "n", title="Nosferatu", year=1922, playInApp=True, playUrl="https://x/n.mp4",
                             playKind="mp4", genres=["Horror"],
                             offers=[offer("archive", "free", url="a", url_kind="title", source="archive")])])
    make(hub.tvmaze, [title(hub, "tvmaze", 1, kind="show", title="A Show", year=2025)])


def test_one_failing_source_is_reported_and_keeps_its_previous_titles(hub, monkeypatch):
    _fake_sources(hub, monkeypatch)
    assert len(hub.catalog.refresh(force=True)["titles"]) == 2
    _fake_sources(hub, monkeypatch, fail={"archive"})
    data = hub.catalog.refresh(force=True)
    assert data["sources"]["archive"]["ok"] is False and data["sources"]["archive"]["stale"] is True
    assert {t["title"] for t in data["titles"]} == {"Nosferatu", "A Show"}
    by_id = {p["id"]: p for p in hub.catalog.provider_statuses()}
    assert by_id["archive"]["status"] == "connection_error"


def test_reading_a_cached_catalog_never_calls_a_source(hub, monkeypatch):
    _fake_sources(hub, monkeypatch)
    hub.catalog.refresh(force=True)

    def boom(ctx):
        raise AssertionError("a read must not reach the network")

    for source in (hub.curated, hub.archive, hub.tvmaze):
        monkeypatch.setattr(source, "fetch", boom)
    assert len(hub.catalog.titles()) == 2


def test_no_provider_is_reported_connected_without_evidence(hub, monkeypatch):
    statuses = {p["id"]: p for p in hub.catalog.provider_statuses()}  # nothing loaded yet
    assert not [p for p in statuses.values() if p["status"] == "connected"]
    assert statuses["netflix"]["status"] == "integration_limited" and statuses["netflix"]["regionVerified"] is None
    _fake_sources(hub, monkeypatch)
    hub.catalog.refresh(force=True)
    connected = [p["id"] for p in hub.catalog.provider_statuses() if p["status"] == "connected"]
    assert connected == ["archive"]


def test_region_verdict_comes_only_from_the_live_provider_list(hub):
    netflix, bbc = hub.providers.get("netflix"), hub.providers.get("bbciplayer")
    region_map = {"netflix": [8]}
    assert hub.providers.region_verdict(netflix, region_map) is True
    assert hub.providers.region_verdict(bbc, region_map) is False
    assert hub.providers.region_verdict(bbc, None) is None


# ---------------------------------------------------------------- HTTP API


@pytest.fixture
def client(hub, monkeypatch):
    _fake_sources(hub, monkeypatch)
    hub.catalog.refresh(force=True)
    app = FastAPI()
    app.include_router(hub.api().router, prefix="/api/plugins/streaming-hub")
    return TestClient(app)


BASE = "/api/plugins/streaming-hub"


def test_handing_off_a_title_never_creates_watch_progress(hub, client):
    r = client.post(f"{BASE}/play", json={"titleId": "tvmaze:1", "progress": 0.04}).json()
    assert r["tracksPosition"] is False and r["continue"] == []
    assert [e["id"] for e in hub.state.watch()["recent"]] == ["tvmaze:1"]
    assert client.post(f"{BASE}/progress", json={"titleId": "tvmaze:1", "progress": 0.5}).status_code == 409


def test_in_app_playback_is_tracked_and_can_be_removed(hub, client):
    client.post(f"{BASE}/play", json={"titleId": "archive:n"})
    client.post(f"{BASE}/progress", json={"titleId": "archive:n", "progress": 0.4})
    assert client.get(f"{BASE}/catalog").json()["continue"][0]["progress"] == 0.4
    assert client.post(f"{BASE}/continue/remove", json={"titleId": "archive:n"}).json()["continue"] == []


def test_progress_reports_do_not_inflate_taste(hub, client):
    client.post(f"{BASE}/play", json={"titleId": "archive:n"})
    for pct in (0.1, 0.2, 0.3, 0.5, 0.7):
        client.post(f"{BASE}/progress", json={"titleId": "archive:n", "progress": pct})
    assert hub.state.watch()["taste"] == {"Horror": 1.0}
    client.post(f"{BASE}/progress", json={"titleId": "archive:n", "progress": 0.95})
    assert hub.state.watch()["taste"] == {"Horror": 3.0}


def test_a_rejected_key_is_never_stored_and_an_accepted_one_never_comes_back(hub, client):
    def tmdb_api(request: httpx.Request) -> httpx.Response:
        good = request.url.params.get("api_key") == "good-key"
        return httpx.Response(200 if good else 401, json={"results": [], "genres": []})

    hub.net.set_transport(httpx.MockTransport(tmdb_api))
    assert client.post(f"{BASE}/keys/test", json={"name": "tmdb", "value": "bad"}).json() == {"ok": False, "error": "TMDB rejected this key."}
    assert client.post(f"{BASE}/config", json={"keys": {"tmdb": "bad"}}).status_code == 400
    assert hub.catalog.tmdb_key() == ""
    saved = client.post(f"{BASE}/config", json={"keys": {"tmdb": "good-key"}})
    assert saved.status_code == 200 and hub.catalog.tmdb_key() == "good-key"
    assert "good-key" not in saved.text and "good-key" not in client.get(f"{BASE}/status").text
    assert client.get(f"{BASE}/status").json()["config"]["keysSet"] == {"tmdb": True}
    cache = hub.state.data_dir() / "cache"
    assert not any("good-key" in p.read_text() or "good-key" in p.name for p in cache.glob("*")) if cache.exists() else True


def test_config_rejects_unknown_providers_and_regions(client):
    assert client.post(f"{BASE}/config", json={"services": {"hbo-go": {"enabled": True}}}).status_code == 400
    assert client.post(f"{BASE}/config", json={"activeRegion": "ZZ"}).status_code == 400
    assert client.post(f"{BASE}/config", json={"activeRegion": "GB"}).json()["config"]["activeRegion"] == "GB"


def test_titles_endpoint_pages_and_filters(client):
    everything = client.get(f"{BASE}/titles").json()
    assert everything["total"] == 2
    assert [t["title"] for t in client.get(f"{BASE}/titles?playable=true").json()["items"]] == ["Nosferatu"]
    assert [t["title"] for t in client.get(f"{BASE}/titles?kind=show").json()["items"]] == ["A Show"]
    assert client.get(f"{BASE}/titles?availability=known").json()["total"] == 1
    assert client.get(f"{BASE}/titles?limit=1&offset=1").json()["items"][0]["title"] != everything["items"][0]["title"]


# ---------------------------------------------------------------- TMDB adapter (shape contract)


def test_tmdb_list_builds_offers_from_discover_and_detail_separates_rent_from_subscription(hub):
    def tmdb_api(request: httpx.Request) -> httpx.Response:
        path, q = request.url.path, request.url.params
        if path.endswith("/watch/providers/movie") or path.endswith("/watch/providers/tv"):
            return httpx.Response(200, json={"results": [{"provider_id": 8, "provider_name": "Netflix"},
                                                         {"provider_id": 10, "provider_name": "Amazon Video"}]})
        if "/genre/" in path:
            return httpx.Response(200, json={"genres": [{"id": 18, "name": "Drama"}]})
        if path.endswith("/discover/movie") and q.get("with_watch_providers") == "8":
            return httpx.Response(200, json={"results": [{"id": 7, "title": "Roma", "release_date": "2018-08-30",
                                                          "genre_ids": [18], "vote_average": 7.7, "vote_count": 4000}]})
        if path.endswith("/movie/7"):
            return httpx.Response(200, json={
                "title": "Roma", "runtime": 135, "imdb_id": "tt6155172",
                "credits": {"cast": [{"name": "Yalitza Aparicio", "character": "Cleo"}], "crew": [{"name": "Alfonso Cuarón", "job": "Director"}]},
                "videos": {"results": [{"site": "YouTube", "key": "abc", "type": "Trailer", "official": True}]},
                "watch/providers": {"results": {"DE": {"link": "https://tmdb/watch", "flatrate": [{"provider_id": 8}], "rent": [{"provider_id": 10}]}}},
            })
        return httpx.Response(200, json={"results": []})

    hub.net.set_transport(httpx.MockTransport(tmdb_api))
    rmap = hub.tmdb.region_map("k", "DE")
    rows = hub.tmdb.fetch({"tmdb_key": "k", "region": "DE", "region_map": rmap, "enabled": ["netflix", "prime"]})
    assert [(r["title"], r["year"], r["genres"], [(o["provider"], o["kind"], o["urlKind"], o["quality"]) for o in r["offers"]]) for r in rows] == [
        ("Roma", 2018, ["Drama"], [("netflix", "flatrate", "search", None)])]
    extra = hub.tmdb.detail("k", "movie", 7, "DE")
    assert [(o["provider"], o["kind"]) for o in extra["offers"]] == [("netflix", "flatrate"), ("prime", "rent")]
    assert extra["directors"] == ["Alfonso Cuarón"] and extra["trailerYoutubeId"] == "abc" and extra["ids"]["imdb"] == "tt6155172"


def test_settings_saved_by_the_old_version_still_load_and_save(hub, client):
    legacy = {"activeRegion": "RO", "catalogSource": "tmdb", "platformKeys": {"netflix": "x"},
              "services": {"netflix": {"enabled": True, "paid": True}, "gone-service": {"enabled": True}},
              "keys": {"tmdb": "", "watchmode": ""}}
    (hub.state.data_dir() / "config.json").write_text(json.dumps(legacy))
    hub.state.save_watch({"continue": [{"id": "tvmaze:1", "progress": 0.04, "at": 1}]})
    cfg = client.get(f"{BASE}/status").json()["config"]
    assert cfg["services"]["netflix"]["enabled"] is True and "gone-service" not in cfg["services"]
    assert "catalogSource" not in cfg and "platformKeys" not in cfg
    assert client.post(f"{BASE}/config", json={"services": cfg["services"], "activeRegion": "DE"}).status_code == 200
    assert client.get(f"{BASE}/catalog").json()["continue"] == []  # 4% on a title that never played here
