"""The Automations chat bar: whatever the model answers, the page gets a workflow it can store as it is — a new
one, the open one changed in place (its steps keep their ids and places), or only a reply."""

import base64

from plugins.workflows.core import assist, model


def _job(task: str = "Rezumă emailurile.") -> dict:
    return {
        "name": "Rezumat zilnic",
        "nodes": [
            {"id": "n1", "kind": "trigger", "config": {"type": "schedule", "schedule": {"mode": "daily", "time": "08:00"}}},
            {"id": "n2", "kind": "agent", "config": {"task": task}},
        ],
        "edges": [{"source": "n1", "target": "n2"}],
    }


def test_a_created_job_is_a_stored_shape_with_its_steps_laid_out_in_order():
    result = assist.outcome({"action": "create", "reply": "Gata.", "workflow": _job()}, assist.Request("rezumat zilnic"))

    assert result.action == "create" and result.reply == "Gata."
    trigger, agent = result.workflow["nodes"]
    assert trigger["config"]["schedule"]["time"] == "08:00"
    assert agent["config"]["task"] == "Rezumă emailurile."
    assert agent["x"] > trigger["x"]
    assert result.workflow == model.normalize(result.workflow)


def test_an_update_keeps_the_open_workflows_places_and_its_notes():
    current = model.normalize({**_job(), "nodes": [
        {**_job()["nodes"][0], "x": 40, "y": 70},
        {**_job()["nodes"][1], "x": 500, "y": 70},
        {"id": "note1", "kind": "note", "x": 0, "y": 400, "config": {"text": "de citit"}},
    ]})
    changed = {**_job("Rezumă emailurile și trimite-le pe Telegram."), "nodes": [
        _job()["nodes"][0], {"id": "n2", "kind": "agent", "config": {"task": "Rezumă și trimite."}},
        {"id": "n3", "kind": "approval", "config": {"message": "Trimit?"}},
    ], "edges": [{"source": "n1", "target": "n2"}, {"source": "n2", "target": "n3"}]}

    result = assist.outcome({"action": "update", "reply": "Am adăugat.", "workflow": changed},
                            assist.Request("adaugă o aprobare", current=current))

    by_id = {node["id"]: node for node in result.workflow["nodes"]}
    assert (by_id["n1"]["x"], by_id["n2"]["x"]) == (40, 500)
    assert by_id["n3"]["kind"] == "approval" and "note1" in by_id


def test_an_answer_that_is_not_a_workflow_is_only_a_reply():
    assert assist.outcome({"action": "answer", "reply": "La ce oră?"}, assist.Request("x")).workflow is None
    assert assist.outcome("not json", assist.Request("x")).action == "answer"
    # Nothing open to change: the change is made as a new workflow.
    assert assist.outcome({"action": "update", "workflow": _job()}, assist.Request("x")).action == "create"


def test_a_fenced_json_answer_is_read():
    assert assist._json('```json\n{"action": "answer", "reply": "ok"}\n```') == {"action": "answer", "reply": "ok"}


def test_attachments_are_text_inline_and_images_as_bytes():
    text = assist.attachment("note.txt", "data:text/plain;base64," + base64.b64encode(b"buna").decode())
    image = assist.attachment("p.png", "data:image/png;base64," + base64.b64encode(b"\x89PNG").decode())

    assert text.text == "buna" and text.image is None
    assert image.image == b"\x89PNG" and image.mime_type == "image/png"


def test_a_picked_file_is_read_from_its_path_and_a_missing_one_is_skipped(tmp_path):
    (tmp_path / "plan.md").write_text("de făcut")
    (tmp_path / "shot.png").write_bytes(b"\x89PNG")

    assert assist.attachment_at("plan.md", str(tmp_path / "plan.md")).text == "de făcut"
    assert assist.attachment_at("", str(tmp_path / "shot.png")).image == b"\x89PNG"
    assert assist.attachment_at("gone.txt", str(tmp_path / "gone.txt")) is None


def test_a_model_the_plugin_may_not_pick_falls_back_to_the_profiles_model_and_says_so(monkeypatch):
    from types import SimpleNamespace

    from agent import plugin_llm

    asked = []

    class FakeLlm:
        def __init__(self, plugin_id):
            pass

        def complete_structured(self, **kwargs):
            asked.append(kwargs.get("model"))
            if kwargs.get("model"):
                raise plugin_llm.PluginLlmTrustError("not allowed")
            return SimpleNamespace(parsed={"action": "answer", "reply": "Bună."}, text="", model="profile-model")

    monkeypatch.setattr(plugin_llm, "PluginLlm", FakeLlm)

    result = assist.run(assist.Request("salut", pick=("openrouter", "some/model")))

    assert asked == ["some/model", None]
    assert result.reply == "Bună." and result.model_denied
