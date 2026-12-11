"""The Automations chat bar: what the owner asks for in words, made into an automation by the active model.

One request is one completion. The model gets the two shapes (a routine, a workflow), the owner's agents, what
is open on the page (if anything) and the last few exchanges, and answers with JSON: ``create`` a new one,
``update`` the open one, or ``answer`` only (a question, or a request too vague to build). What it sends is
checked here (``model.normalize``, ``routine.normalize``) like anything else that enters, so a careless answer
can never store a broken automation.

One task on a schedule is a routine, cron's own job; anything with more steps is a workflow. The bar asks for
one of them, or leaves the choice to the model (``mode``).
"""

from __future__ import annotations

import base64
import binascii
import json
import mimetypes
import re
from pathlib import Path
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any, Literal, Optional

from plugins.workflows.core import model, routine

Mode = Literal["auto", "job", "workflow"]
Action = Literal["answer", "create", "update"]

ACTIONS: tuple[str, ...] = ("answer", "create", "update")
HISTORY_TURNS = 8
MAX_FILE_CHARS = 20_000
MAX_IMAGES = 4
MAX_FILE_BYTES = 8 * 1024 * 1024
COLUMN_GAP = 340
ROW_GAP = 160

_FENCE = re.compile(r"^```(?:json)?\s*(.*?)\s*```$", re.DOTALL)

_SHAPE = """\
A workflow is JSON: {"name": str, "description": str, "nodes": [...], "edges": [...]}.
Every node: {"id": short id like "n1", "kind": str, "title": str (may be ""), "config": {...}}.
Exactly ONE node has kind "trigger"; its config:
  {"type": "manual"|"schedule"|"webhook"|"github"|"telegram"|"discord"|"slack"|"workflow",
   "schedule": {"mode": "daily"|"weekdays"|"weekly"|"hourly"|"cron", "time": "HH:MM",
                "weekday": 0-6 (0 = Monday), "minute": 0-59, "cron": "m h dom mon dow"},
   "channel": str (chat triggers: the chat id or channel name), "filter": str (chat triggers: words to match),
   "events": [str] (github: e.g. "push", "pull_request.opened"), "repository": "owner/name" (github),
   "source": str (workflow trigger: the other workflow's id), "when": "succeeded"|"failed"|"finished"}
Step kinds and their config:
  agent:     {"agent": "" (the default agent) or an agent name from the list, "task": what to do, in full sentences,
              "timeout_min": 1-240}
  llm:       {"prompt": str, "system": str, "json": bool}            one model call, no tools
  condition: {"rule": str}  edges out of it carry "branch": "yes"|"no". The rule names values by path, WITHOUT
             braces: "output > 1000", "steps.n2.output contains \"urgent\"", "trigger.type = telegram and count > 2";
             a step that feeds a condition should end its output with just the value the rule compares
  approval:  {"message": what the owner approves}                      the run waits for the owner
  answer:    {"message": str, "fields": [{"key": str, "label": str, "type": "text"|"number"|"boolean"|"list",
              "options": [str], "required": bool}]}                    the run waits for the owner's answer
  output:    {"channel": "notification"|"chat"|"telegram"|"discord"|"slack"|"github", "message": str,
              "target": str (chat id / channel / owner/repo#issue; "" for notification)}
Edges: {"source": node id, "target": node id, "branch": "yes"|"no" only out of a condition, else null}.
Text fields may use {{input}} (the previous step's output), {{steps.<id>.output}}, {{trigger.body}}, {{date}}."""

_RULES = {
    "auto": "Choose the smallest thing that does the job: a routine when the owner asks for a routine, or wants one "
            "task done on a schedule (again and again, or once at a set time); a workflow when they ask for one, or "
            "when it needs several steps, a check, an approval, or a trigger other than a schedule.",
    "job": "The owner chose a ROUTINE: make exactly that, with everything it must do in its task.",
    "workflow": "The owner chose a WORKFLOW: build the steps the request needs, linked in order.",
}


@dataclass(frozen=True)
class Attachment:
    name: str
    text: str = ""
    image: Optional[bytes] = None
    mime_type: str = ""


@dataclass(frozen=True)
class Turn:
    role: Literal["owner", "assistant"]
    text: str


@dataclass(frozen=True)
class Request:
    message: str
    mode: Mode = "auto"
    current: Optional[dict] = None
    #: The routine open on the page instead of a workflow, as ``routine.SHAPE``; ``making`` when it does not exist yet.
    routine: Optional[dict] = None
    making: bool = False
    #: Where a routine's results can be sent: (id, name).
    places: tuple[tuple[str, str], ...] = ()
    history: tuple[Turn, ...] = ()
    attachments: tuple[Attachment, ...] = ()
    agents: tuple[str, ...] = ()
    language: str = "en"
    #: The (provider, model) picked in the bar; None = the profile's own model.
    pick: Optional[tuple[str, str]] = None


