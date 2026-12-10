"""The ``conversation`` delivery target: one lasting chat per job, shared by every run.

Each fire keeps its own run session (history, approvals and the job's model are per run). What this target
adds is a single ordinary chat named after the job: every run's report is written into it as the agent's
reply (``gateway/session_routine_chat.py``), the user can answer there like in any chat, and the next run
reads the recent part of that chat before it starts, so today's brief knows yesterday's and what the user
said about it. Without the target a job behaves as before: every run starts with no memory of the last.

The chat is found by one marker on its ``model_config`` (``cron_routine_chat``: the job id), never by its
title, so the user may rename it. A deleted chat is replaced on the next delivery.
"""
from __future__ import annotations

from typing import Optional

ROUTINE_CHAT_PLATFORM = "conversation"
# ``model_config`` key of a job's lasting chat; compression carries it to the continuation child.
ROUTINE_CHAT_MARKER = "cron_routine_chat"
# The display kind of the line that opens each report in the chat.
ROUTINE_RUN_KIND = "routine_run"
# How much of the chat a run reads: whole messages, newest first, then shown in order.
CONTEXT_CHARS = 40_000
_LOOKUP_LIMIT = 1000

CONTEXT_INTRO = (
    "This job reports into one lasting conversation with the user. Below is its recent part, oldest first: "
    "your earlier reports and anything the user answered there. Use it to build on what you already said "
    "(what changed since, what to skip, what the user asked for). It is context, not a new request; your "
    "final response is added to this conversation as the next message.")


def is_routine_chat_token(part: str) -> bool:
    return (part or "").strip().lower() == ROUTINE_CHAT_PLATFORM


def delivers_to_chat(job: dict) -> bool:
    """Whether a successful run of *job* lands in its lasting chat."""
    deliver = job.get("deliver")
    parts = deliver if isinstance(deliver, (list, tuple)) else str(deliver or "").split(",")
    return any(is_routine_chat_token(str(part)) for part in parts)


def routine_chat_target() -> dict:
    return {"platform": ROUTINE_CHAT_PLATFORM, "chat_id": "", "thread_id": None}


def find_chat(store, job_id: str) -> Optional[str]:
    """The live session id of *job_id*'s chat in *store*, else None (none yet, or the user deleted it)."""
    for session_id in store.sessions.recent_model_config_key_ids(ROUTINE_CHAT_MARKER, _LOOKUP_LIMIT):
        record = store.sessions.get(session_id)
        marker = (record.model_config or {}).get(ROUTINE_CHAT_MARKER) if record is not None else None
        if isinstance(marker, dict) and marker.get("job_id") == job_id:
            return str(session_id)
    return None


def recent_context(job: dict) -> str:
    """The recent part of the job's chat for its next run; "" when the job has none to read."""
    if not delivers_to_chat(job):
        return ""
    from persistence_assembly import open_persistence, profile_scope
    store = open_persistence(profile_scope())
    session_id = find_chat(store, str(job.get("id") or ""))
    return _render(store.messages.read_conversation(session_id)) if session_id else ""


def _render(messages) -> str:
    lines: list[str] = []
    room = CONTEXT_CHARS
    for message in reversed(messages):
        line = _line(message)
        if not line:
            continue
        if len(line) > room:
            if not lines:  # one report longer than the whole budget: its opening part still counts
                lines.append(line[:room])
            break
        lines.append(line)
        room -= len(line)
    return "\n\n".join(reversed(lines))


def _line(message) -> str:
    from agent.turn_response_intake import _coerce_content_text
    from cron.prompt_scan import _scan_cron_skill_assembled
    if message.role not in ("user", "assistant") or message.display_kind == "hidden":
        return ""
    text = _coerce_content_text(message.content).strip()
    if not text or message.display_kind == ROUTINE_RUN_KIND:
        return text
    # Per message: one phrase the scan refuses must cost that message, not every later run of the job.
    text, refused = _scan_cron_skill_assembled(text)
    text = "(left out by the safety scan)" if refused else text
    return f"{'You' if message.role == 'assistant' else 'User'}: {text}"
