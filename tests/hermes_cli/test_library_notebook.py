"""Brain's notebook (the second library): the two spaces stay apart, pages are kept under one key, what the
owner edited or deleted is respected, and "About you" is the real memory."""

import json
import time
from types import SimpleNamespace

import pytest

from hermes_cli import library_db as ldb
from hermes_cli import library_notebook as nb
from hermes_cli import library_notebook_about as about
from hermes_cli import library_notebook_scribe as scribe


@pytest.fixture
def conn():
    with ldb.connect_closing() as c:
        nb.ensure_schema(c)
        yield c


def _store_listing(*rows):
    """A profile's store reader whose listing answers ``rows``."""
    entries = [SimpleNamespace(as_list_row=lambda row=row: dict(row)) for row in rows]
    return SimpleNamespace(sessions=SimpleNamespace(list_sessions=lambda *_a, **_k: entries))


def _conversation(conn, sid="s1", summary="We chose Postgres.", parent=None):
    return nb.upsert_page(
        conn, key=f"conversation:{sid}", kind="conversation", title="Database choice", parent=parent,
        state={"title": "Database choice", "summary": summary, "decisions": [{"text": "Use Postgres", "why": "it scales"}],
               "next": ["Write the schema"], "learned": [], "details": "", "date": time.time()},
        note=summary)


def test_the_two_libraries_never_mix(conn):
    mine = ldb.create_page(conn, title="Mine", markdown="my own")
    folder = nb.ensure_folder(conn, "projects", "Projects")
    notes = _conversation(conn, parent=folder)

    assert [i.id for i in ldb.list_items(conn)] == [mine.id]
    assert {i.id for i in ldb.list_items(conn, space="agent")} >= {notes.id, folder}
    assert notes.space == "agent" and notes.created_by == "agent" and notes.visibility == "open"
    # Something made inside Brain's folder belongs to Brain's notebook, and cannot be moved out of it.
    inside = ldb.create_page(conn, title="Mine too", parent_id=folder)
    assert inside.space == "agent"
    with pytest.raises(ValueError):
        ldb.move_items(conn, [mine.id], folder)


def test_a_key_keeps_one_page_and_rewrites_it(conn):
    first = _conversation(conn, summary="First version.")
    second = _conversation(conn, summary="Second version.")

    assert first.id == second.id
    assert "Second version." in second.markdown and "First version." not in second.markdown
    assert len([i for i in ldb.list_items(conn, space="agent", kind="page")]) == 1


def test_a_page_the_owner_edited_is_never_rewritten(conn):
    page = _conversation(conn, summary="Brain's words.")
    ldb.update_item(conn, page.id, markdown=page.markdown.replace("Use Postgres", "Use SQLite"))

    after = _conversation(conn, summary="Brain returns with news.")

    assert "Use SQLite" in after.markdown and "Use Postgres" not in after.markdown
    assert "Brain returns with news." in after.markdown.split("## Brain's updates")[1]
    # And it stays the owner's from then on.
    again = _conversation(conn, summary="Even more news.")
    assert "Use SQLite" in again.markdown and "Even more news." in again.markdown


def test_what_the_owner_deleted_does_not_come_back(conn):
    page = _conversation(conn)
    ldb.trash_item(conn, page.id)
    nb.user_deleted(conn, page)

    assert _conversation(conn, summary="Again.") is None
    ldb.trash_item(conn, page.id, restore=True)
    nb.user_restored(conn, page)
    assert _conversation(conn, summary="Back.") is not None


def test_the_fixed_pages_follow_the_language_unless_renamed(conn):
    ids = nb.ensure_skeleton(conn)
    assert ldb.get_item(conn, ids["about"]).title == "About you"

    nb.set_language(conn, "ro")
    nb.ensure_skeleton(conn)
    assert ldb.get_item(conn, ids["about"]).title == "Despre tine"
    assert ldb.get_item(conn, ids["projects"]).title == "Proiecte"

    ldb.update_item(conn, ids["topics"], title="My ideas")
    nb.set_language(conn, "de")
    nb.ensure_skeleton(conn)
    assert ldb.get_item(conn, ids["topics"]).title == "My ideas"


