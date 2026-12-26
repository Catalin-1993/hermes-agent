"""Streaming Hub — live subtitles for whatever the player is playing.

The page sends short slices of the player's audio (16 kHz, mono, signed 16-bit PCM). Each slice is
turned into text by faster-whisper running on this machine, so no audio leaves it. When the speech
is not in the language asked for, only that text is translated, by the auxiliary model Hermes has
configured. Captions therefore trail the speech by a few seconds; they are not frame-accurate.

Whisper is loaded here rather than through Hermes' transcription tools because those pin the
language from the voice settings (``stt.local.language``), which would turn English speech into
Romanian nonsense. The model lives under this plugin's data folder; the first use downloads it.
"""

from __future__ import annotations

import logging
import threading
import time
from typing import Any, Optional

from . import state

log = logging.getLogger(__name__)

TARGETS = {"ro": "Romanian", "en": "English"}
MODEL_NAME = "small"  # multilingual and usable for Romanian on a laptop CPU; "base" is faster but weaker
RATE = 16000
MAX_SECONDS = 12

# Whisper's well-known inventions on silence or music.
_NOISE = (
    "amara.org", "subtitles by", "subtitled by", "thanks for watching", "thank you for watching",
    "please subscribe", "sous-titres", "untertitel", "subtitrare", "mulțumesc că ați urmărit",
    "vă mulțumim că ați urmărit", "abonați-vă",
)

_state_lock = threading.Lock()
_run_lock = threading.Lock()  # one transcription at a time: it is CPU-bound
_status: dict[str, Any] = {"state": "idle", "error": None}  # idle | loading | ready | error
_model: Any = None
# After the translation model fails, skip it for a while instead of waiting on it for every slice.
_llm_down_until = 0.0
LLM_BACKOFF_SECONDS = 120


class NotReady(Exception):
    """The speech model is not loaded yet."""


def status() -> dict[str, Any]:
    return {**_status, "model": MODEL_NAME}


def _load_model() -> Any:
    from faster_whisper import WhisperModel  # imported late: it is heavy and may be absent

    folder = state.data_dir() / "models"
    folder.mkdir(parents=True, exist_ok=True)
    return WhisperModel(MODEL_NAME, device="cpu", compute_type="int8", download_root=str(folder))


def _load_in_background() -> None:
    global _model
    try:
        model = _load_model()
    except Exception as exc:  # a missing package, no network on first use, a full disk
        log.warning("subtitles: could not load the speech model: %s", exc)
        with _state_lock:
            _status.update(state="error", error=f"Could not load the speech model: {exc}")
        return
    with _state_lock:
        _model = model
        _status.update(state="ready", error=None)


def warm_up() -> dict[str, Any]:
    """Start loading the model if nothing is loading it. Safe to call repeatedly."""
    with _state_lock:
        if _status["state"] in ("loading", "ready"):
            return status()
        _status.update(state="loading", error=None)
    threading.Thread(target=_load_in_background, name="streaming-hub-whisper", daemon=True).start()
    return status()


def _to_float(pcm: bytes) -> Any:
    import numpy as np

    return np.frombuffer(pcm, dtype="<i2").astype("float32") / 32768.0


def _keep(segment: Any) -> bool:
    return (
        float(getattr(segment, "no_speech_prob", 0) or 0) < 0.6
        and float(getattr(segment, "avg_logprob", 0) or 0) > -1.2
        and float(getattr(segment, "compression_ratio", 0) or 0) < 2.4
    )


def _is_noise(text: str) -> bool:
    low = text.lower()
    return any(phrase in low for phrase in _NOISE)


def _translate(text: str, target: str) -> str:
    """Translate ``text`` with Hermes' auxiliary model. Raises when none is configured."""
    from agent.auxiliary_client import call_llm

    language = TARGETS[target]
    response = call_llm(
        task="subtitle_translation",
        messages=[
            {
                "role": "system",
                "content": (
                    f"You are a professional subtitle translator. Translate the user's text into {language}. "
                    "Keep it natural and concise, keep names as they are, and reply with the translation only: "
                    f"no quotes, notes or explanations. If it is already {language}, return it unchanged."
                ),
            },
            {"role": "user", "content": text},
        ],
        temperature=0.2,
        max_tokens=400,
        timeout=20,
    )
    out = (response.choices[0].message.content or "").strip().strip('"“”').strip()
    if not out:
        raise ValueError("the translation model returned nothing")
    return out


def transcribe(pcm: bytes, target: str, prompt: str = "") -> dict[str, Any]:
    """Caption one slice. ``prompt`` is the previous caption, which keeps names and spelling steady."""
    if target not in TARGETS:
        raise ValueError(f"target must be one of {', '.join(TARGETS)}")
    if _status["state"] != "ready" or _model is None:
        raise NotReady()
    started = time.monotonic()
    audio = _to_float(pcm)
    with _run_lock:
        segments, info = _model.transcribe(
            audio,
            language=None,  # detected per slice, so a channel that switches language still works
            beam_size=1,
            vad_filter=True,
            condition_on_previous_text=False,
            temperature=0.0,
            initial_prompt=prompt or None,
        )
        kept = [s for s in segments if _keep(s)]
    text = " ".join(str(s.text).strip() for s in kept).strip()
    spoken = str(getattr(info, "language", "") or "")
    result: dict[str, Any] = {"text": "", "spoken": spoken, "translated": False}
    if text and not _is_noise(text):
        result["text"] = text
        if spoken and spoken != target:
            _convert(result, text, audio, spoken, target)
    result["ms"] = round((time.monotonic() - started) * 1000)
    return result


def _convert(result: dict[str, Any], text: str, audio: Any, spoken: str, target: str) -> None:
    """Fill ``result`` with ``text`` in ``target``: the auxiliary model first, then, for English,
    Whisper's own translate task (offline), else the original words with a warning."""
    global _llm_down_until
    if time.monotonic() >= _llm_down_until:
        try:
            result["text"], result["translated"] = _translate(text, target), True
            return
        except Exception as exc:
            log.warning("subtitles: translation model failed: %s", exc)
            _llm_down_until = time.monotonic() + LLM_BACKOFF_SECONDS
    if target == "en":
        with _run_lock:
            segments, _ = _model.transcribe(
                audio, language=spoken, task="translate", beam_size=1, vad_filter=True,
                condition_on_previous_text=False, temperature=0.0,
            )
            english = " ".join(str(s.text).strip() for s in segments if _keep(s)).strip()
        if english and not _is_noise(english):
            result["text"], result["translated"] = english, True
            return
    result["warning"] = "Translation is unavailable, showing the original words."
