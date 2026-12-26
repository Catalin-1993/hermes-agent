"""Streaming Hub — Hermes agent plugin.

The agent half registers five tools that read and drive the same state the
Desktop page renders (``dashboard/plugin_api.py``):

    streaming_search     free-text search across the cached catalog
    streaming_recommend  ranked picks from the user's services + taste profile
    streaming_play       push a title to the page as a live play command
    streaming_status     provider/cache configuration snapshot
    streaming_library    continue-watching list and saved titles

The shared state lives in ``dashboard/state.py`` so the tool handlers and the
HTTP router see one catalog, one command queue and one continue-watching list.
"""

from __future__ import annotations

# Relative, not ``hermes_plugins.streaming_hub``: a second profile loads this package under a
# suffixed name, and an absolute import there would reach the first profile's copy.
from .tools import HANDLERS, SCHEMAS


_TOOL_EMOJI = {
    "streaming_search": "🔎",
    "streaming_recommend": "🎬",
    "streaming_play": "▶️",
    "streaming_status": "📡",
    "streaming_library": "📚",
}


def register(ctx) -> None:
    for name, schema in SCHEMAS.items():
        ctx.register_tool(
            name=name,
            toolset="streaming",
            schema=schema,
            handler=HANDLERS[name],
            emoji=_TOOL_EMOJI.get(name, "🎞️"),
        )
