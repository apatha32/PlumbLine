"""The only way Plumbline code calls the Claude API.

    claude = GuardedClaude(Anthropic(), guard)
    msg = claude.create(purpose="zero_shot_route", model=settings.model_bulk, max_tokens=256, messages=[...])

Flow per call: count input tokens -> reserve the worst-case cost (may raise BudgetPaused /
BudgetExhausted, in which case nothing is sent) -> call -> settle with the real cost from `usage`.
"""

from __future__ import annotations

from typing import Any

import anthropic
from anthropic.types import Message

from plumbline.llm.budget import BudgetGuard
from plumbline.llm.pricing import cost_usd, worst_case_usd

# Request fields that change the input token count; everything else is irrelevant to counting.
_COUNT_FIELDS = ("model", "messages", "system", "tools", "tool_choice", "thinking")


class GuardedClaude:
    def __init__(self, client: anthropic.Anthropic, guard: BudgetGuard) -> None:
        self._client = client
        self._guard = guard

    def create(self, *, purpose: str, job_id: int | None = None, **params: Any) -> Message:
        model: str = params["model"]
        max_tokens: int = params["max_tokens"]

        counted = self._client.messages.count_tokens(**{k: params[k] for k in _COUNT_FIELDS if k in params})
        reservation = self._guard.reserve(
            model=model,
            purpose=purpose,
            job_id=job_id,
            worst_case_usd=worst_case_usd(model, counted.input_tokens, max_tokens),
        )

        try:
            message = self._client.messages.create(**params)
        except (anthropic.APITimeoutError, anthropic.APIConnectionError) as exc:
            # The request may have run and been billed: keep the worst case on the books.
            self._guard.mark_unknown(reservation, error=repr(exc))
            raise
        except anthropic.APIStatusError as exc:
            # The API answered with an error status; the call was not completed.
            self._guard.release(reservation, error=f"{exc.status_code}: {exc.message}")
            raise

        u = message.usage
        self._guard.settle(
            reservation,
            cost_usd=cost_usd(model, u),
            usage={
                "input_tokens": u.input_tokens,
                "output_tokens": u.output_tokens,
                "cache_creation_input_tokens": u.cache_creation_input_tokens or 0,
                "cache_read_input_tokens": u.cache_read_input_tokens or 0,
            },
            request_id=message.id,
        )
        return message
