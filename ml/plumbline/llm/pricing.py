"""Per-token prices and cost arithmetic for Claude API calls.

Source: Claude API reference pricing table, cached 2026-11-03 (first-party API rates).
Re-check against the live pricing page before relying on these for anything but the budget guard;
an out-of-date table here makes the guard conservative or lax, so update it with the date.

Cache writes cost 1.25x base input (5-minute TTL) or 2x (1-hour TTL). Cache reads have their own
per-model price.
"""

from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal
from typing import Any, Protocol

PRICES_AS_OF = "2026-11-03"
MILLION = Decimal(1_000_000)


@dataclass(frozen=True)
class ModelPrice:
    input: Decimal  # $ per 1M uncached input tokens
    output: Decimal  # $ per 1M output tokens
    cache_read: Decimal  # $ per 1M cache-read tokens
    # Some models charge more once the prompt passes a size threshold.
    long_threshold: int | None = None
    long_input: Decimal | None = None
    long_output: Decimal | None = None

    def rates(self, prompt_tokens: int) -> tuple[Decimal, Decimal, Decimal]:
        """(input, output, cache_read) rates for a prompt of this size."""
        if self.long_threshold is not None and prompt_tokens > self.long_threshold:
            assert self.long_input is not None and self.long_output is not None
            scale = self.long_input / self.input
            return self.long_input, self.long_output, self.cache_read * scale
        return self.input, self.output, self.cache_read


D = Decimal
PRICES: dict[str, ModelPrice] = {
    # Bulk tier: zero-shot routing baseline, pre-labelling, eval runs.
    "claude-haiku-5-5": ModelPrice(
        D("0.10"), D("0.50"), D("0.01"), long_threshold=100_000, long_input=D("0.50"), long_output=D("2.50")
    ),
    "claude-sonnet-5-5": ModelPrice(D("2.00"), D("10.00"), D("0.10")),
    # Drafting tier: cited RFI answers.
    "claude-opus-5-5": ModelPrice(D("4.00"), D("20.00"), D("0.20")),
}

CACHE_WRITE_5M = Decimal("1.25")
CACHE_WRITE_1H = Decimal("2")


class UsageLike(Protocol):
    input_tokens: int
    output_tokens: int
    cache_creation_input_tokens: int | None
    cache_read_input_tokens: int | None
    cache_creation: Any


def price_for(model: str) -> ModelPrice:
    try:
        return PRICES[model]
    except KeyError:
        # Unknown model: refuse rather than guess, so the guard can never under-count.
        raise ValueError(
            f"No price on file for model {model!r}; add it to plumbline/llm/pricing.py"
        ) from None


def cost_usd(model: str, usage: UsageLike) -> Decimal:
    """Actual cost of a completed call, from the response's usage block."""
    p = price_for(model)
    uncached = usage.input_tokens or 0
    read = usage.cache_read_input_tokens or 0
    written = usage.cache_creation_input_tokens or 0
    rate_in, rate_out, rate_read = p.rates(uncached + read + written)

    written_1h = 0
    breakdown = getattr(usage, "cache_creation", None)
    if breakdown is not None:
        written_1h = getattr(breakdown, "ephemeral_1h_input_tokens", 0) or 0
    written_5m = written - written_1h

    total = (
        uncached * rate_in
        + written_5m * rate_in * CACHE_WRITE_5M
        + written_1h * rate_in * CACHE_WRITE_1H
        + read * rate_read
        + (usage.output_tokens or 0) * rate_out
    )
    return (total / MILLION).quantize(Decimal("0.000001"))


def worst_case_usd(model: str, input_tokens: int, max_tokens: int) -> Decimal:
    """Upper bound for a call before it runs: every input token billed as a 1-hour cache write,
    and the full max_tokens of output."""
    p = price_for(model)
    rate_in, rate_out, _ = p.rates(input_tokens)
    total = input_tokens * rate_in * CACHE_WRITE_1H + max_tokens * rate_out
    return (total / MILLION).quantize(Decimal("0.000001"))
