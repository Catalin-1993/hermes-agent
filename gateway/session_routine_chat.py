"""Writes a scheduled job's reports into its one lasting chat (``deliver: conversation``, ``cron/routine_chat.py``).

The report is admitted into that chat's FIFO like any producer input, so it never lands in the middle of a
turn the user is having there. At the head of the queue it is written, without a model call, as a line naming
the run followed by the report as the agent's own reply; viewers attached now see it arrive as one.
"""
import asyncio
from functools import partial
import logging
from pathlib import Path
import uuid

from gateway.session_contract import SessionActor
from gateway.session_persistence import authority_persistence
from cron.routine_chat import ROUTINE_CHAT_MARKER, ROUTINE_RUN_KIND, find_chat
from persistence.core.errors import AuthorityRefusal

logger = logging.getLogger(__name__)

ROUTINE_PRODUCER = 'routine'
_NAME_CHARS = 80


def deliver_to_routine_chat(home, job, content, *, for_failure=False):
    """Admit one run's result into the job's chat, making the chat on the first. Called off the owner
    loop, as ``session_cron.deliver_to_local_chat``; None once admitted, else the error."""
    from cron.scheduler_delivery import _redact_cron_payload
    from gateway.session_cron import owner_for_home
    owner = owner_for_home(home)
    if owner is None:
        return "conversation: no gateway in this process owns the profile's chats"
    authority, loop = owner
    text = _redact_cron_payload((content or '').strip(), 'routine chat')
    if not text:
        return None
    try:
        admitted = asyncio.run_coroutine_threadsafe(_admit(authority, job, text, for_failure), loop).result(timeout=60)
    except (AuthorityRefusal, KeyError, TimeoutError) as exc:
        return f"conversation: delivery not confirmed: {exc!r}"
    return None if admitted else "conversation: delivery refused: the chat has no committed route"


def _name(job):
    name = ' '.join(str(job.get('name') or job.get('id') or '').split())
    return name if len(name) <= _NAME_CHARS else name[:_NAME_CHARS - 1] + '…'


async def _admit(authority, job, text, for_failure):
    from gateway.config import Platform
    from gateway.session_authorities import owner_scope
    from gateway.session_automation import admit_route_wake
    from gateway.session_local_recovery import local_adapter_map, restore_local_session
    from hermes_time import now
    with owner_scope(authority):
        session_id = await _chat(authority, job)
        restore_local_session(authority, session_id)  # no viewer since the last boot: not mounted yet
        metadata = {'display_kind': 'internal_notification',
                    'display_text': f"{_name(job)} · {now():%Y-%m-%d %H:%M}"}
        if for_failure:
            metadata['notification_category'] = 'diagnostic'
        execution_id = str(job.get('execution_id') or uuid.uuid4().hex)
        return await admit_route_wake(
            authority.runner, local_adapter_map(authority)[Platform.LOCAL], authority.sessions[session_id].source,
            text, ROUTINE_PRODUCER, metadata,
            request_id=f"{job.get('id')}:{execution_id}:{'failure' if for_failure else 'result'}")


async def _chat(authority, job):
    """The job's chat, made on the first delivery; an archived one comes back, since it is in use again."""
    from gateway.session_runtime_workers import tracked_write
    store = authority_persistence(authority)
    lock = getattr(authority, '_titled_create_lock', None)
    if lock is None:
        lock = authority._titled_create_lock = asyncio.Lock()
    async with lock:
        found = await asyncio.to_thread(find_chat, store, str(job['id']))
        if found is None:
            return await _create(authority, store, job)
        record = store.sessions.get(found)
        if record is not None and record.archived:
            await tracked_write(authority, partial(store.sessions.set_archived, found, False))
        return found


async def _create(authority, store, job):
    """An ordinary app chat of the profile's owner, following the profile's model like any new chat."""
    from cron.jobs import get_job
    from gateway.owner_identity import host_owner_subject
    from gateway.session_local import commit_local_session, stage_local_session
    from gateway.session_local_recovery import restore_local_session
    from gateway.session_local_title import title_new_session
    from gateway.session_runtime_workers import tracked_write
    actor = SessionActor(host_owner_subject(), authority.profile_id,
                         frozenset({'session:create', 'session:submit', 'session:read', 'session:control'}),
                         'cron-routine-chat')
    stored = get_job(job['id']) or job  # a queued delivery carries only the job's id, name and target
    ref = stage_local_session(authority, actor, {
        'request_id': f"routine-chat:{job['id']}:{uuid.uuid4().hex}", 'source': 'gui',
        'cwd': str(stored.get('workdir') or Path.home()), 'follow_profile_config': True})
    await tracked_write(authority, partial(commit_local_session, store, epoch=authority.epoch, receipt=ref))
    ref = restore_local_session(authority, ref['session_id'])
    await tracked_write(authority, partial(
        store.sessions.patch_model_config_at_tip, ref.session_id, {ROUTINE_CHAT_MARKER: {'job_id': str(job['id'])}}))
    title = store.sessions.next_title_in_lineage(_name(job))
    await tracked_write(authority, partial(title_new_session, authority, ref, title))
    return ref.session_id


async def write_report(authority, ref, row, descriptor, target):
    """The claimed report as two rows, in one transaction: the run's line, then the report as the reply."""
    from gateway.session_runtime_workers import tracked_write
    from persistence.conversation.messages import NewMessage
    store, text = authority_persistence(authority), row['payload']['text']
    live = authority.sessions[ref.session_id]
    run = descriptor['display_text']
    failed = descriptor.get('notification_category') == 'diagnostic'
    written = await tracked_write(authority, partial(store.messages.append_batch, target, [
        NewMessage(role='user', display_kind=ROUTINE_RUN_KIND,
                   content=f"[Scheduled run of this conversation's routine: {run}. "
                           f"{'It failed; the notice' if failed else 'Its report'} follows.]",
                   display_metadata={'display_text': run, 'completion_admission': row['admission_id']}),
        NewMessage(role='assistant', content=text, finish_reason='stop')]))
    if not live.subscribers:
        await tracked_write(authority, partial(store.sessions.set_read, target, False))
    line, reply = (outcome.id for outcome in written.outcomes)
    # The committed rows: an open chat binds the arriving reply to its row instead of painting it twice.
    receipt = {'row_ids': [line, reply], 'complete': False, 'user_row_id': line, 'final_assistant_row_id': reply}
    authority.pending_results[row['admission_id']] = {
        'result': {'final_response': text, 'messages': [], 'persisted_turn': receipt}, 'usage': {}}
    return text
