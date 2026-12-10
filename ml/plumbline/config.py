"""Runtime settings, read from the environment (see .env.example)."""

from __future__ import annotations

from decimal import Decimal
from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    env: str = Field(default="dev", alias="PLUMBLINE_ENV")
    log_level: str = Field(default="INFO", alias="LOG_LEVEL")
    database_url: str | None = Field(default=None, alias="DATABASE_URL")

    # Model tiers (Decision D1): cheap tier for bulk work, stronger tier only for drafting answers.
    model_bulk: str = Field(default="claude-haiku-5-5", alias="PLUMBLINE_MODEL_BULK")
    model_draft: str = Field(default="claude-opus-5-5", alias="PLUMBLINE_MODEL_DRAFT")

    # LLM budget guard (ADR-022).
    llm_budget_usd: Decimal = Field(default=Decimal("20"), alias="PLUMBLINE_LLM_BUDGET_USD")
    llm_warn_fraction: Decimal = Field(default=Decimal("0.8"), alias="PLUMBLINE_LLM_WARN_FRACTION")
    # Set to the current month ("2026-12") to allow calls past the warning threshold for that month only.
    llm_budget_ack_80: str | None = Field(default=None, alias="PLUMBLINE_LLM_BUDGET_ACK_80")


@lru_cache
def get_settings() -> Settings:
    return Settings()
