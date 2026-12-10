"""Monthly budget guard for Claude API calls (Decision D1, ADR-022).

Every call is reserved *before* it runs at its worst-case cost, then settled with the real cost.

- Month-to-date spend counts settled costs plus open reservations, so a burst of parallel calls can't
  jointly overshoot.
- Past the warning threshold (80% of the cap) every call stops, unless the operator has acknowledged
  that month with PLUMBLINE_LLM_BUDGET_ACK_80=<YYYY-MM>.
- Past the cap every call stops, with no override.
- If a call's outcome is unknown (timeout, dropped connection), the reservation is kept as spent.
"""

from __future__ import annotations

import threading
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import UTC, datetime
from decimal import Decimal
from typing import Protocol

from plumbline.logging import get_logger

log = get_logger(__name__)

ZERO = Decimal(0)


class BudgetError(RuntimeError):
    """Base class: the call was refused before reaching the API."""


class BudgetPaused(BudgetError):
    """Past the warning threshold and not acknowledged for this month."""


class BudgetExhausted(BudgetError):
    """The call would take month-to-date spend past the hard cap."""


def current_month(now: datetime | None = None) -> str:
    return (now or datetime.now(UTC)).strftime("%Y-%m")


@dataclass(frozen=True)
class Reservation:
    id: int
    model: str
    purpose: str
    reserved_usd: Decimal


class BudgetStore(Protocol):
    def reserve(
        self,
        *,
        model: str,
        purpose: str,
        reserved_usd: Decimal,
        job_id: int | None,
        check: Callable[[Decimal], None],
    ) -> int:
        """Atomically: read month-to-date spend, call check(spend) (which may raise), insert a reservation."""
        ...

    def settle(
        self, reservation_id: int, *, cost_usd: Decimal, usage: dict[str, int], request_id: str | None
    ) -> None: ...

    def release(self, reservation_id: int, *, error: str) -> None: ...

    def mark_unknown(self, reservation_id: int, *, error: str) -> None: ...

    def month_to_date(self) -> Decimal: ...


@dataclass
class BudgetGuard:
    store: BudgetStore
    cap_usd: Decimal = Decimal("20")
    warn_fraction: Decimal = Decimal("0.8")
    acknowledged_month: str | None = None
    clock: Callable[[], datetime] = field(default=lambda: datetime.now(UTC))

    @property
    def warn_usd(self) -> Decimal:
        return self.cap_usd * self.warn_fraction

    def _check(self, spent: Decimal, worst: Decimal, purpose: str) -> None:
        projected = spent + worst
        if projected > self.cap_usd:
            log.error(
                "llm_budget_exhausted",
                extra={
                    "spent_usd": str(spent),
                    "worst_case_usd": str(worst),
                    "cap_usd": str(self.cap_usd),
                    "purpose": purpose,
                },
            )
            raise BudgetExhausted(
                f"LLM budget: ${spent} spent this month; this call could cost up to ${worst}, "
                f"which would pass the ${self.cap_usd} hard cap. No further calls this month."
            )
        if projected > self.warn_usd and self.acknowledged_month != current_month(self.clock()):
            log.warning(
                "llm_budget_paused",
                extra={
                    "spent_usd": str(spent),
                    "worst_case_usd": str(worst),
                    "warn_usd": str(self.warn_usd),
                    "purpose": purpose,
                },
            )
            raise BudgetPaused(
                f"LLM budget: ${spent} spent this month; this call would pass the "
                f"{int(self.warn_fraction * 100)}% warning line (${self.warn_usd} of ${self.cap_usd}). "
                f"All calls are paused. To continue this month, set "
                f"PLUMBLINE_LLM_BUDGET_ACK_80={current_month(self.clock())}."
            )

    def reserve(
        self, *, model: str, purpose: str, worst_case_usd: Decimal, job_id: int | None = None
    ) -> Reservation:
        rid = self.store.reserve(
            model=model,
            purpose=purpose,
            reserved_usd=worst_case_usd,
            job_id=job_id,
            check=lambda spent: self._check(spent, worst_case_usd, purpose),
        )
        return Reservation(id=rid, model=model, purpose=purpose, reserved_usd=worst_case_usd)

    def settle(
        self, r: Reservation, *, cost_usd: Decimal, usage: dict[str, int], request_id: str | None
    ) -> None:
        self.store.settle(r.id, cost_usd=cost_usd, usage=usage, request_id=request_id)
        log.info(
            "llm_call", extra={"model": r.model, "purpose": r.purpose, "cost_usd": str(cost_usd), **usage}
        )

    def release(self, r: Reservation, *, error: str) -> None:
        self.store.release(r.id, error=error)

    def mark_unknown(self, r: Reservation, *, error: str) -> None:
        self.store.mark_unknown(r.id, error=error)
        log.warning("llm_call_outcome_unknown", extra={"model": r.model, "reserved_usd": str(r.reserved_usd)})

    def month_to_date(self) -> Decimal:
        return self.store.month_to_date()


