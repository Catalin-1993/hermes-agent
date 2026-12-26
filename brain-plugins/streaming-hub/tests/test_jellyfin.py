"""The user's own server and the live search: what is stored, what leaks, what plays."""

from __future__ import annotations

import json
import threading

import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

BASE = "/api/plugins/streaming-hub"
KEY = "jellyfin-secret-key-1"
MOVIE, SHOW = "a" * 32, "b" * 32
EPISODES = [{"Id": "c" * 32, "Name": "Extra", "ParentIndexNumber": 0, "IndexNumber": 1},
            {"Id": "d" * 32, "Name": "One", "ParentIndexNumber": 1, "IndexNumber": 1, "UserData": {"Played": True}},
            {"Id": "e" * 32, "Name": "Two", "ParentIndexNumber": 1, "IndexNumber": 2}]


def source(container: str, codec: str, **video) -> dict:
    return {"Id": "ms1", "Container": container, "MediaStreams": [
        {"Type": "Video", "Codec": codec, "Height": 480, "Width": 640, **video}, {"Type": "Audio", "Codec": "aac"},
        {"Type": "Subtitle", "Codec": "subrip", "Index": 3, "Language": "rum", "DisplayTitle": "Romanian"},
        {"Type": "Subtitle", "Codec": "pgssub", "Index": 4, "Language": "eng"}]}


class Server:
    media = source("mov,mp4,m4a", "h264")
    refused: tuple[str, ...] = ()

    def __call__(self, request: httpx.Request) -> httpx.Response:
        path = request.url.path
        if request.url.host != "nas.local":
            return httpx.Response(200, json={"results": [], "genres": [], "response": {"docs": []}})
        if path == "/System/Info/Public":
            return httpx.Response(200, json={"ServerName": "Home", "Version": "12.4.0"})
        if KEY not in request.headers.get("Authorization", ""):
            return httpx.Response(401)
        assert KEY not in str(request.url)
        if path == "/Users":
            return httpx.Response(200, json=[{"Id": "u1", "Policy": {}}, {"Id": "admin", "Policy": {"IsAdministrator": True}}])
        if path == "/Items" and request.url.params["UserId"] in self.refused:
            return httpx.Response(403)
        if path == "/Items":
            return httpx.Response(200, json={"Items": [
                {"Id": MOVIE, "Type": "Movie", "Name": "Home Film", "ProductionYear": 1999, "MediaSources": [self.media],
                 "ProviderIds": {"Tmdb": "55"}, "RunTimeTicks": 60 * 600_000_000},
                {"Id": SHOW, "Type": "Series", "Name": "Home Show", "ProductionYear": 2001}]})
        if path == f"/Shows/{SHOW}/Episodes":
            return httpx.Response(200, json={"Items": EPISODES})
        if path.endswith("/PlaybackInfo"):
            return httpx.Response(200, json={"MediaSources": [self.media]})
        return httpx.Response(404)


@pytest.fixture
def server(hub):
    fake = Server()
    hub.net.set_transport(httpx.MockTransport(fake))
    return fake


@pytest.fixture
def client(hub):
    app = FastAPI()
    app.include_router(hub.api().router, prefix=BASE)
    return TestClient(app)


def connect(hub, client):
    res = client.post(f"{BASE}/jellyfin", json={"url": "nas.local/web/index.html", "key": KEY})
    assert res.status_code == 200, res.text
    hub.catalog.refresh(force=True)
    return res


def test_a_wrong_key_or_address_is_never_stored(hub, server, client):
    assert "did not accept" in client.post(f"{BASE}/jellyfin", json={"url": "http://nas.local", "key": "wrong-key-000"}).json()["detail"]
    assert "not a Jellyfin" in client.post(f"{BASE}/jellyfin", json={"url": "http://other.example", "key": KEY}).json()["detail"]
    for bad in ("file:///etc/passwd", "http://u:p@nas.local", "http://nas.local:x"):
        assert client.post(f"{BASE}/jellyfin", json={"url": bad, "key": KEY}).status_code == 400
    assert hub.state.public_config()["jellyfin"] is None


def test_the_key_stays_out_of_every_answer_but_the_stream_address(hub, server, client):
    assert KEY not in connect(hub, client).text
    assert client.get(f"{BASE}/status").json()["config"]["jellyfin"] == {"name": "Home", "url": "http://nas.local"}
    for path in ("/status", "/titles", "/catalog", "/search?q=Home", "/providers"):
        assert KEY not in client.get(f"{BASE}{path}").text, path
    assert hub.engine.play("Home Film")["ok"]
    for file in hub.state.data_dir().rglob("*.json"):
        assert file.name == "config.json" or KEY not in file.read_text(), file.name
    played = client.post(f"{BASE}/play", json={"titleId": f"jellyfin:{MOVIE}"}).json()
    assert played["playUrl"].startswith(f"http://nas.local/Videos/{MOVIE}/stream?") and KEY in played["playUrl"]
    assert [s["lang"] for s in played["subtitles"]] == ["rum"]  # a picture-based track cannot be shown as text


