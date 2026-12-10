from decimal import Decimal
from types import SimpleNamespace

import anthropic
import httpx2
import pytest

from plumbline.llm import BudgetGuard, BudgetPaused, GuardedClaude, InMemoryBudgetStore


class FakeMessages:
    def __init__(self, input_tokens: int = 1_000, fail: Exception | None = None) -> None:
        self.input_tokens, self.fail, self.created = input_tokens, fail, 0

    def count_tokens(self, **_: object) -> SimpleNamespace:
        return SimpleNamespace(input_tokens=self.input_tokens)

    def create(self, **_: object) -> SimpleNamespace:
        if self.fail:
            raise self.fail
        self.created += 1
        usage = SimpleNamespace(
            input_tokens=self.input_tokens,
            output_tokens=100,
            cache_creation_input_tokens=0,
            cache_read_input_tokens=0,
            cache_creation=None,
        )
        return SimpleNamespace(id="msg_test", usage=usage, content=[])


def claude(messages: FakeMessages, store: InMemoryBudgetStore, cap: str = "20") -> GuardedClaude:
    client = SimpleNamespace(messages=messages)
    return GuardedClaude(client, BudgetGuard(store, cap_usd=Decimal(cap)))  # type: ignore[arg-type]


def test_successful_call_is_settled_at_real_cost() -> None:
    store, msgs = InMemoryBudgetStore(), FakeMessages()
    claude(msgs, store).create(purpose="t", model="claude-haiku-5-5", max_tokens=256, messages=[])
    # 1,000 in at $0.10/M + 100 out at $0.50/M
    assert store.month_to_date() == Decimal("0.000150")


def test_paused_budget_never_reaches_the_api() -> None:
    store, msgs = InMemoryBudgetStore(), FakeMessages(input_tokens=1_000_000)
    with pytest.raises(BudgetPaused):
        claude(msgs, store, cap="10").create(
            purpose="t", model="claude-opus-5-5", max_tokens=1000, messages=[]
        )
    assert msgs.created == 0


def test_timeout_keeps_worst_case_reserved() -> None:
    req = httpx2.Request("POST", "https://api.anthropic.com/v1/messages")
    store = InMemoryBudgetStore()
    msgs = FakeMessages(fail=anthropic.APITimeoutError(request=req))
    with pytest.raises(anthropic.APITimeoutError):
        claude(msgs, store).create(purpose="t", model="claude-haiku-5-5", max_tokens=256, messages=[])
    assert store.month_to_date() > 0
