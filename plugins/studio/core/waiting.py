"""What waits on the owner, across Studio: the cards of their projects' boards that stopped for a person
(Blocked — a question, a decision, a missing access — and Review — work done, waiting for their look), and the
workflow runs stopped at an Approval or an Answer step.

One list, oldest kind of wait first within each project, so Studio's Home can say in one place what needs
the owner and open the tab where they act on it.
"""

from __future__ import annotations

from typing import Literal

from plugins.studio.core import kanban
from plugins.studio.core.projects import Project
from plugins.workflows.core import store as workflows

#: The card states that wait on a person, in the order Home lists them.
CARD_WAITS: tuple[Literal["blocked", "review"], ...] = ("blocked", "review")


def card_items(projects: list[Project]) -> list[dict]:
    on_board = kanban.cards_by_board([project.board for project in projects])
    return [
        {"kind": "card", "id": card["id"], "title": card["title"], "status": status,
         "project": project.id, "board": project.board}
        for project in projects
        for status in CARD_WAITS
        for card in on_board.get(project.board, [])
        if card["status"] == status
    ]


def run_items() -> list[dict]:
    return [
        {"kind": "run", "id": run["run_id"], "title": run["workflow"], "workflow": run["workflow_id"],
         "since": run["since"]}
        for run in workflows.waiting_runs()
    ]


def waiting(projects: list[Project]) -> list[dict]:
    return [*card_items(projects), *run_items()]