@pytest.mark.parametrize("media", [source("mkv", "h264"), source("mp4", "hevc"), source("mp4", "h264", BitDepth=10)])
def test_a_file_the_page_cannot_read_goes_through_conversion(hub, server, client, media):
    server.media = media
    connect(hub, client)
    played = client.post(f"{BASE}/play", json={"titleId": f"jellyfin:{MOVIE}"}).json()
    assert played["hls"] and "/master.m3u8?" in played["playUrl"]


def test_a_series_opens_at_its_first_unwatched_episode_and_has_no_position(hub, server, client):
    connect(hub, client)
    played = client.post(f"{BASE}/play", json={"titleId": f"jellyfin:{SHOW}"}).json()
    assert played["itemId"] == "e" * 32 and played["tracksPosition"] is False
    assert client.post(f"{BASE}/progress", json={"titleId": f"jellyfin:{SHOW}", "progress": 0.5}).status_code == 409


def test_disconnecting_removes_the_titles_and_the_key(hub, server, client):
    connect(hub, client)
    client.post(f"{BASE}/jellyfin/remove")
    hub.catalog.refresh(force=True)
    assert not [r for r in hub.catalog.titles() if "jellyfin" in r["sources"]]
    assert KEY not in (hub.state.data_dir() / "config.json").read_text()


def test_live_search_adds_titles_the_catalog_lacks_and_they_can_be_opened_and_saved(hub, client):
    def api(request: httpx.Request) -> httpx.Response:
        path = request.url.path
        if path.endswith("/search/multi"):
            return httpx.Response(200, json={"results": [
                {"media_type": "person", "id": 1, "name": "Alien Person"},
                {"media_type": "movie", "id": 348, "title": "Alien", "release_date": "1979-05-25", "genre_ids": []}]})
        if path.endswith("/movie/348"):
            return httpx.Response(200, json={"title": "Alien", "runtime": 117})
        return httpx.Response(200, json={"results": [], "genres": [], "response": {"docs": []}})

    hub.net.set_transport(httpx.MockTransport(api))
    hub.state.save_config({"keys": {"tmdb": "k" * 32}})
    hub.catalog.refresh(force=True)
    assert client.get(f"{BASE}/search?q=Alien").json()["items"][0]["title"] == "Alien"
    assert client.get(f"{BASE}/title/tmdb:movie:348").json()["title"]["runtime"] == 117
    assert not [r for r in hub.catalog.titles() if r["title"] == "Alien"]  # searched, not part of the shelves
    client.post(f"{BASE}/save", json={"titleId": "tmdb:movie:348"})
    hub.state.remember_found([{"id": f"tmdb:movie:{n}", "title": str(n), "sources": ["tmdb"]} for n in range(1000, 1400)])
    assert [r["title"] for r in client.get(f"{BASE}/library").json()["saved"]] == ["Alien"]
    assert json.dumps(client.get(f"{BASE}/search?q=Alien").json()).count('"tmdb:movie:348"') == 1


def test_a_server_connected_while_the_catalog_rebuilds_is_not_missed(hub, monkeypatch):
    started, finish, runs = threading.Event(), threading.Event(), []

    def rebuild():
        runs.append(1)
        started.set()
        assert finish.wait(5)

    monkeypatch.setattr(hub.catalog, "_rebuild", rebuild)
    assert hub.catalog.refresh_in_background()
    assert started.wait(5)
    assert not hub.catalog.refresh_in_background(changed=True)
    finish.set()
    hub.catalog._background.join(5)
    assert len(runs) == 2 and not hub.catalog.refreshing()


def test_the_library_is_read_as_a_user_the_key_may_open(hub, client):
    srv = Server()
    hub.net.set_transport(httpx.MockTransport(srv))
    srv.refused = ("admin",)
    body = {"url": "http://nas.local:8096", "key": KEY}
    assert client.post(f"{BASE}/jellyfin", json=body).status_code == 200
    assert hub.state.config()["jellyfin"]["userId"] == "u1"
    srv.refused = ("admin", "u1")
    assert client.post(f"{BASE}/jellyfin", json=body).status_code == 400


def test_search_forgives_a_typo_but_not_a_different_title(hub):
    row = {"title": "Please Murder Me"}
    assert hub.engine._score_query(row, "Plastic Bubble") <= 12 < hub.engine._score_query(row, "Plese Murder Me")
