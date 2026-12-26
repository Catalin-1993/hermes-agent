"""Behaviour contracts for live subtitles. The speech model and the translator are replaced, so no
test loads Whisper, touches the network or needs numpy."""

from __future__ import annotations

import base64
import importlib
import time
from types import SimpleNamespace

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

BASE = "/api/plugins/streaming-hub"
ONE_SECOND = b"\x01\x00" * 16000


def seg(text, no_speech=0.01, logprob=-0.3, compression=1.2):
    return SimpleNamespace(text=text, no_speech_prob=no_speech, avg_logprob=logprob, compression_ratio=compression)


class FakeModel:
    def __init__(self, segments, language="en"):
        self.segments, self.language, self.calls = segments, language, []

    def transcribe(self, audio, **kwargs):
        self.calls.append(kwargs)
        return iter(self.segments), SimpleNamespace(language=self.language)


@pytest.fixture
def subs(hub, monkeypatch):
    module = importlib.import_module("hermes_plugins.streaming_hub.subtitles")
    monkeypatch.setattr(module, "_to_float", lambda pcm: pcm)
    monkeypatch.setitem(module._status, "state", "ready")
    monkeypatch.setitem(module._status, "error", None)
    monkeypatch.setattr(module, "_llm_down_until", 0.0)
    return module


def use(subs, monkeypatch, model, translator=None):
    monkeypatch.setattr(subs, "_model", model)
    if translator is not None:
        monkeypatch.setattr(subs, "_translate", translator)


# ---------------------------------------------------------------- captioning


def test_speech_already_in_the_target_language_is_not_sent_to_a_translator(subs, monkeypatch):
    use(subs, monkeypatch, FakeModel([seg(" Bună seara. ")], language="ro"), translator=lambda *a: pytest.fail("no translation needed"))
    out = subs.transcribe(ONE_SECOND, "ro")
    assert out["text"] == "Bună seara." and out["spoken"] == "ro" and out["translated"] is False


def test_other_languages_are_translated_and_marked_as_such(subs, monkeypatch):
    use(subs, monkeypatch, FakeModel([seg("Good evening.")], language="en"), translator=lambda text, target: f"[{target}] {text}")
    out = subs.transcribe(ONE_SECOND, "ro")
    assert out["text"] == "[ro] Good evening." and out["translated"] is True


def test_without_a_translation_model_romanian_keeps_the_original_words_and_says_so(subs, monkeypatch):
    def boom(*_):
        raise RuntimeError("no key")

    use(subs, monkeypatch, FakeModel([seg("Good evening.")], language="en"), translator=boom)
    out = subs.transcribe(ONE_SECOND, "ro")
    assert out["text"] == "Good evening." and out["translated"] is False and "unavailable" in out["warning"]


def test_without_a_translation_model_english_still_works_offline_through_whispers_translate_task(subs, monkeypatch):
    class Model(FakeModel):
        def transcribe(self, audio, **kwargs):
            self.calls.append(kwargs)
            if kwargs.get("task") == "translate":
                return iter([seg("Good evening.")]), SimpleNamespace(language=kwargs["language"])
            return iter([seg("Bună seara.")]), SimpleNamespace(language="ro")

    def boom(*_):
        raise RuntimeError("no key")

    model = Model([], language="ro")
    use(subs, monkeypatch, model, translator=boom)
    out = subs.transcribe(ONE_SECOND, "en")
    assert out["text"] == "Good evening." and out["translated"] is True and "warning" not in out
    assert model.calls[1]["task"] == "translate" and model.calls[1]["language"] == "ro"


def test_a_failed_translation_model_is_not_retried_for_every_slice(subs, monkeypatch):
    attempts = []

    def boom(*_):
        attempts.append(1)
        raise RuntimeError("no key")

    use(subs, monkeypatch, FakeModel([seg("Good evening.")], language="en"), translator=boom)
    for _ in range(3):
        subs.transcribe(ONE_SECOND, "ro")
    assert attempts == [1], "after one failure the model is skipped for a while"


def test_the_language_is_detected_per_slice_and_the_previous_caption_is_passed_as_context(subs, monkeypatch):
    model = FakeModel([seg("Hello")], language="en")
    use(subs, monkeypatch, model, translator=lambda t, g: t)
    subs.transcribe(ONE_SECOND, "en", prompt="Earlier words")
    call = model.calls[0]
    assert call["language"] is None and call["initial_prompt"] == "Earlier words" and call["vad_filter"] is True
    subs.transcribe(ONE_SECOND, "en")
    assert model.calls[1]["initial_prompt"] is None


@pytest.mark.parametrize(
    "bad",
    [seg("uncertain", no_speech=0.9), seg("mumble", logprob=-2.0), seg("la la la la la", compression=3.5)],
)
def test_low_confidence_segments_are_dropped(subs, monkeypatch, bad):
    use(subs, monkeypatch, FakeModel([bad, seg("Real words.")]), translator=lambda t, g: t)
    assert subs.transcribe(ONE_SECOND, "en")["text"] == "Real words."


