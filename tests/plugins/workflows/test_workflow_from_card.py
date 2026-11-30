"""A workflow made from something that says what to do — a Kanban card's "Automate this": it starts by hand,
with one agent step whose task is the card's words, ready to run."""

from plugins.workflows.dashboard import plugin_api


def test_a_new_workflow_starts_with_the_task_it_was_made_from():
    detail = plugin_api.create_workflow(plugin_api.CreateBody(name="Raport săptămânal", task="  Adună comenzile.  "))

    trigger, agent = detail["nodes"]
    assert detail["name"] == "Raport săptămânal"
    assert trigger["config"]["type"] == "manual"
    assert agent["kind"] == "agent" and agent["config"]["task"] == "Adună comenzile."
    assert not [problem for problem in detail["problems"] if problem["node_id"] == agent["id"]]


def test_a_new_workflow_without_a_task_still_waits_for_one():
    detail = plugin_api.create_workflow(plugin_api.CreateBody(name="Gol"))

    assert detail["nodes"][1]["config"]["task"] == ""
