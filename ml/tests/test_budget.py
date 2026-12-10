from datetime import UTC, datetime
from decimal import Decimal

import pytest

from plumbline.llm.budget import (
    BudgetExhausted,
    BudgetGuard,
    BudgetPaused,
    InMemoryBudgetStore,
    current_month,
)


def guard(ack: str | None = None) -> BudgetGuard:
    return BudgetGuard(
        InMemoryBudgetStore(), cap_usd=Decimal("20"), warn_fraction=Decimal("0.8"), acknowledged_month=ack
    )


def spend(g: BudgetGuard, amount: str) -> None:
    r = g.reserve(model="claude-haiku-5-5", purpose="test", worst_case_usd=Decimal(amount))
    g.settle(r, cost_usd=Decimal(amount), usage={}, request_id=None)


def test_below_warning_line_is_allowed() -> None:
    g = guard()
    spend(g, "15.99")
    assert g.month_to_date() == Decimal("15.99")


def test_crossing_80_percent_pauses_everything() -> None:
    g = guard()
    spend(g, "15.90")
    with pytest.raises(BudgetPaused, match="PLUMBLINE_LLM_BUDGET_ACK_80="):
        g.reserve(model="claude-haiku-5-5", purpose="test", worst_case_usd=Decimal("0.20"))


def test_acknowledgement_is_per_month() -> None:
    g = guard(ack="2000-01")  # stale acknowledgement
    spend(g, "16")
    with pytest.raises(BudgetPaused):
        g.reserve(model="claude-haiku-5-5", purpose="test", worst_case_usd=Decimal("0.01"))

    g.acknowledged_month = current_month(datetime.now(UTC))
    g.reserve(model="claude-haiku-5-5", purpose="test", worst_case_usd=Decimal("0.01"))


def test_hard_cap_cannot_be_overridden() -> None:
    g = guard(ack=current_month())
    spend(g, "19.50")
    with pytest.raises(BudgetExhausted):
        g.reserve(model="claude-opus-5-5", purpose="test", worst_case_usd=Decimal("0.60"))


def test_open_reservations_count_against_the_budget() -> None:
    g = guard()
    g.reserve(model="claude-opus-5-5", purpose="a", worst_case_usd=Decimal("10"))
    with pytest.raises(BudgetPaused):
        g.reserve(model="claude-opus-5-5", purpose="b", worst_case_usd=Decimal("7"))


def test_released_reservation_frees_budget_but_unknown_does_not() -> None:
    g = guard()
    r1 = g.reserve(model="claude-opus-5-5", purpose="a", worst_case_usd=Decimal("5"))
    r2 = g.reserve(model="claude-opus-5-5", purpose="b", worst_case_usd=Decimal("5"))
    g.release(r1, error="400")
    g.mark_unknown(r2, error="timeout")
    assert g.month_to_date() == Decimal("5")
