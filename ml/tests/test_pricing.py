from decimal import Decimal

import pytest
from anthropic.types import CacheCreation, Usage

from plumbline.llm.pricing import cost_usd, worst_case_usd


def usage(inp: int = 0, out: int = 0, write: int = 0, read: int = 0, write_1h: int = 0) -> Usage:
    return Usage(
        input_tokens=inp,
        output_tokens=out,
        cache_creation_input_tokens=write,
        cache_read_input_tokens=read,
        cache_creation=CacheCreation(
            ephemeral_1h_input_tokens=write_1h, ephemeral_5m_input_tokens=write - write_1h
        ),
    )


def test_plain_call_cost() -> None:
    # Opus 5.5: $4 in / $20 out per 1M
    assert cost_usd("claude-opus-5-5", usage(inp=1_000_000, out=100_000)) == Decimal("6.000000")


def test_cache_write_and_read() -> None:
    # Haiku 5.5 (under its 100K long-prompt threshold): write 5m = 1.25 x $0.10, read = $0.01 per 1M
    u = usage(inp=0, write=50_000, read=50_000)
    assert cost_usd("claude-haiku-5-5", u) == Decimal("0.006750")


def test_one_hour_cache_write_costs_double() -> None:
    u = usage(write=1_000_000, write_1h=1_000_000)
    assert cost_usd("claude-sonnet-5-5", u) == Decimal("4.000000")


def test_haiku_long_prompt_rate() -> None:
    # Above 100K prompt tokens Haiku 5.5 bills $0.50 / $2.50
    assert cost_usd("claude-haiku-5-5", usage(inp=200_000, out=0)) == Decimal("0.100000")


def test_worst_case_bounds_actual_cost() -> None:
    worst = worst_case_usd("claude-opus-5-5", input_tokens=50_000, max_tokens=4_000)
    actual = cost_usd("claude-opus-5-5", usage(inp=10_000, write=40_000, out=4_000))
    assert worst >= actual


def test_unknown_model_refused() -> None:
    with pytest.raises(ValueError, match="No price on file"):
        cost_usd("claude-unknown", usage(inp=1))
