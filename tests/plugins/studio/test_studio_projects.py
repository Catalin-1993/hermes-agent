"""Studio's backend against the test's own HERMES_HOME: a project made with its Kanban board, moved on a step,
and what waits on the owner across the projects' boards and the workflow runs. Kanban is the ``hermes kanban``
command; here it is a stand-in that keeps boards and cards in memory and answers the same JSON."""

import json

import pytest
from fastapi import HTTPException

from plugins.studio.core import kanban, projects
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
            name = next(arg.split("=", 1)[1] for arg in args if arg.startswith("--name="))
            self.boards[slug] = {"slug": slug, "name": name}
            return ""
        if args[0] == "--board":
            return self.on_board(args[1], args[2], args[3:])
        raise AssertionError(f"unexpected kanban call {args}")

    def on_board(self, slug: str, command: str, rest: list[str]) -> str:
        cards = self.cards.setdefault(slug, [])
        positional = rest[rest.index("--") + 1:] if "--" in rest else []
        find = lambda card_id: next(card for card in cards if card["id"] == card_id)
        if command == "list":
            return json.dumps(cards)
        if command == "show":
            card = find(positional[0])
            return json.dumps({"task": card, "comments": card.get("comments", []), "runs": card.get("runs", [])})
        if command == "create":
            body = next((arg.split("=", 1)[1] for arg in rest if arg.startswith("--body=")), "")
            card = {"id": f"t_{len(cards) + 1}", "title": positional[0], "body": body,
                    "status": "triage" if "--triage" in rest else "todo"}
            cards.append(card)
            return json.dumps(card)
        status = {"unblock": "ready", "complete": "done", "reopen-review": "ready"}
        if command in status:
            find(positional[0])["status"] = status[command]
            return ""
        if command == "comment":
            find(positional[0]).setdefault("comments", []).append({"author": "user", "body": positional[1]})
            return ""
        raise AssertionError(f"unexpected board command {command} {rest}")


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


def test_a_project_left_at_the_old_automations_step_opens_at_work(board):
    made = plugin_api.create_project(plugin_api.CreateBody(name="Vechi"))["project"]
    path = projects._path()
    stored = json.loads(path.read_text())
    stored["projects"][0]["step"] = "automations"
    path.write_text(json.dumps(stored))

    assert plugin_api.list_projects()["projects"][0]["step"] == "work"
    assert plugin_api.update_project(made["id"], plugin_api.UpdateBody(name="Nou"))["project"]["step"] == "work"


def test_deleting_a_project_forgets_only_it_and_keeps_its_board(board):
    gone = plugin_api.create_project(plugin_api.CreateBody(name="Gone"))["project"]
    kept = plugin_api.create_project(plugin_api.CreateBody(name="Kept"))["project"]

    assert plugin_api.delete_project(gone["id"]) == {"ok": True}
    assert [p["id"] for p in plugin_api.list_projects()["projects"]] == [kept["id"]]
    assert "gone" in board.boards
    with pytest.raises(HTTPException) as missing:
        plugin_api.delete_project(gone["id"])
    assert missing.value.status_code == 404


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
                        "started_at": None, "completed_at": 1793026652.0, "result": "Pagina e gata, cu meniul nou."}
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


def test_an_idea_becomes_a_card_waiting_to_be_sorted_and_shows_at_once(board):
    project = plugin_api.create_project(plugin_api.CreateBody(name="Cafea"))["project"]
    assert plugin_api.project_cards(project["id"])["cards"] == []

    plugin_api.add_card(project["id"], plugin_api.CardBody(title="-- Abonament lunar", triage=True))
    plugin_api.add_card(project["id"], plugin_api.CardBody(title="Coș", body="--triage nu e o opțiune"))

    cards = plugin_api.project_cards(project["id"])["cards"]
    assert [(c["title"], c["status"]) for c in cards] == [("-- Abonament lunar", "triage"), ("Coș", "todo")]
    assert board.cards["cafea"][1]["body"] == "--triage nu e o opțiune"


def test_answering_a_blocked_card_puts_the_answer_on_it_and_sends_it_back_to_work(board):
    project = plugin_api.create_project(plugin_api.CreateBody(name="Cafea"))["project"]
    board.cards["cafea"] = [{"id": "t_pay", "title": "Plăți", "status": "blocked", "assignee": "dev",
                             "runs": [{"outcome": "blocked", "summary": "Stripe sau Netopia?"}],
                             "comments": [{"author": "dev", "body": "Am comparat doi furnizori.", "created_at": 5}]}]

    shown = plugin_api.card(project["id"], "t_pay")["card"]
    assert shown["question"] == "Stripe sau Netopia?"
    assert shown["activity"] == [{"author": "dev", "text": "Am comparat doi furnizori.", "at": 5.0}]

    plugin_api.answer_card(project["id"], "t_pay", plugin_api.AnswerBody(text="Netopia."))

    assert board.cards["cafea"][0]["status"] == "ready"
    assert board.cards["cafea"][0]["comments"][-1]["body"] == "Netopia."
    with pytest.raises(HTTPException) as bad:
        plugin_api.card(project["id"], "--json")
    assert bad.value.status_code == 422


def test_a_review_is_approved_into_done_or_sent_back_with_the_note(board):
    project = plugin_api.create_project(plugin_api.CreateBody(name="Cafea"))["project"]
    board.cards["cafea"] = [{"id": "t_a", "title": "Meniu", "status": "review"},
                            {"id": "t_b", "title": "Logo", "status": "review"}]

    plugin_api.review_card(project["id"], "t_a", plugin_api.ReviewBody(approve=True))
    plugin_api.review_card(project["id"], "t_b", plugin_api.ReviewBody(approve=False, note="Mai mare."))

    assert [c["status"] for c in board.cards["cafea"]] == ["done", "ready"]
    assert board.cards["cafea"][1]["comments"][-1]["body"] == "Mai mare."


def test_automations_list_each_workflow_and_how_the_weeks_runs_ended():
    flow = store.create_workflow(model.starter("Raport"))
    for status in ("succeeded", "succeeded", "failed", "waiting"):
        run_id = store.create_run(flow, mode="full", start_node=None, trigger={})
        store.update_run(run_id, status=status)

    shown = plugin_api.list_automations()

    assert shown["week"] == {"succeeded": 2, "failed": 1}
    assert [(w["name"], w["trigger"]) for w in shown["workflows"]] == [("Raport", "manual")]
