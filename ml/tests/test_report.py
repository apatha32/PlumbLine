import json
import re
from pathlib import Path

import pytest

from plumbline.report.export import (
    DECISIONS,
    UnsafeSnapshot,
    _blocks,
    adrs,
    build,
    check,
    check_public_safety,
    git,
    write,
)


@pytest.fixture(scope="module")
def snapshots() -> dict[str, dict]:
    return build(git("rev-parse", "HEAD"), "2026-12-11T00:00:00+00:00")


def test_fresh_export_passes_the_check_and_any_edit_fails_it(snapshots: dict[str, dict], tmp_path: Path):
    write(snapshots, tmp_path)
    assert check(tmp_path) == []
    data = json.loads((tmp_path / "data.json").read_text())
    data["real"]["totals"]["pages"] += 1
    (tmp_path / "data.json").write_text(json.dumps(data))
    (tmp_path / "extra.json").write_text("{}")
    assert check(tmp_path) == ["extra.json is not produced by the export", "data.json is stale"]


def test_every_snapshot_carries_its_commit_and_time(snapshots: dict[str, dict]):
    for payload in snapshots.values():
        assert payload["meta"]["schema_version"] == 1
        assert re.fullmatch(r"[0-9a-f]{40}", payload["meta"]["commit"])
        assert payload["meta"]["generated_at"] == "2026-12-11T00:00:00+00:00"


def test_real_and_synthetic_stay_apart(snapshots: dict[str, dict]):
    data = snapshots["data.json"]
    assert {p["code"] for p in data["real"]["projects"]} == {"EW-C6623", "EW-C7713", "SW-C1124", "SW-C1831"}
    assert all("twin_of" in p for p in data["synthetic"]["projects"])
    headline = json.dumps(snapshots["status.json"]["headline"])
    assert "synthetic" not in headline.lower()


def test_unmeasured_metrics_carry_no_numbers(snapshots: dict[str, dict]):
    for m in snapshots["evals.json"]["metrics"]:
        if m["id"] != "ocr":
            assert m["result"] is None


@pytest.mark.parametrize(
    "payload",
    [
        {"x": "call the ranger at (360) 344-4402"},
        {"x": "someone@example.org"},
        {"llm_cost_usd": 1.25},
    ],
)
def test_public_safety_rejects_personal_data_and_spend(payload: dict):
    with pytest.raises(UnsafeSnapshot):
        check_public_safety({"t.json": payload})


def test_markdown_blocks():
    lines = [
        "First line",
        "continues here.",
        "",
        "- item one",
        "  - nested",
        "| A | B |",
        "|---|---|",
        "| 1 | 2 |",
    ]
    assert _blocks(lines) == [
        {"type": "p", "text": "First line continues here."},
        {"type": "list", "items": [{"level": 0, "text": "item one"}, {"level": 1, "text": "nested"}]},
        {"type": "table", "header": ["A", "B"], "rows": [["1", "2"]]},
    ]


def test_every_adr_is_exported_with_its_alternatives():
    exported = adrs()["adrs"]
    assert len(exported) == len(re.findall(r"^## ADR-\d{3}:", DECISIONS.read_text(), re.M))
    for adr in exported:
        assert adr["status"] and adr["area"] and adr["date"]
        alternatives = next(s for s in adr["sections"] if s["heading"].startswith("Alternatives"))
        assert alternatives["blocks"][0]["type"] == "table"
        assert len(alternatives["blocks"][0]["rows"]) >= 2
