"""The owner's automations as Studio's dashboard shows them: each workflow with what starts it and how its last run
went, and how the runs of the past week ended — read from the Workflows plugin's own store."""

from __future__ import annotations

import time
from typing import Optional

from plugins.workflows.core import store as workflows

WEEK = 7 * 24 * 3600
#: How many recent runs of each workflow the week's tally looks at.
RUNS_PER_WORKFLOW = 50


def overview(now: Optional[float] = None) -> dict:
    """``{"workflows": [{"id", "name", "trigger", "last_run"}], "week": {"succeeded", "failed"}}``."""
    since = (now if now is not None else time.time()) - WEEK
    flows = workflows.list_workflows()
    week = {"succeeded": 0, "failed": 0}
    for flow in flows:
        for run in workflows.list_runs(flow["id"], limit=RUNS_PER_WORKFLOW):
            if run["created_at"] >= since and run["status"] in week:
                week[run["status"]] += 1
    return {
        "workflows": [{key: flow[key] for key in ("id", "name", "trigger", "last_run")} for flow in flows],
        "week": week,
    }