@dataclass
class Outcome:
    action: Action
    reply: str
    workflow: Optional[dict] = None
    routine: Optional[dict] = None
    model: str = ""
    notes: list[str] = field(default_factory=list)
    #: The picked model is not allowed for the plugin yet (``llm.model_override``), so the profile's model answered.
    model_denied: bool = False


def attachment(name: str, data_url: str) -> Attachment:
    """A file the owner attached, from the data URL the page read it as: text inline, an image as bytes."""
    header, _, payload = data_url.partition(",")
    mime = header.removeprefix("data:").split(";")[0] or "application/octet-stream"
    try:
        raw = base64.b64decode(payload, validate=False) if ";base64" in header else payload.encode()
    except (binascii.Error, ValueError):
        raw = b""
    if mime.startswith("image/"):
        return Attachment(name=name, image=raw, mime_type=mime)
    return Attachment(name=name, text=raw.decode("utf-8", errors="replace")[:MAX_FILE_CHARS])


def attachment_at(name: str, path: str) -> Optional[Attachment]:
    """A file the bar picked, by its local path (the chat bar's chips carry paths): None when it is gone or too
    big. Images go to the model as images, anything else as text."""
    file = Path(path).expanduser()
    if not file.is_file() or file.stat().st_size > MAX_FILE_BYTES:
        return None
    mime = mimetypes.guess_type(file.name)[0] or ""
    raw = file.read_bytes()
    if mime.startswith("image/"):
        return Attachment(name=name or file.name, image=raw, mime_type=mime)
    return Attachment(name=name or file.name, text=raw.decode("utf-8", errors="replace")[:MAX_FILE_CHARS])


def _brief(doc: dict) -> dict:
    """The open workflow as the model needs it: no positions, sizes, viewport or visual notes."""
    return {
        "name": doc.get("name", ""),
        "description": doc.get("description", ""),
        "nodes": [{k: v for k, v in node.items() if k not in ("x", "y", "w", "h")}
                  for node in doc.get("nodes", []) if node.get("kind") not in model.VISUAL_KINDS],
        "edges": [{k: v for k, v in edge.items() if k != "id"} for edge in doc.get("edges", [])],
    }


def _open_on_page(request: Request) -> str:
    if request.current:
        return f"The workflow open on the page: {json.dumps(_brief(request.current), ensure_ascii=False)}"
    if request.routine:
        what = "a new routine being set up, not made yet (empty fields are still to be filled)" if request.making else "a routine"
        return f"Open on the page is {what}: {json.dumps(request.routine, ensure_ascii=False)}"
    return "Nothing is open on the page."


def instructions(request: Request) -> str:
    agents = ", ".join(request.agents) if request.agents else "(only the default agent)"
    places = ", ".join(f'"{id_}" ({name})' for id_, name in request.places) or "(none connected)"
    return f"""You build automations in Hermes, the owner's AI agent app. Turn what the owner asks for into a routine or a workflow.

{routine.SHAPE}

{_SHAPE}

{_RULES[request.mode]}

Now it is {datetime.now().strftime("%A %Y-%m-%d %H:%M")}, the owner's local time.
The owner's agents: {agents}.
Places a routine can send its results to: {places}.
{_open_on_page(request)}

Answer with ONE JSON object and nothing else:
{{"action": "create"|"update"|"answer", "reply": str, "routine": {{...}} or null, "workflow": {{...}} or null}}
- "create": a new automation, as "routine" OR "workflow", never both. "update": the open one changed as asked; send
  the WHOLE of it, and keep the ids of the workflow nodes you keep. "answer": neither (a question, or a request too
  unclear to build: ask what is missing).
- Prefer "update" when the owner asks to change, extend, finish or fix what is open; "create" when they describe
  something new.
- "reply": one or two short sentences in the owner's language ({request.language}) saying what you made and when
  it runs, or your question. Plain text, no markdown, and never the names of JSON fields: speak as to a person.
- Write names, titles, tasks and messages in the owner's language. Give it a short, specific name.
- An agent's task is a complete instruction an agent can follow alone: what to look at, what to produce, where
  the result goes. A routine's schedule and places are its own fields, so its task does not repeat them.
- A routine needs a time: when the owner gave none and none follows from their words, ask for it.
- Never invent chat ids, channels or repositories the owner did not give: leave them "" and say in the reply what
  is still needed."""


def _inputs(request: Request) -> list[dict[str, Any]]:
    lines = [f"{'Owner' if turn.role == 'owner' else 'You'}: {turn.text}" for turn in request.history[-HISTORY_TURNS:]]
    for item in request.attachments:
        if item.text:
            lines.append(f"Attached file “{item.name}”:\n{item.text}")
    lines.append(f"Owner: {request.message}")
    blocks: list[dict[str, Any]] = [{"type": "text", "text": "\n\n".join(lines)}]
    images = [item for item in request.attachments if item.image][:MAX_IMAGES]
    blocks += [{"type": "image", "data": item.image, "mime_type": item.mime_type, "file_name": item.name}
               for item in images]
    return blocks


