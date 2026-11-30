"""Hermes Kanban for Studio: make a project's board, read the cards on it, and the few things Studio's Work zone
does to one card — read it whole, add one, answer an agent's question, settle a review.

Everything goes through the ``hermes kanban`` command, the documented way to reach Kanban from outside it
(the Whiteboard plugin reaches it the same way). This module runs that one command and nothing else, never
through a shell; the owner's words go in as ``--option=value`` or after ``--``, so none can read as an option.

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
    args = ["boards", "create", slug, f"--name={name}"]
    if goal:
        args.append(f"--description={goal}")
    if color:
        args.append(f"--color={color}")
    _hermes(args)
    return slug


#: How much of a finished card's result a report or a summary carries.
RESULT_CHARS = 1000


#: How many of a card's comments the Work zone shows as its activity.
ACTIVITY = 8


def _time(value) -> float | None:
    return float(value) if isinstance(value, (int, float)) and not isinstance(value, bool) else None


def _text(value, limit: int = RESULT_CHARS) -> str:
    return " ".join(str(value or "").split())[:limit]


def _read_cards(slug: str) -> list[dict]:
    listed = json.loads(_hermes(["--board", slug, "list", "--json"]) or "[]")
    return [
        {"id": str(card["id"]), "title": str(card.get("title") or ""), "status": str(card.get("status") or ""),
         "assignee": card.get("assignee"), "started_at": _time(card.get("started_at")),
         "completed_at": _time(card.get("completed_at")), "result": _text(card.get("result"))}
        for card in listed if isinstance(card, dict) and card.get("id")
    ]


def cards(slug: str, home: str) -> list[dict]:
    """The cards on a board that are not archived, as ``{"id", "title", "status", "assignee", "started_at",
    "completed_at", "result"}``, kept per profile ``home`` — passed in, since this runs on worker threads that do
    not carry the request's profile."""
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


def _forget(slug: str) -> None:
    """Drop the kept cards of a board, so the next read shows a write Studio just made."""
    with _cards_lock:
        _cards.pop((str(get_hermes_home()), slug), None)


def _question(shown: dict) -> str:
    """What a blocked card asks the owner: the summary its worker stopped with, else the newest comment."""
    blocked = [run for run in shown.get("runs") or [] if isinstance(run, dict) and run.get("outcome") == "blocked"]
    if blocked:
        return _text(blocked[-1].get("summary"))
    comments = [c for c in shown.get("comments") or [] if isinstance(c, dict)]
    return _text(comments[-1].get("body")) if comments else ""


def card_detail(slug: str, card_id: str) -> dict:
    """One card of the board, whole: its words, what it asks the owner when it is blocked, and its recent
    comments, newest first."""
    shown = json.loads(_hermes(["--board", slug, "show", "--json", "--", card_id]) or "{}")
    task = shown.get("task") if isinstance(shown, dict) else None
    if not isinstance(task, dict) or not task.get("id"):
        raise KanbanError(f"No card {card_id} on this board.")
    comments = [c for c in shown.get("comments") or [] if isinstance(c, dict)][-ACTIVITY:]
    return {
        "id": str(task["id"]), "title": str(task.get("title") or ""), "body": str(task.get("body") or ""),
        "status": str(task.get("status") or ""), "assignee": task.get("assignee"),
        "started_at": _time(task.get("started_at")), "completed_at": _time(task.get("completed_at")),
        "result": _text(task.get("result") or shown.get("latest_summary")),
        "question": _question(shown) if task.get("status") == "blocked" else "",
        "activity": [{"author": str(c.get("author") or ""), "text": _text(c.get("body"), 400),
                      "at": _time(c.get("created_at"))} for c in reversed(comments)],
    }


def create_card(slug: str, *, title: str, body: str, triage: bool) -> str:
    """A new card on the board — waiting to be sorted (an idea) or ready to be worked; gives back its id."""
    args = ["--board", slug, "create", "--json", "--created-by", "studio"]
    if body:
        args.append(f"--body={body}")
    if triage:
        args.append("--triage")
    created = json.loads(_hermes([*args, "--", title]) or "{}")
    _forget(slug)
    return str(created.get("id") or "")


def answer(slug: str, card_id: str, text: str) -> None:
    """The owner answers a blocked card: the answer goes on it as a comment and the card goes back to work."""
    _hermes(["--board", slug, "comment", "--", card_id, text])
    _hermes(["--board", slug, "unblock", "--", card_id])
    _forget(slug)


def review(slug: str, card_id: str, *, approve: bool, note: str) -> None:
    """The owner settles a card waiting for review: approved, it is done; sent back, it returns to work with the
    owner's note on it."""
    if approve:
        _hermes(["--board", slug, "complete", "--", card_id])
    else:
        if note:
            _hermes(["--board", slug, "comment", "--", card_id, note])
        _hermes(["--board", slug, "reopen-review", "--", card_id])
    _forget(slug)
