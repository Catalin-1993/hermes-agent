"""Studio: one place from an idea to a result, over the Whiteboard, Kanban, Workflows and Data.

The page lives in the desktop app (``apps/desktop/src/plugins/studio``). This package is its small backend
(``dashboard/plugin_api.py``, mounted at ``/api/plugins/studio/``): the owner's Studio projects
(``core.projects``), each beside the Kanban board that holds its work (``core.kanban``), and what waits on the
owner across them (``core.waiting``).
"""
