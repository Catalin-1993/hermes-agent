"""Load the plugin the way Brain does (as ``hermes_plugins.streaming_hub``) against a
temporary HERMES_HOME, so no test can read or write the real one."""

from __future__ import annotations

import importlib
import importlib.util
import sys
import types
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
NAME = "hermes_plugins.streaming_hub"


def load_plugin() -> types.ModuleType:
    for cached in [m for m in sys.modules if m == NAME or m.startswith(NAME + ".")]:
        del sys.modules[cached]
    if "hermes_plugins" not in sys.modules:
        namespace = types.ModuleType("hermes_plugins")
        namespace.__path__ = []  # type: ignore[attr-defined]
        sys.modules["hermes_plugins"] = namespace
    spec = importlib.util.spec_from_file_location(NAME, ROOT / "__init__.py", submodule_search_locations=[str(ROOT)])
    module = importlib.util.module_from_spec(spec)
    sys.modules[NAME] = module
    spec.loader.exec_module(module)
    return module


class Hub:
    def __init__(self) -> None:
        load_plugin()
        for name in ("aggregate", "catalog", "engine", "net", "providers", "state", "tools", "tv"):
            setattr(self, name, importlib.import_module(f"{NAME}.{name}"))
        for name in ("archive", "curated", "tmdb", "tvmaze"):
            setattr(self, name, importlib.import_module(f"{NAME}.sources.{name}"))

    def api(self):
        """The dashboard router, imported standalone exactly as the web server imports it."""
        spec = importlib.util.spec_from_file_location("hermes_dashboard_plugin_streaming_hub_test", ROOT / "dashboard" / "plugin_api.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        return module


@pytest.fixture
def hub(tmp_path, monkeypatch):
    monkeypatch.setenv("HERMES_HOME", str(tmp_path))
    instance = Hub()
    assert instance.state.home() == tmp_path, "tests must never run against a real HERMES_HOME"
    yield instance
    instance.net.set_transport(None)
    instance.tv.reset_for_tests()
