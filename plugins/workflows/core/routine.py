"""A routine as the chat bar speaks of it: one agent task on a schedule, with where its results go.

Routines belong to cron, not to this plugin: the page makes and changes them through the app's own routine
editor. What lives here is the shape the model writes, checked so the page only ever gets a routine it can save.
"""

from __future__ import annotations

import re
from datetime import datetime
from typing import Any, Optional

from plugins.workflows.core import schedule

SHAPE = """\
A ROUTINE is one agent task done on a schedule. It is JSON:
  {"name": str, "task": what the agent does, "schedule": str, "agent": str, "deliver": [str], "conversation": str}
  schedule:     one of  "m h dom mon dow"      a five-field cron line (weekdays: 0 = Sunday, "1-5" = Monday to Friday)
                        "every 30m" | "every 2h" | "every 3d"          an interval
                        "YYYY-MM-DDTHH:MM"     once, at that local time
  agent:        "" (the default agent) or an agent name from the list
  deliver:      the ids of the places its results are sent to, from the list; [] keeps them in the app only
  conversation: "new" (each run is a conversation of its own) or "same" (every run continues one conversation)"""

_INTERVAL = re.compile(r"^every\s+([1-9]\d*)\s*([mhd])$")
_CLOCK = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$")


def schedule_text(value: Any) -> str:
    """The schedule as cron reads it, or '' when it is none of the three forms."""
    text = " ".join(str(value or "").split())
    interval = _INTERVAL.match(text.lower())
    if interval:
        return f"every {interval.group(1)}{interval.group(2)}"
    if _CLOCK.match(text[:16]):
        try:
            return datetime.fromisoformat(text).strftime("%Y-%m-%dT%H:%M")
        except ValueError:
            return ""
    return text if len(text.split()) == 5 and schedule.expression_problem(text) is None else ""


def normalize(raw: Any, agents: tuple[str, ...], places: tuple[str, ...], keep: Optional[dict] = None) -> Optional[dict]:
    """The model's routine over the open one (``keep``); None when it has no task or no schedule cron accepts."""
    if not isinstance(raw, dict):
        return None
    found = {**(keep or {}), **{key: value for key, value in raw.items() if value is not None}}
    task, when = str(found.get("task") or "").strip()[:20_000], schedule_text(found.get("schedule"))
    if keep and found.get("schedule") == keep.get("schedule"):
        when = str(keep.get("schedule") or "")  # cron's own words for a schedule set elsewhere stay as they are
    if not task or not when:
        return None
    deliver = found.get("deliver") if isinstance(found.get("deliver"), list) else []
    known = {*places, *((keep or {}).get("deliver") or [])}
    agent = str(found.get("agent") or "")
    return {
        "name": str(found.get("name") or "").strip()[:200],
        "task": task,
        "schedule": when,
        "agent": agent if agent in agents or agent == (keep or {}).get("agent") else "",
        "deliver": [place for place in deliver if place in known],
        "conversation": "same" if found.get("conversation") == "same" else "new",
    }
