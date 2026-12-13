"""The Automations chat bar makes routines: what the page gets is always a routine cron accepts, or a question."""

import pytest

from plugins.workflows.core import assist, routine

PLACES = (("telegram", "Telegram"),)
OPEN = {"name": "Știri", "task": "Rezumă știrile.", "schedule": "every 1h", "agent": "default", "deliver": ["discord:7"],
        "conversation": "same"}


def _ask(raw, **request):
    return assist.outcome({"action": "create", "reply": "Gata.", **raw},
                          assist.Request("x", places=PLACES, agents=("ops",), **request))


def test_a_routine_asked_for_in_words_comes_back_ready_to_save():
    result = _ask({"routine": {"name": "Rezumat", "task": "Rezumă emailurile.", "schedule": "0 8 * * 1-5",
                               "agent": "ops", "deliver": ["telegram", "invented"]}})

    assert result.action == "create" and result.workflow is None
    assert result.routine == {"name": "Rezumat", "task": "Rezumă emailurile.", "schedule": "0 8 * * 1-5",
                              "agent": "ops", "deliver": ["telegram"], "conversation": "new"}


@pytest.mark.parametrize("written,read", [
    ("every 30m", "every 30m"), ("Every 2 h", "every 2h"), ("2026-12-12T09:00:00", "2026-12-12T09:00"),
    ("0 9 * * 1-5", "0 9 * * 1-5"), ("99 9 * * *", ""), ("every morning", ""), ("2026-02-31T09:00", ""), (None, ""),
])
def test_a_schedule_is_one_cron_reads_or_none(written, read):
    assert routine.schedule_text(written) == read


@pytest.mark.parametrize("broken", [{"task": "", "schedule": "0 8 * * *"}, {"task": "Fă ceva.", "schedule": "dimineața"}])
def test_a_routine_that_could_not_be_saved_is_never_reported_as_made(broken):
    result = _ask({"routine": broken})

    assert (result.action, result.routine, result.reply) == ("answer", None, "")


def test_a_change_keeps_what_the_owner_did_not_mention():
    result = _ask({"action": "update", "routine": {"name": None, "schedule": "0 7 * * *"}}, routine=OPEN)

    assert result.action == "update"
    assert result.routine == {**OPEN, "schedule": "0 7 * * *"}


def test_a_schedule_set_elsewhere_survives_a_change_to_the_task():
    spoken = {**OPEN, "schedule": "every monday 9am"}

    assert _ask({"action": "update", "routine": {"task": "Altceva."}}, routine=spoken).routine["schedule"] == "every monday 9am"


def test_a_routine_being_set_up_is_finished_from_what_is_already_filled_in():
    started = {**OPEN, "schedule": "", "name": ""}
    result = _ask({"routine": {"schedule": "0 7 * * *"}}, routine=started, making=True)

    assert result.routine["task"] == OPEN["task"] and result.routine["schedule"] == "0 7 * * *"


def test_the_model_is_told_what_is_open_and_where_results_can_go():
    told = assist.instructions(assist.Request("x", routine=OPEN, places=PLACES))

    assert OPEN["task"] in told and '"telegram" (Telegram)' in told
