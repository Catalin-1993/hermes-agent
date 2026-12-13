"""``compression.trigger_tokens``: the context size the user chose to compact at (the Desktop model menu's
Auto / 200K … 1M). Compaction fires at that size, above or below the ratio, and an open chat follows a change."""

from types import SimpleNamespace

import pytest

from agent.compaction_trigger import compression_trigger_tokens, follow_trigger_tokens
from agent.context_compressor import ContextCompressor

MILLION = 1_000_000


def _compressor(window=MILLION, ratio=0.50, **kwargs):
    return ContextCompressor(model="m", threshold_percent=ratio, config_context_length=window, quiet_mode=True, **kwargs)


@pytest.mark.parametrize("chosen", [200_000, 400_000, 600_000, 800_000])
@pytest.mark.parametrize("ratio", [0.25, 0.50, 0.85])
def test_compaction_fires_at_the_chosen_size_whatever_the_ratio(chosen, ratio):
    cc = _compressor(ratio=ratio, trigger_tokens=chosen)
    assert not cc.should_compress(chosen - 1)
    assert cc.should_compress(chosen)


@pytest.mark.parametrize("window,max_tokens", [(MILLION, None), (MILLION, 128_000), (200_000, None), (262_144, 64_000)])
def test_a_choice_the_model_cannot_hold_still_fires_before_its_input_is_full(window, max_tokens):
    cc = _compressor(window, trigger_tokens=MILLION, max_tokens=max_tokens)
    assert cc.threshold_tokens == int((window - (max_tokens or 0)) * 0.85)


def test_auto_is_the_ratio_trigger():
    assert _compressor(trigger_tokens=None).threshold_tokens == _compressor().threshold_tokens == 500_000


def test_the_choice_survives_a_model_switch_and_the_preview_agrees():
    cc = _compressor(trigger_tokens=800_000)
    assert cc.threshold_tokens == 800_000
    for model, window, expected in (("small", 200_000, 170_000), ("big", 2 * MILLION, 800_000)):
        assert cc.preview_threshold_tokens(model, window) == expected
        cc.update_model(model, window)
        assert cc.threshold_tokens == expected


def test_caps_still_hold_over_the_choice():
    assert _compressor(trigger_tokens=800_000, threshold_tokens_cap=300_000).threshold_tokens == 300_000


def test_an_open_chat_follows_the_profile_and_returns_to_auto(monkeypatch):
    cc, config = _compressor(), {"compression": {"trigger_tokens": 800_000}}
    agent = SimpleNamespace(context_compressor=cc, _compression_feasibility_checked=True)
    monkeypatch.setattr("hermes_cli.config.load_config_readonly", lambda: config)
    assert cc.threshold_tokens == 500_000

    follow_trigger_tokens(agent)
    assert not cc.should_compress(799_999) and cc.should_compress(800_000)
    assert agent._compression_feasibility_checked is False  # the summariser's window is measured again

    agent._compression_feasibility_checked = True
    follow_trigger_tokens(agent)
    assert agent._compression_feasibility_checked is True  # nothing moved

    config["compression"] = {"enabled": False, "trigger_tokens": None}
    follow_trigger_tokens(agent)
    assert cc.threshold_tokens == 500_000 and agent.compression_enabled is False

    config["compression"] = {"enabled": True, "trigger_tokens": 400_000}
    follow_trigger_tokens(agent)
    assert cc.threshold_tokens == 400_000 and agent.compression_enabled is True


def test_an_external_context_engine_keeps_its_own_policy():
    follow_trigger_tokens(SimpleNamespace(context_compressor=SimpleNamespace(name="other")))
    follow_trigger_tokens(SimpleNamespace(context_compressor=None))


@pytest.mark.parametrize("raw,expected", [
    (None, None), (0, None), (-5, None), (True, None), ("soon", None), (600_000, 600_000), ("600000", 600_000)])
def test_only_a_token_count_is_a_choice(raw, expected):
    assert compression_trigger_tokens({"compression": {"trigger_tokens": raw}}) == expected
    assert compression_trigger_tokens({}) is None
