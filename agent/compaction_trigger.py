"""Where the next compaction fires: the trigger a window gives, from the configured ratio or from the context size
the user chose (``compression.trigger_tokens``), and how a live session adopts a new choice. The caps on top
(``threshold_tokens``, the summariser's window) stay with ``ContextCompressor``."""

from __future__ import annotations

from typing import Any, Optional

from agent.model_metadata import MINIMUM_CONTEXT_LENGTH
from utils import is_truthy_value


def compression_trigger_tokens(config: Any) -> Optional[int]:
    """``compression.trigger_tokens`` of a loaded config: the context size to compact at, None = automatic."""
    section = config.get("compression") if isinstance(config, dict) else None
    raw = section.get("trigger_tokens") if isinstance(section, dict) else None
    if raw is None or isinstance(raw, (bool, float)):
        return None
    try:
        tokens = int(raw)
    except (TypeError, ValueError):
        return None
    return tokens if tokens > 0 else None


def follow_trigger_tokens(agent: Any) -> None:
    """Bring a cached agent to the profile's current ``compression.trigger_tokens`` (and ``enabled``: picking a size
    turns automatic compaction on) before its turn. A chat keeps its agent, and its cached prompt prefix, across
    turns, so the choice is adopted in place, not by a rebuild."""
    adopt = getattr(getattr(agent, "context_compressor", None), "set_trigger_tokens", None)
    if not callable(adopt):  # an external context engine owns its compaction policy
        return
    from hermes_cli.config import cfg_get, load_config_readonly
    config = load_config_readonly()
    agent.compression_enabled = is_truthy_value(cfg_get(config, "compression", "enabled"), default=True)
    if adopt(compression_trigger_tokens(config)):
        # The summariser was measured against the old trigger: measure it again before the next compaction.
        agent._compression_feasibility_checked = False


class CompactionTriggerMixin:
    """The trigger math of ``ContextCompressor``."""

    # When the MINIMUM_CONTEXT_LENGTH floor binds on a small window, trigger near the top instead.
    _MIN_CTX_TRIGGER_RATIO = 0.85

    @staticmethod
    def _effective_input_window(context_length: int, max_tokens: int | None) -> int:
        """Usable input budget: the window minus the output reservation, or the whole window when the reservation
        is unset or leaves nothing."""
        effective_window = context_length - (max_tokens or 0)
        return effective_window if effective_window > 0 else context_length

    @staticmethod
    def _compute_threshold_tokens(
        context_length: int, threshold_percent: float, max_tokens: int | None = None,
    ) -> int:
        """Compute the compaction trigger in tokens from the effective input budget.
        Base is ``(context_length - max_tokens) * threshold_percent`` floored at MINIMUM_CONTEXT_LENGTH;
        when the floor binds it is capped at 85% of the budget so small windows can still fire.

        The base value is ``effective_input_budget * threshold_percent``, floored at
        ``MINIMUM_CONTEXT_LENGTH`` so large-context models don't compress prematurely at 50%. BUT that floor
        degenerates at small windows: for a model whose ``context_length`` is at/below the minimum (e.g. a
        64K local model), ``max(0.5*64000, 64000) == 64000`` makes the threshold equal the ENTIRE window —
        auto-compression can never fire because the provider rejects the request before usage reaches 100%
        (#14690).
        The provider reserves ``max_tokens`` of output space out of the same window, so the usable INPUT
        budget is ``context_length - max_tokens``. With a large ``max_tokens`` (e.g. 65536 on a custom
        provider) the input budget is materially smaller than the raw window, and a threshold based on the
        full window lets the session hit a provider 400 before compaction fires (#43547). The percentage and
        the degenerate-window check below both operate on the effective input budget. ``max_tokens=None``
        (provider default) conservatively assumes no reservation (full window).
        """
        effective_window = CompactionTriggerMixin._effective_input_window(context_length, max_tokens)
        pct_value = int(effective_window * threshold_percent)
        floored = max(pct_value, MINIMUM_CONTEXT_LENGTH)
        # The floor must not consume output headroom: cap at 85% when it is the binding term. Near-minimum windows
        # otherwise trigger at ~98%, and providers that silently clip over-window prompts (ollama) never raise the
        # overflow backstop, so the session wedges. An explicit threshold_percent above 85% is user intent; not capped.
        trigger_cap = int(effective_window * CompactionTriggerMixin._MIN_CTX_TRIGGER_RATIO)
        if effective_window > 0 and floored > pct_value and floored > trigger_cap:
            floored = max(pct_value, trigger_cap)
        # A percentage at/above the window is unreachable; trigger at 85% instead.
        if effective_window > 0 and floored >= effective_window:
            return max(1, min(trigger_cap, effective_window - 1))
        return floored

    def _base_trigger(self, context_length: int, percent: float) -> int:
        """The trigger before any cap: ``compression.trigger_tokens`` when the user chose one, else the ratio's.
        A chosen size leaves the model room to answer: at most ``_MIN_CTX_TRIGGER_RATIO`` of the input budget."""
        if self.trigger_tokens is None:
            return self._compute_threshold_tokens(context_length, percent, self.max_tokens)
        room = int(self._effective_input_window(context_length, self.max_tokens) * self._MIN_CTX_TRIGGER_RATIO)
        return max(1, min(max(self.trigger_tokens, MINIMUM_CONTEXT_LENGTH), room))

    def set_trigger_tokens(self, value: Any) -> bool:
        """Adopt a new ``compression.trigger_tokens`` on a live session (None = the ratio decides); True when it
        moved. Touches no message and no prompt: only where the next compaction fires."""
        trigger = self._coerce_max_tokens(value)
        if trigger == self.trigger_tokens:
            return False
        self.trigger_tokens = trigger
        if self._threshold_tokens is not None:  # already resolved: re-derive from the raw config values
            self._base_threshold_percent, self.threshold_percent, self.threshold_tokens = self._derive_trigger(
                self.model, self.context_length, self.provider)
            self._apply_threshold_tokens_cap()
            self._tail_token_budget = None
        # Verdicts were judged against the previous trigger.
        self._record_ineffective_compression_verdict(0)
        self._structural_no_op_backoff_until = 0.0
        self._verify_compaction_cleared_threshold = False
        return True
