"""Studio's backend against the test's own HERMES_HOME: a project made with its Kanban board, moved on a step,
and what waits on the owner across the projects' boards and the workflow runs. Kanban is the ``hermes kanban``
command; here it is a stand-in that keeps boards and cards in memory and answers the same JSON."""

import json

import pytest
from fastapi import HTTPException

from plugins.studio.core import kanban
from plugins.studio.dashboard import plugin_api
from plugins.workflows.core import model, store


class FakeKanban:
    """``hermes kanban`` in memory: the commands Studio runs, with the JSON the real one prints."""

    def __init__(self) -> None:
        self.boards: dict[str, dict] = {"default": {"slug": "default", "name": "Default"}}
        self.cards: dict[str, list[dict]] = {}
        self.calls: list[list[str]] = []

    def __call__(self, args: list[str]) -> str:
        self.calls.append(args)
        if args[:2] == ["boards", "list"]:
            return json.dumps(list(self.boards.values()))
        if args[:2] == ["boards", "create"]:
            slug = args[2]
            self.boards[slug] = {"slug": slug, "name": args[args.index("--name") + 1]}
            return ""
        if args[0] == "--board" and args[2] == "list":
            return json.dumps(self.cards.get(args[1], []))
        raise AssertionError(f"unexpected kanban call {args}")


@pytest.fixture
def board(monkeypatch):
    fake = FakeKanban()
    monkeypatch.setattr(kanban, "_hermes", fake)
    kanban._cards.clear()
    return fake


def test_a_new_project_gets_its_own_board_and_starts_at_the_idea(board):
    first = plugin_api.create_project(plugin_api.CreateBody(name="Magazin de cafea", goal="Lansare în 14 zile"))
    second = plugin_api.create_project(plugin_api.CreateBody(name="Magazin de cafea"))

    assert first["project"]["board"] == "magazin-de-cafea"
    assert second["project"]["board"] == "magazin-de-cafea-2"
    assert board.boards["magazin-de-cafea"]["name"] == "Magazin de cafea"
    assert first["project"]["step"] == "idea"
    listed = plugin_api.list_projects()["projects"]
    assert [p["id"] for p in listed] == [second["project"]["id"], first["project"]["id"]]


def test_moving_a_project_on_a_step_is_kept_and_puts_it_first(board):
    older = plugin_api.create_project(plugin_api.CreateBody(name="Campanie"))["project"]
    plugin_api.create_project(plugin_api.CreateBody(name="Investiții"))

    plugin_api.update_project(older["id"], plugin_api.UpdateBody(step="work"))

    listed = plugin_api.list_projects()["projects"]
    assert listed[0]["id"] == older["id"] and listed[0]["step"] == "work"
    with pytest.raises(HTTPException) as missing:
        plugin_api.update_project("sp_missing", plugin_api.UpdateBody(step="results"))
    assert missing.value.status_code == 404


def test_waiting_lists_the_cards_that_stopped_for_a_person_and_the_runs_at_an_approval(board):
    project = plugin_api.create_project(plugin_api.CreateBody(name="Cafea"))["project"]
    board.cards["cafea"] = [
        {"id": "t1", "title": "Alege furnizorul de plăți", "status": "blocked"},
        {"id": "t2", "title": "Coș de cumpărături", "status": "review"},
        {"id": "t3", "title": "Pagina principală", "status": "running"},
    ]
    flow = store.create_workflow(model.normalize({"name": "Raport zilnic", "nodes": [
        {"id": "t", "kind": "trigger", "config": {"type": "manual"}}]}))
    run_id = store.create_run(flow, mode="full", start_node=None, trigger={})
    store.update_run(run_id, status="waiting", started_at=1.0, waiting_node="approve")

    items = plugin_api.list_waiting()["items"]

    assert [(i["kind"], i["id"]) for i in items] == [("card", "t1"), ("card", "t2"), ("run", run_id)]
    assert items[0]["project"] == project["id"] and items[0]["board"] == "cafea"
    assert items[2]["title"] == "Raport zilnic"


def test_a_projects_cards_carry_what_was_done_and_when(board):
    project = plugin_api.create_project(plugin_api.CreateBody(name="Cafea"))["project"]
    board.cards["cafea"] = [
        {"id": "t1", "title": "Pagina principală", "status": "done", "assignee": "default",
         "completed_at": 1793026652, "result": "Pagina   e  gata,\n cu meniul nou."},
        {"id": "t2", "title": "Coș de cumpărături", "status": "running", "completed_at": None, "result": None},
    ]

    cards = plugin_api.project_cards(project["id"])["cards"]

    assert cards[0] == {"id": "t1", "title": "Pagina principală", "status": "done", "assignee": "default",
                        "completed_at": 1793026652.0, "result": "Pagina e gata, cu meniul nou."}
    assert cards[1]["completed_at"] is None and cards[1]["result"] == ""
    with pytest.raises(HTTPException) as missing:
        plugin_api.project_cards("sp_missing")
    assert missing.value.status_code == 404


def test_a_project_keeps_the_library_folder_its_results_are_saved_in(board):
    project = plugin_api.create_project(plugin_api.CreateBody(name="Cafea"))["project"]
    assert project["library_folder"] == ""

    plugin_api.update_project(project["id"], plugin_api.UpdateBody(library_folder="fd_0123456789abcdef"))

    assert plugin_api.list_projects()["projects"][0]["library_folder"] == "fd_0123456789abcdef"
    with pytest.raises(ValueError):
        plugin_api.UpdateBody(library_folder="../../etc")