@dataclass
class _Row:
    model: str
    purpose: str
    status: str
    reserved_usd: Decimal
    cost_usd: Decimal | None = None
    created_at: datetime = field(default_factory=lambda: datetime.now(UTC))


class InMemoryBudgetStore:
    """Thread-safe store for tests and local dry runs."""

    def __init__(self) -> None:
        self._rows: dict[int, _Row] = {}
        self._lock = threading.Lock()
        self._next = 1

    def _spent(self) -> Decimal:
        month = current_month()
        total = ZERO
        for row in self._rows.values():
            if current_month(row.created_at) != month:
                continue
            if row.status == "completed":
                total += row.cost_usd or ZERO
            elif row.status in ("reserved", "unknown"):
                total += row.reserved_usd
        return total

    def reserve(self, *, model, purpose, reserved_usd, job_id, check):  # type: ignore[no-untyped-def]
        with self._lock:
            check(self._spent())
            rid = self._next
            self._next += 1
            self._rows[rid] = _Row(model=model, purpose=purpose, status="reserved", reserved_usd=reserved_usd)
            return rid

    def settle(self, reservation_id, *, cost_usd, usage, request_id):  # type: ignore[no-untyped-def]
        with self._lock:
            row = self._rows[reservation_id]
            row.status, row.cost_usd = "completed", cost_usd

    def release(self, reservation_id, *, error):  # type: ignore[no-untyped-def]
        with self._lock:
            self._rows[reservation_id].status = "released"

    def mark_unknown(self, reservation_id, *, error):  # type: ignore[no-untyped-def]
        with self._lock:
            self._rows[reservation_id].status = "unknown"

    def month_to_date(self) -> Decimal:
        with self._lock:
            return self._spent()


class PostgresBudgetStore:
    """Store backed by the llm_calls table. Reservations serialize on a transaction-scoped advisory lock."""

    LOCK_KEY = 762_241  # arbitrary, constant: "llm budget"

    def __init__(self, connect: Callable[[], object]) -> None:
        self._connect = connect

    _SPENT_SQL = """
        select coalesce(sum(case when status = 'completed' then cost_usd
                                 when status in ('reserved', 'unknown') then reserved_usd
                                 else 0 end), 0) as spent
        from llm_calls
        where created_at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc'
    """

    def reserve(self, *, model, purpose, reserved_usd, job_id, check):  # type: ignore[no-untyped-def]
        with self._connect() as conn, conn.transaction():  # type: ignore[attr-defined]
            conn.execute("select pg_advisory_xact_lock(%s)", (self.LOCK_KEY,))
            spent = Decimal(conn.execute(self._SPENT_SQL).fetchone()["spent"])
            check(spent)
            row = conn.execute(
                """insert into llm_calls (model, purpose, status, reserved_usd, job_id)
                   values (%s, %s, 'reserved', %s, %s) returning id""",
                (model, purpose, reserved_usd, job_id),
            ).fetchone()
            return int(row["id"])

    def settle(self, reservation_id, *, cost_usd, usage, request_id):  # type: ignore[no-untyped-def]
        with self._connect() as conn:  # type: ignore[attr-defined]
            conn.execute(
                """update llm_calls set status = 'completed', cost_usd = %s, request_id = %s,
                          input_tokens = %s, output_tokens = %s,
                          cache_creation_input_tokens = %s, cache_read_input_tokens = %s,
                          finished_at = now()
                   where id = %s""",
                (
                    cost_usd,
                    request_id,
                    usage.get("input_tokens", 0),
                    usage.get("output_tokens", 0),
                    usage.get("cache_creation_input_tokens", 0),
                    usage.get("cache_read_input_tokens", 0),
                    reservation_id,
                ),
            )

    def _close(self, reservation_id: int, status: str, error: str) -> None:
        with self._connect() as conn:  # type: ignore[attr-defined]
            conn.execute(
                "update llm_calls set status = %s, error = %s, finished_at = now() where id = %s",
                (status, error[:2000], reservation_id),
            )

    def release(self, reservation_id, *, error):  # type: ignore[no-untyped-def]
        self._close(reservation_id, "released", error)

    def mark_unknown(self, reservation_id, *, error):  # type: ignore[no-untyped-def]
        self._close(reservation_id, "unknown", error)

    def month_to_date(self) -> Decimal:
        with self._connect() as conn:  # type: ignore[attr-defined]
            return Decimal(conn.execute(self._SPENT_SQL).fetchone()["spent"])
