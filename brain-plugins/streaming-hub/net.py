"""Streaming Hub — one HTTP door for every source.

Every outbound request goes through ``get_json`` so timeouts, the User-Agent and the
on-disk response cache are decided once. The cache key never contains a secret: callers
pass credentials through ``secret_params`` / ``headers``, which are sent but not hashed
into the filename or written to disk.
"""

from __future__ import annotations

import hashlib
import json
import time
from typing import Any, Callable, Optional

import httpx

from . import state

USER_AGENT = "BrainStreaming/2.0 (local Hermes plugin)"
TIMEOUT = httpx.Timeout(15.0, connect=8.0)


class SourceError(Exception):
    """A source could not answer. ``status`` is the HTTP code when there was one."""

    def __init__(self, message: str, status: Optional[int] = None) -> None:
        super().__init__(message)
        self.status = status


# Tests swap this for an ``httpx.MockTransport``; production leaves it None.
_transport: Optional[httpx.BaseTransport] = None


def set_transport(transport: Optional[httpx.BaseTransport]) -> None:
    global _transport
    _transport = transport


def client() -> httpx.Client:
    return httpx.Client(
        timeout=TIMEOUT,
        headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
        follow_redirects=True,
        transport=_transport,
    )


def _cache_file(url: str, params: dict[str, Any]):
    digest = hashlib.sha256(json.dumps([url, sorted(params.items())], default=str).encode()).hexdigest()[:32]
    folder = state.data_dir() / "cache"
    folder.mkdir(parents=True, exist_ok=True)
    return folder / f"{digest}.json"


def get_json(
    url: str,
    params: Optional[dict[str, Any]] = None,
    *,
    ttl: int = 0,
    secret_params: Optional[dict[str, Any]] = None,
    headers: Optional[dict[str, str]] = None,
    http: Optional[httpx.Client] = None,
) -> Any:
    """GET ``url`` and decode JSON, serving a cached copy younger than ``ttl`` seconds."""
    params = {k: v for k, v in (params or {}).items() if v is not None}
    path = _cache_file(url, params) if ttl > 0 else None
    if path is not None and path.exists() and (time.time() - path.stat().st_mtime) < ttl:
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except ValueError:
            pass  # a torn cache file is just a miss

    def fetch(c: httpx.Client) -> Any:
        try:
            r = c.get(url, params={**params, **(secret_params or {})}, headers=headers)
        except httpx.HTTPError as exc:
            raise SourceError(f"{type(exc).__name__}: could not reach {httpx.URL(url).host}") from exc
        if r.status_code >= 400:
            raise SourceError(f"HTTP {r.status_code} from {httpx.URL(url).host}", status=r.status_code)
        try:
            return r.json()
        except ValueError as exc:
            raise SourceError(f"{httpx.URL(url).host} did not answer with JSON") from exc

    if http is not None:
        data = fetch(http)
    else:
        with client() as c:
            data = fetch(c)

    if path is not None:
        tmp = path.with_suffix(".tmp")
        tmp.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
        tmp.replace(path)
    return data


def parallel(jobs: list[Callable[[], Any]], workers: int = 8) -> list[Any]:
    """Run ``jobs`` concurrently; each slot holds the result or the exception it raised."""
    from concurrent.futures import ThreadPoolExecutor

    def run(job: Callable[[], Any]) -> Any:
        try:
            return job()
        except Exception as exc:  # one failed item must not sink the batch
            return exc

    if not jobs:
        return []
    with ThreadPoolExecutor(max_workers=max(1, min(workers, len(jobs)))) as pool:
        return list(pool.map(run, jobs))
