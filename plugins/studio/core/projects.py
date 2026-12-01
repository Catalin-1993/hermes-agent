"""Studio's projects: one record per project, beside the Kanban board that holds its work.

A project is a name, an optional goal and colour, the slug of its Kanban board, the step the owner has
reached — idea, work, results — so Studio can lead them on from where they stopped, and the
Library folder its results are saved in (made the first time one is saved). The records
live in one JSON file in the profile's home (``studio/projects.json``), written whole and atomically.
"""

from __future__ import annotations

import json
import os
import tempfile
import time
import uuid
from dataclasses import asdict, dataclass, replace
from pathlib import Path
from typing import Literal, Optional, get_args

from hermes_constants import get_hermes_home

Step = Literal["idea", "work", "results"]
STEPS: tuple[Step, ...] = get_args(Step)
#: Steps an earlier Studio stored, read as the step that holds them now: automations live in the Work zone.
LEGACY_STEPS: dict[str, Step] = {"automations": "work"}


@dataclass(frozen=True)
class Project:
    id: str
    name: str
    goal: str
    color: str
    board: str
    step: Step
    created_at: float
    updated_at: float
    library_folder: str = ""

    def to_dict(self) -> dict:
        return asdict(self)


def _path() -> Path:
    return get_hermes_home() / "studio" / "projects.json"


def _parse(raw: dict) -> Optional[Project]:
    """A stored record, or None for one this version cannot read (it is kept on disk, never rewritten away)."""
    step = LEGACY_STEPS.get(raw.get("step"), raw.get("step"))
    if not isinstance(raw.get("id"), str) or not isinstance(raw.get("board"), str) or step not in STEPS:
        return None
    return Project(
        id=raw["id"], name=str(raw.get("name") or ""), goal=str(raw.get("goal") or ""),
        color=str(raw.get("color") or ""), board=raw["board"], step=step,
        created_at=float(raw.get("created_at") or 0), updated_at=float(raw.get("updated_at") or 0),
        library_folder=str(raw.get("library_folder") or ""),
    )


def _read() -> list[dict]:
    path = _path()
    if not path.exists():
        return []
    data = json.loads(path.read_text(encoding="utf-8-sig"))
    return [entry for entry in data.get("projects", []) if isinstance(entry, dict)]


def _write(entries: list[dict]) -> None:
    path = _path()
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=".projects-", suffix=".json")
    with os.fdopen(fd, "w", encoding="utf-8") as out:
        json.dump({"projects": entries}, out, ensure_ascii=False, indent=2)
    os.replace(tmp, path)


def list_projects() -> list[Project]:
    """Every project, the one touched last first."""
    projects = [project for project in map(_parse, _read()) if project]
    return sorted(projects, key=lambda project: project.updated_at, reverse=True)


def get_project(project_id: str) -> Optional[Project]:
    return next((project for project in list_projects() if project.id == project_id), None)


def create_project(*, name: str, goal: str, color: str, board: str) -> Project:
    now = time.time()
    project = Project(id=f"sp_{uuid.uuid4().hex[:12]}", name=name, goal=goal, color=color, board=board,
                      step="idea", created_at=now, updated_at=now)
    _write([*_read(), project.to_dict()])
    return project


def update_project(project_id: str, *, name: Optional[str] = None, goal: Optional[str] = None,
                   step: Optional[Step] = None, library_folder: Optional[str] = None) -> Optional[Project]:
    """The project with the given fields changed, or None when there is no such project."""
    entries = _read()
    fields = (("name", name), ("goal", goal), ("step", step), ("library_folder", library_folder))
    for index, entry in enumerate(entries):
        project = _parse(entry)
        if project and project.id == project_id:
            changes = {key: value for key, value in fields if value is not None}
            updated = replace(project, **changes, updated_at=time.time())
            entries[index] = {**entry, **updated.to_dict()}
            _write(entries)
            return updated
    return None


def delete_project(project_id: str) -> bool:
    """Forget the project; its Kanban board and what it made stay where they are. False when there is none."""
    entries = _read()
    kept = [entry for entry in entries if entry.get("id") != project_id]
    if len(kept) == len(entries):
        return False
    _write(kept)
    return True