@pytest.mark.parametrize("junk", ["Thanks for watching!", "Subtitles by the Amara.org community", "Mulțumesc că ați urmărit"])
def test_known_whisper_inventions_on_silence_are_not_shown(subs, monkeypatch, junk):
    use(subs, monkeypatch, FakeModel([seg(junk)]), translator=lambda t, g: pytest.fail("junk must not be translated"))
    assert subs.transcribe(ONE_SECOND, "en")["text"] == ""


def test_unsupported_targets_are_refused(subs, monkeypatch):
    use(subs, monkeypatch, FakeModel([seg("x")]))
    with pytest.raises(ValueError):
        subs.transcribe(ONE_SECOND, "fr")


def test_nothing_is_transcribed_before_the_model_is_ready(subs, monkeypatch):
    monkeypatch.setitem(subs._status, "state", "loading")
    with pytest.raises(subs.NotReady):
        subs.transcribe(ONE_SECOND, "en")


# ---------------------------------------------------------------- loading


def test_warm_up_loads_once_in_the_background_and_reports_progress(hub, monkeypatch):
    module = importlib.import_module("hermes_plugins.streaming_hub.subtitles")
    monkeypatch.setattr(module, "_model", None)
    monkeypatch.setitem(module._status, "state", "idle")
    loads = []

    def slow_load():
        loads.append(1)
        time.sleep(0.05)
        return "model"

    monkeypatch.setattr(module, "_load_model", slow_load)
    assert module.warm_up()["state"] == "loading"
    assert module.warm_up()["state"] == "loading", "a second call must not start a second load"
    for _ in range(100):
        if module.status()["state"] == "ready":
            break
        time.sleep(0.02)
    assert module.status()["state"] == "ready" and loads == [1]


def test_a_failed_load_is_reported_and_can_be_retried(hub, monkeypatch):
    module = importlib.import_module("hermes_plugins.streaming_hub.subtitles")
    monkeypatch.setattr(module, "_model", None)
    monkeypatch.setitem(module._status, "state", "idle")

    def broken():
        raise OSError("disk full")

    monkeypatch.setattr(module, "_load_model", broken)
    module.warm_up()
    for _ in range(100):
        if module.status()["state"] == "error":
            break
        time.sleep(0.02)
    assert module.status()["state"] == "error" and "disk full" in module.status()["error"]

    def working():
        time.sleep(0.05)
        return "model"

    monkeypatch.setattr(module, "_load_model", working)
    assert module.warm_up()["state"] == "loading", "an error state allows another attempt"
    for _ in range(100):
        if module.status()["state"] == "ready":
            break
        time.sleep(0.02)
    assert module.status()["state"] == "ready" and module.status()["error"] is None


# ---------------------------------------------------------------- api


@pytest.fixture
def api(hub, subs):
    app = FastAPI()
    app.include_router(hub.api().router, prefix=BASE)
    return TestClient(app)


def chunk(seconds=1):
    return base64.b64encode(b"\x01\x00" * 16000 * seconds).decode()


def test_the_api_returns_a_caption(api, subs, monkeypatch):
    use(subs, monkeypatch, FakeModel([seg("Hello there.")]), translator=lambda t, g: "Bună ziua.")
    r = api.post(f"{BASE}/subtitles/chunk", json={"audio": chunk(), "lang": "ro"})
    assert r.status_code == 200 and r.json()["text"] == "Bună ziua." and r.json()["translated"] is True


def test_the_api_validates_its_input(api, subs, monkeypatch):
    use(subs, monkeypatch, FakeModel([seg("x")]))
    assert api.post(f"{BASE}/subtitles/chunk", json={"audio": chunk(), "lang": "fr"}).status_code == 400
    assert api.post(f"{BASE}/subtitles/chunk", json={"audio": "not base64!!", "lang": "ro"}).status_code == 400
    assert api.post(f"{BASE}/subtitles/chunk", json={"audio": chunk(30), "lang": "ro"}).status_code == 413
    tiny = api.post(f"{BASE}/subtitles/chunk", json={"audio": base64.b64encode(b"\x00" * 100).decode(), "lang": "ro"})
    assert tiny.status_code == 200 and tiny.json()["text"] == ""


def test_the_api_says_so_while_the_model_is_not_ready(api, subs, monkeypatch):
    monkeypatch.setitem(subs._status, "state", "loading")
    r = api.post(f"{BASE}/subtitles/chunk", json={"audio": chunk(), "lang": "ro"})
    assert r.status_code == 503 and "getting ready" in r.json()["detail"]
    assert api.get(f"{BASE}/subtitles/status").json()["state"] == "loading"