def test_about_you_is_the_real_memory_both_ways(conn, monkeypatch):
    from tools.memory_tool import load_on_disk_store

    store = load_on_disk_store()
    assert store.add("user", "Prefers short answers")["success"]
    assert store.add("memory", "Works on a trading app")["success"]

    page = about.refresh(conn)
    assert "Prefers short answers" in page.markdown and "Works on a trading app" in page.markdown

    # The owner corrects one line, deletes one and adds one.
    edited = page.markdown.replace("Prefers short answers", "Prefers short, plain answers")
    edited = edited.replace("- Works on a trading app\n", "") + "\n"
    ldb.update_item(conn, page.id, markdown=edited.replace("## Brain's own notes", "## Brain's own notes\n\n- Lives in Cluj"))
    nb.user_edited(conn, ldb.get_item(conn, page.id))

    fresh = load_on_disk_store()
    assert fresh.user_entries == ["Prefers short, plain answers"]
    assert fresh.memory_entries == ["Lives in Cluj"]
    # The page is drawn again from the memory it now matches.
    assert "Lives in Cluj" in about.refresh(conn).markdown


def test_the_models_answer_is_cut_down_to_what_the_pages_expect():
    raw = "```json\n" + json.dumps({
        "language": "RO", "conversation": {"title": "T" * 200, "summary": "Ok.", "next": ["a", "", "b"],
                                           "decisions": ["plain", {"text": "x", "why": "y"}], "unknown": 1},
        "project": {"status": "weird", "summary": "S", "log": "did it"},
        "topics": [{"name": "Crypto", "points": ["p"]}, "junk", {"name": ""}]}) + "\n```"

    answer = scribe.parse_answer(raw)

    assert answer["language"] == "ro" and len(answer["conversation"]["title"]) == 90
    assert answer["conversation"]["next"] == ["a", "b"]
    assert answer["conversation"]["decisions"][0] == {"text": "plain", "why": ""}
    assert answer["project"]["status"] == "active"
    assert [t["name"] for t in answer["topics"]] == ["Crypto"]
    assert scribe.parse_answer("not json") is None
    assert scribe.parse_answer(json.dumps({"conversation": {"summary": ""}})) is None


def test_a_conversation_lands_in_its_conversation_project_and_topic_pages(conn, monkeypatch):
    monkeypatch.setattr(scribe, "_project_of", lambda row: {"name": "Trading app", "slug": "trading-app"})
    answer = scribe.parse_answer(json.dumps({
        "language": "ro", "conversation": {"title": "Alegem baza de date", "summary": "Am ales Postgres.",
                                           "next": ["Scrie schema"]},
        "project": {"status": "active", "summary": "Aplicația avansează.", "next": ["Scrie schema"], "log": "Am ales baza"},
        "topics": [{"name": "Baze de date", "summary": "Despre Postgres.", "points": ["Postgres scalează"]}]}))

    scribe.write_answer(conn, {"id": "s9", "last_active": time.time(), "title": "x"}, answer)
    scribe.refresh_overview(conn)

    titles = {i.title for i in ldb.list_items(conn, space="agent", kind="page")}
    assert {"Alegem baza de date", "Trading app", "Baze de date", "Ce urmează", "Începe aici"} <= titles
    project = next(i for i in ldb.list_items(conn, space="agent", kind="page") if i.title == "Trading app")
    assert "În lucru" in project.markdown and "Scrie schema" in project.markdown
    todo = next(i for i in ldb.list_items(conn, space="agent", kind="page") if i.title == "Ce urmează")
    assert "Trading app" in todo.markdown and "- [ ] Scrie schema" in todo.markdown


def test_only_quiet_conversations_with_something_new_are_picked(conn):
    now = time.time()

    db = _store_listing({"id": "quiet", "last_active": now - 4000, "message_count": 8},
                        {"id": "busy", "last_active": now - 60, "message_count": 8},
                        {"id": "done", "last_active": now - 4000, "message_count": 8},
                        {"id": "grown", "last_active": now - 4000, "message_count": 12})

    for sid, count in (("done", 8), ("grown", 8)):
        conn.execute("INSERT INTO notebook_sessions VALUES (?, ?, ?)", (sid, count, 1))
    conn.execute("INSERT INTO notebook_ignored VALUES ('session:quiet')")
    conn.commit()

    assert [r["id"] for r in scribe.pending_sessions(conn, db, idle_seconds=1800, min_messages=4)] == ["grown"]


def test_a_page_brain_changed_can_be_put_back_and_a_new_page_can_be_withdrawn(conn):
    made = _conversation(conn, summary="First version.")
    _conversation(conn, summary="Second version.")
    changes = nb.recent_changes(conn)
    assert [c["action"] for c in changes] == ["updated", "created"] and all(c["can_undo"] for c in changes)

    assert nb.undo_change(conn, changes[0]["id"])
    assert "First version." in ldb.get_item(conn, made.id).markdown
    assert not nb.undo_change(conn, changes[0]["id"])  # once is enough

    assert nb.undo_change(conn, changes[1]["id"])
    assert ldb.get_item(conn, made.id).trashed_at is not None
    assert _conversation(conn, summary="Again.") is None  # withdrawn for good, as if the owner had deleted it


