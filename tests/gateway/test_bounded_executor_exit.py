"""A blocked worker thread must not hold the old gateway process open after teardown."""

import asyncio
import threading
import time

import pytest

from gateway.shutdown_watchdog import run_with_bounded_executor


@pytest.mark.parametrize("exit_code", [None, 75])
def test_blocked_worker_does_not_delay_exit(exit_code):
    release = threading.Event()

    async def main():
        asyncio.get_running_loop().run_in_executor(None, release.wait, 30)
        if exit_code is not None:
            raise SystemExit(exit_code)
        return True

    started = time.monotonic()
    try:
        if exit_code is None:
            assert asyncio.run(run_with_bounded_executor(main(), grace_s=0.2)) is True
        else:
            with pytest.raises(SystemExit) as raised:
                asyncio.run(run_with_bounded_executor(main(), grace_s=0.2))
            assert raised.value.code == exit_code
        assert time.monotonic() - started < 5
    finally:
        release.set()


def test_working_threads_finish_within_the_grace():
    done = threading.Event()

    def write():
        threading.Event().wait(0.2)  # health: allow HX013 -- work that outlasts the coroutine is the behaviour
        done.set()

    async def main():
        asyncio.get_running_loop().run_in_executor(None, write)

    asyncio.run(run_with_bounded_executor(main(), grace_s=5))
    assert done.is_set()
