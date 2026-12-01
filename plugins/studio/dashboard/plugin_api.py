"""Studio plugin — backend routes, mounted at /api/plugins/studio/.

Thin handlers over ``plugins.studio.core``: the owner's projects (list, create — which makes the project's
Kanban board — update, which is how the owner renames a project, moves it on a step or keeps its Library folder,
and delete, which forgets the project and leaves its board), the
cards of a project's board and what the Work zone does to one card (read it, add one, answer it, settle its
review), the automations, and what waits on the owner.
"""

from __future__ import annotations

import re
from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from plugins.studio.core import automations, kanban, projects
from plugins.studio.core.projects import Project, Step
from plugins.studio.core.waiting import waiting

router = APIRouter()

#: A CSS colour as the app's swatches write it (``hsl(30 70% 55%)``, ``#8b5cf6``), or none.
COLOR = r"^[#a-zA-Z0-9(),.%\s-]{0,40}$"
#: A Library item id.
LIBRARY_ID = r"^[A-Za-z0-9_-]{1,64}$"


class CreateBody(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    goal: str = Field(default="", max_length=400)
    color: str = Field(default="", pattern=COLOR)


class CardBody(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    body: str = Field(default="", max_length=4000)
    #: An idea: the card waits to be sorted instead of going straight to work.
    triage: bool = False


class AnswerBody(BaseModel):
    text: str = Field(min_length=1, max_length=4000)


class ReviewBody(BaseModel):
    approve: bool
    note: str = Field(default="", max_length=4000)


#: A Kanban task id.
CARD_ID = r"^t_[A-Za-z0-9]{1,60}$"


class UpdateBody(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=80)
    goal: Optional[str] = Field(default=None, max_length=400)
    step: Optional[Step] = None
    library_folder: Optional[str] = Field(default=None, pattern=LIBRARY_ID)


@router.get("/projects")
def list_projects() -> dict:
    return {"projects": [project.to_dict() for project in projects.list_projects()]}


@router.post("/projects")
def create_project(body: CreateBody) -> dict:
    name, goal = body.name.strip(), body.goal.strip()
    if not name:
        raise HTTPException(422, "A project needs a name.")
    try:
        board = kanban.create_board(name=name, goal=goal, color=body.color)
    except kanban.KanbanError as error:
        raise HTTPException(502, str(error)) from error
    return {"project": projects.create_project(name=name, goal=goal, color=body.color, board=board).to_dict()}


@router.patch("/projects/{project_id}")
def update_project(project_id: str, body: UpdateBody) -> dict:
    updated = projects.update_project(
        project_id, name=body.name.strip() if body.name else None,
        goal=body.goal.strip() if body.goal is not None else None, step=body.step,
        library_folder=body.library_folder,
    )
    if updated is None:
        raise HTTPException(404, "No such project.")
    return {"project": updated.to_dict()}


@router.delete("/projects/{project_id}")
def delete_project(project_id: str) -> dict:
    if not projects.delete_project(project_id):
        raise HTTPException(404, "No such project.")
    return {"ok": True}


def _project(project_id: str) -> Project:
    project = projects.get_project(project_id)
    if project is None:
        raise HTTPException(404, "No such project.")
    return project


def _card_id(card_id: str) -> str:
    if not re.match(CARD_ID, card_id):
        raise HTTPException(422, "Not a card id.")
    return card_id


def _kanban(write):
    """Run a Kanban call; Kanban refusing (or unreachable) answers 502 with its own words."""
    try:
        return write()
    except kanban.KanbanError as error:
        raise HTTPException(502, str(error)) from error


@router.get("/projects/{project_id}/cards")
def project_cards(project_id: str) -> dict:
    board = _project(project_id).board
    return {"cards": _kanban(lambda: kanban.board_cards(board))}


@router.post("/projects/{project_id}/cards")
def add_card(project_id: str, body: CardBody) -> dict:
    board, title = _project(project_id).board, body.title.strip()
    if not title:
        raise HTTPException(422, "A card needs a title.")
    return {"id": _kanban(lambda: kanban.create_card(board, title=title, body=body.body.strip(), triage=body.triage))}


@router.get("/projects/{project_id}/cards/{card_id}")
def card(project_id: str, card_id: str) -> dict:
    board, card_id = _project(project_id).board, _card_id(card_id)
    return {"card": _kanban(lambda: kanban.card_detail(board, card_id))}


@router.post("/projects/{project_id}/cards/{card_id}/answer")
def answer_card(project_id: str, card_id: str, body: AnswerBody) -> dict:
    board, card_id = _project(project_id).board, _card_id(card_id)
    _kanban(lambda: kanban.answer(board, card_id, body.text.strip()))
    return {"ok": True}


@router.post("/projects/{project_id}/cards/{card_id}/review")
def review_card(project_id: str, card_id: str, body: ReviewBody) -> dict:
    board, card_id = _project(project_id).board, _card_id(card_id)
    _kanban(lambda: kanban.review(board, card_id, approve=body.approve, note=body.note.strip()))
    return {"ok": True}


@router.get("/automations")
def list_automations() -> dict:
    return automations.overview()


@router.get("/waiting")
def list_waiting() -> dict:
    return {"items": waiting(projects.list_projects())}