def test_a_rewrite_that_says_nothing_new_is_not_a_change(conn):
    _conversation(conn, summary="Same words.")
    _conversation(conn, summary="Same words.")

    assert len(nb.recent_changes(conn)) == 1


def test_how_brain_works_is_drawn_from_memory_skills_and_the_curators_runs(conn, monkeypatch):
    from hermes_cli import library_notebook_work as work
    from tools.memory_tool import load_on_disk_store

    load_on_disk_store().add("user", "Prefers short answers")
    run = {"started_at": "2026-11-01T10:00:00+00:00", "auto_transitions": {"archived": 2, "marked_stale": 1},
           "consolidated": [{"name": "old-skill", "into": "umbrella", "reason": "same job"}],
           "pruned": [{"name": "unused", "reason": "stale"}], "added": ["umbrella"], "state_transitions": []}
    monkeypatch.setattr(work, "curator_actions", lambda: work._actions_of(run))
    nb.ensure_skeleton(conn)

    page = work.refresh(conn)

    assert "1 notes about you" in page.markdown
    assert "**old-skill** merged into **umbrella** — _same job_" in page.markdown
    assert "archived **unused** — _stale_" in page.markdown
    assert "2 archived, 1 not used lately" in page.markdown


def test_conversations_of_another_profile_are_kept_under_that_profile(conn):
    answer = scribe.parse_answer(json.dumps({
        "language": "en", "conversation": {"title": "Pricing call", "summary": "We agreed a price.",
                                           "decisions": [{"text": "Charge 20 EUR", "why": "market rate"}],
                                           "next": ["Send the offer"]},
        "project": {"summary": "ignored for another profile"}, "topics": [{"name": "Pricing"}]}))

    scribe.write_answer(conn, {"id": "x1", "last_active": time.time()}, answer, profile="ds-ceo")

    pages = {i.title: i for i in ldb.list_items(conn, space="agent", kind="page")}
    assert "**Profile:** ds-ceo" in pages["Pricing call"].markdown
    overview = pages["Overview"]
    assert "Charge 20 EUR" in overview.markdown and "- [ ] Send the offer" in overview.markdown
    folders = {i.title: i for i in ldb.list_items(conn, space="agent", kind="folder")}
    assert pages["Pricing call"].parent_id == folders["ds-ceo"].id and folders["ds-ceo"].parent_id == folders["Profiles"].id
    assert "Pricing" not in pages  # a profile's chat does not add topic or project pages to this notebook


def test_the_same_session_id_in_two_profiles_is_two_conversations(conn):
    db = _store_listing({"id": "same", "last_active": time.time() - 4000, "message_count": 8})

    conn.execute("INSERT INTO notebook_sessions VALUES ('same', 8, 1)")
    conn.commit()

    assert scribe.pending_sessions(conn, db, idle_seconds=1800, min_messages=4) == []
    assert [r["id"] for r in scribe.pending_sessions(conn, db, idle_seconds=1800, min_messages=4, scope="ds-ceo:")] == ["same"]


def test_a_run_reads_whole_conversations_from_every_profiles_store(conn, monkeypatch, tmp_path):
    from hermes_constants import get_hermes_home
    from persistence.conversation.messages import NewMessage
    from persistence.conversation.sessions import NewSession
    from persistence_assembly import open_persistence, profile_scope

    def seed(home, prefix):
        with open_persistence(profile_scope(home=home), eager=True) as store:
            def talk(sid, source="cli", parent=None):
                store.sessions.create(NewSession(session_id=sid, source=source, parent_session_id=parent))
                for n in range(6):
                    store.messages.append(sid, NewMessage(role="assistant" if n % 2 else "user",
                                                          content=f"{sid} says line number {n}"))

            talk(f"{prefix}-start")
            store.sessions.end(f"{prefix}-start", "compression")
            talk(f"{prefix}-rest", parent=f"{prefix}-start")
            talk(f"{prefix}-cron", source="cron")

    other = tmp_path / "other-profile"
    other.mkdir()
    seed(get_hermes_home(), "own")
    seed(other, "other")
    asked = []
    monkeypatch.setattr(scribe, "_other_profiles", lambda: [("ds-ceo", other / "state.db")])
    monkeypatch.setattr(scribe, "ask_model", lambda **kw: asked.append(kw["transcript"]))

    result = scribe.run_once(days=1, idle_minutes=0)

    assert result == {"ran": True, "documented": 0}
    assert len(asked) == 2  # one per profile: the compressed chain is one conversation, cron runs are left out
    for transcript, prefix in zip(asked, ("own", "other")):
        assert f"Owner: {prefix}-start says line number 0" in transcript
        assert f"Brain: {prefix}-rest says line number 5" in transcript
