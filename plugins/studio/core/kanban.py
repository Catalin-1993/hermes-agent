"""Hermes Kanban for Studio: make a project's board, and read the cards on it.

Everything goes through the ``hermes kanban`` command, the documented way to reach Kanban from outside it
(the Whiteboard plugin reaches it the same way). This module runs that one command and nothing else, never
through a shell, and passes the owner's words only as option values.

Reading a board takes the command a couple of seconds, so the cards of each board are kept for a few seconds
per profile home: Studio's Home asks for them every half minute, and several projects are read at once.
"""

from __future__ import annotations

import json
import re
import shutil
import subprocess
import threading
import time
import unicodedata
from concurrent.futures import ThreadPoolExecutor

from hermes_constants import get_hermes_home

TIMEOUT = 20
CARDS_TTL = 15.0
UNAVAILABLE = "Hermes Kanban is not available in this Hermes."

_cards: dict[tuple[str, str], tuple[float, list[dict]]] = {}
_cards_lock = threading.Lock()


class KanbanError(RuntimeError):
    """Kanban refused or could not be reached; the message is Kanban's own, shortened."""


def _hermes(args: list[str]) -> str:
    """Run ``hermes kanban <args>`` and give back what it printed."""
    command = shutil.which("hermes")
    if not command:
        raise KanbanError(UNAVAILABLE)
    done = subprocess.run([command, "kanban", *args], capture_output=True, text=True, encoding="utf-8",
                          errors="replace", timeout=TIMEOUT, check=False)
    if done.returncode != 0:
        message = " ".join(str(done.stderr or done.stdout or "").split())[:200]
        raise KanbanError(message or f"hermes kanban exited with {done.returncode}")
    return done.stdout


def board_slugs() -> set[str]:
    """Every board's slug, archived ones included (their slugs stay taken)."""
    listed = json.loads(_hermes(["boards", "list", "--json"]) or "[]")
    return {str(board["slug"]) for board in listed if isinstance(board, dict) and board.get("slug")}


def slug_for(name: str, taken: set[str]) -> str:
    """A kebab-case slug for ``name`` that no board has yet: diacritics dropped, ``-2``, ``-3``… on a clash."""
    plain = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    base = re.sub(r"[^a-z0-9]+", "-", plain.lower()).strip("-")[:40].strip("-") or "project"
    slug, n = base, 2
    while slug in taken:
        slug, n = f"{base}-{n}", n + 1
    return slug


def create_board(*, name: str, goal: str, color: str) -> str:
    """Make a new board for a project and give back its slug."""
    slug = slug_for(name, board_slugs())
    args = ["boards", "create", slug, "--name", name]
    if goal:
        args += ["--description", goal]
    if color:
        args += ["--color", color]
    _hermes(args)
    return slug


#: How much of a finished card's result a report or a summary carries.
RESULT_CHARS = 1000


def _completed_at(value) -> float | None:
    return float(value) if isinstance(value, (int, float)) and not isinstance(value, bool) else None


def _read_cards(slug: str) -> list[dict]:
    listed = json.loads(_hermes(["--board", slug, "list", "--json"]) or "[]")
    return [
        {"id": str(card["id"]), "title": str(card.get("title") or ""), "status": str(card.get("status") or ""),
         "assignee": card.get("assignee"), "completed_at": _completed_at(card.get("completed_at")),
         "result": " ".join(str(card.get("result") or "").split())[:RESULT_CHARS]}
        for card in listed if isinstance(card, dict) and card.get("id")
    ]


def cards(slug: str, home: str) -> list[dict]:
    """The cards on a board that are not archived, as ``{"id", "title", "status", "assignee", "completed_at",
    "result"}``, kept per profile ``home`` — passed in, since this runs on worker threads that do not carry the
    request's profile."""
    key = (home, slug)
    with _cards_lock:
        kept = _cards.get(key)
    if kept and time.monotonic() - kept[0] < CARDS_TTL:
        return kept[1]
    found = _read_cards(slug)
    with _cards_lock:
        _cards[key] = (time.monotonic(), found)
    return found


def cards_by_board(slugs: list[str]) -> dict[str, list[dict]]:
    """The cards of several boards, read at once. A board Kanban cannot read gives no cards."""
    home = str(get_hermes_home())

    def read(slug: str) -> list[dict]:
        try:
            return cards(slug, home)
        except (KanbanError, ValueError, subprocess.TimeoutExpired):
            return []

    if not slugs:
        return {}
    with ThreadPoolExecutor(max_workers=min(4, len(slugs))) as pool:
        return dict(zip(slugs, pool.map(read, slugs)))


def board_cards(slug: str) -> list[dict]:
    """The cards of one board for the request's own profile; raises ``KanbanError`` when Kanban cannot read it."""
    return cards(slug, str(get_hermes_home()))
