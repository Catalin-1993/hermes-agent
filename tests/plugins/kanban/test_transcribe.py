"""The Chat bar's dictation: a recorded clip comes back as words through the app's own transcription."""

import base64

import pytest
from fastapi import HTTPException

from hermes_cli.web_models import AudioTranscriptionRequest
from plugins.kanban.dashboard import plugin_api


def _clip(mime="audio/webm", data=b"fake-opus"):
    return AudioTranscriptionRequest(data_url=f"data:{mime};base64,{base64.b64encode(data).decode()}", mime_type=mime)


@pytest.mark.asyncio
async def test_a_clip_comes_back_as_words(monkeypatch):
    heard = {}

    def fake(path):
        heard["bytes"] = open(path, "rb").read()
        return {"success": True, "transcript": "  ask the writer  ", "provider": "test"}

    monkeypatch.setattr("speech.voice.mode.transcribe_recording", fake)

    answer = await plugin_api.transcribe(_clip())

    assert answer["transcript"] == "ask the writer"
    assert heard["bytes"] == b"fake-opus"


@pytest.mark.asyncio
async def test_something_that_is_not_a_recording_is_refused():
    with pytest.raises(HTTPException) as refused:
        await plugin_api.transcribe(AudioTranscriptionRequest(data_url="data:text/plain;base64,aGk=", mime_type="text/plain"))

    assert refused.value.status_code == 400
