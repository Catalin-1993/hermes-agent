"""Cron delivery to the places Hermes itself holds: a Group Chat, the Inbox, the job's lasting chat and a
local chat. None of them has a platform adapter, so ``scheduler_delivery._deliver_result`` sends them here."""
from __future__ import annotations

from typing import Optional

from cron import inbox, routine_chat
from cron.scheduler_delivery_room import ROOM_PLATFORM, deliver_to_room

IN_HERMES_PLATFORMS = frozenset({ROOM_PLATFORM, inbox.INBOX_PLATFORM, routine_chat.ROUTINE_CHAT_PLATFORM, "local"})


def deliver_in_hermes(
    job: dict, target: dict, content: str, mirror_text: str, cleaned_content: str, *, for_failure: bool
) -> Optional[str]:
    """None on success, else the error. ``content`` is the raw result, ``mirror_text`` the redacted text
    without its file lines, ``cleaned_content`` that text inside the cron header and footer."""
    platform = target["platform"]
    if platform == ROOM_PLATFORM:
        return deliver_to_room(job, content, target["chat_id"], for_failure=for_failure)
    if platform == inbox.INBOX_PLATFORM:
        return inbox.file_run(job, mirror_text)
    from hermes_constants import get_hermes_home
    if platform == routine_chat.ROUTINE_CHAT_PLATFORM:
        from gateway.session_routine_chat import deliver_to_routine_chat
        return deliver_to_routine_chat(get_hermes_home(), job, content, for_failure=for_failure)
    from gateway.session_cron import deliver_to_local_chat
    return deliver_to_local_chat(get_hermes_home(), target["chat_id"], cleaned_content, diagnostic=for_failure)