def _json(text: str) -> Any:
    stripped = (text or "").strip()
    fenced = _FENCE.match(stripped)
    if fenced:
        stripped = fenced.group(1)
    start, end = stripped.find("{"), stripped.rfind("}")
    if start < 0 or end <= start:
        return None
    try:
        return json.loads(stripped[start:end + 1])
    except ValueError:
        return None


def _depths(nodes: list[dict], edges: list[dict]) -> dict[str, int]:
    """How many steps each node is after the trigger, the longest way round (edges never loop)."""
    depth = {node["id"]: 0 for node in nodes}
    for _ in range(len(nodes)):
        changed = False
        for edge in edges:
            source, target = edge.get("source"), edge.get("target")
            if source in depth and target in depth and depth[target] < depth[source] + 1:
                depth[target] = depth[source] + 1
                changed = True
        if not changed:
            break
    return depth


def lay_out(doc: dict, keep: Optional[dict] = None) -> dict:
    """Columns by step order, a row per branch. A node the open workflow already had keeps its place."""
    placed = {node["id"]: node for node in (keep or {}).get("nodes", [])}
    nodes = [n for n in doc.get("nodes", []) if isinstance(n, dict) and isinstance(n.get("id"), str)]
    depth = _depths(nodes, [e for e in doc.get("edges", []) if isinstance(e, dict)])
    rows: dict[int, int] = {}
    for node in sorted(nodes, key=lambda n: depth.get(n["id"], 0)):
        old = placed.get(node["id"])
        if old is not None:
            node["x"], node["y"] = old.get("x", 0), old.get("y", 0)
            continue
        column = depth.get(node["id"], 0)
        row = rows.get(column, 0)
        rows[column] = row + 1
        node["x"], node["y"] = column * COLUMN_GAP, row * ROW_GAP
    return {**doc, "nodes": nodes}


def _made(action: Action, raw: dict, request: Request) -> tuple[Optional[dict], Optional[dict]]:
    """The answer's (routine, workflow), checked: at most one of them, neither when it cannot be stored."""
    if isinstance(raw.get("routine"), dict):
        keep = request.routine if action == "update" or request.making else None
        return routine.normalize(raw["routine"], request.agents, tuple(id_ for id_, _ in request.places), keep), None
    doc = raw.get("workflow")
    if not isinstance(doc, dict):
        return None, None
    keep = request.current if action == "update" else None
    built = model.normalize(lay_out(doc, keep))
    if keep is not None:
        built["viewport"] = keep.get("viewport", built["viewport"])
        built["nodes"] += [n for n in keep.get("nodes", []) if n.get("kind") in model.VISUAL_KINDS]
    return None, built


def outcome(raw: Any, request: Request, used_model: str = "") -> Outcome:
    """The model's answer as something the page can act on; anything unusable becomes a plain reply."""
    if not isinstance(raw, dict):
        return Outcome("answer", "", model=used_model, notes=["unreadable"])
    action = raw.get("action") if raw.get("action") in ACTIONS else "answer"
    reply = str(raw.get("reply") or "").strip()[:1_000]
    if action == "answer":
        return Outcome("answer", reply, model=used_model)
    if action == "update" and not (request.routine if isinstance(raw.get("routine"), dict) else request.current):
        action = "create"
    made, workflow = _made(action, raw, request)
    if made is None and workflow is None:
        # A routine that could not be read was not made, whatever the reply says.
        unreadable = isinstance(raw.get("routine"), dict)
        return Outcome("answer", "" if unreadable else reply, model=used_model, notes=["unreadable"] if unreadable else [])
    return Outcome(action, reply, workflow=workflow, routine=made, model=used_model)


def run(request: Request) -> Outcome:
    from agent.plugin_llm import PluginLlm, PluginLlmTrustError  # resolved per call: the host's model

    llm = PluginLlm(plugin_id="workflows")
    ask = {"instructions": instructions(request), "input": _inputs(request), "json_mode": True, "timeout": 180,
           "purpose": "automation from chat"}
    denied = False
    if request.pick:
        provider, picked = request.pick
        try:
            result = llm.complete_structured(**ask, provider=provider or None, model=picked)
        except PluginLlmTrustError:
            # The owner has not let the plugin choose its model yet: the profile's model answers, and the page says so.
            denied = True
            result = llm.complete_structured(**ask)
    else:
        result = llm.complete_structured(**ask)
    raw = result.parsed if result.parsed is not None else _json(result.text)
    found = outcome(raw, request, result.model)
    found.model_denied = denied
    return found
