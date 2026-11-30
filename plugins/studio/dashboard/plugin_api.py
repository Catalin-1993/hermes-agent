"""Studio plugin — backend routes, mounted at /api/plugins/studio/.

Thin handlers over ``plugins.studio.core``: the owner's projects (list, create — which makes the project's
Kanban board — and update, which is how the owner moves a project on a step), and what waits on them.
"""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from plugins.studio.core import kanban, projects
from plugins.studio.core.projects import Step
from plugins.studio.core.waiting import waiting

router = APIRouter()

#: A CSS colour as the app's swatches write it (``hsl(30 70% 55%)``, ``#8b5cf6``), or none.
COLOR = r"^[#a-zA-Z0-9(),.%\s-]{0,40}$"


class CreateBody(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    goal: str = Field(default="", max_length=400)
    color: str = Field(default="", pattern=COLOR)


class UpdateBody(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=80)
    goal: Optional[str] = Field(default=None, max_length=400)
    step: Optional[Step] = None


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
    )
    if updated is None:
        raise HTTPException(404, "No such project.")
    return {"project": updated.to_dict()}


@router.get("/waiting")
def list_waiting() -> dict:
    return {"items": waiting(projects.list_projects())}
