from datetime import date, timedelta

from plumbline.data.clean import clean_rfi_log
from plumbline.data.synthetic import (
    GENERATOR_VERSION,
    LOG_COLUMNS,
    ParamsV1,
    ProjectStructure,
    Section,
    generate,
    messy_export,
)

STRUCTURE = ProjectStructure(
    "P-1",
    "test project",
    [
        Section(f"{d:02d} {k:02d} 00", f"{d:02d}", "SOME TITLE", pages)
        for k in range(5)
        for d, pages in [(1, 5), (3, 10), (9, 8), (23, 15), (26, 12), (31, 6)]
    ],
    ["A1.01", "E2.01", "M1.01"],
)
START = date(2025, 3, 3)


def test_deterministic_and_seed_sensitive():
    a = generate(STRUCTURE, START, seed=7)
    assert a == generate(STRUCTURE, START, seed=7)
    assert a != generate(STRUCTURE, START, seed=8)


def test_rows_are_grounded_and_labelled():
    rows = generate(STRUCTURE, START, seed=3)
    real_sections = {s.csi_number for s in STRUCTURE.sections}
    assert rows
    for r in rows:
        assert r.csi_number in real_sections
        assert r.division not in ("00", "01")  # only technical sections draw RFIs
        assert r.attributes["generator_version"] == GENERATOR_VERSION
        assert r.sheet in STRUCTURE.sheets


def test_censoring_at_the_export_date():
    rows = generate(STRUCTURE, START, seed=11)
    data_date = date.fromisoformat(rows[0].attributes["data_date"])
    for r in rows:
        assert r.opened <= data_date
        if r.closed is None:
            assert r.answer is None
            assert r.opened + timedelta(days=r.attributes["days_to_answer_true"]) > data_date
        else:
            assert r.closed <= data_date


def test_design_changes_take_longer_on_average():
    rows = [r for seed in range(30) for r in generate(STRUCTURE, START, seed)]
    dc = [r.attributes["days_to_answer_true"] for r in rows if r.attributes["design_change"]]
    plain = [r.attributes["days_to_answer_true"] for r in rows if not r.attributes["design_change"]]
    assert sum(dc) / len(dc) > 1.5 * sum(plain) / len(plain)


def test_cleaning_recovers_the_truth_from_the_messy_export():
    p = ParamsV1(duplicate_rate=0.2, missing_trade_rate=0.2)  # more damage than default
    rows = generate(STRUCTURE, START, seed=5, p=p)
    raw, ledger = messy_export(rows, seed=5, p=p)
    assert ledger["duplicates"] > 0 and ledger["missing_trade"] > 0
    cleaned, report = clean_rfi_log(raw, LOG_COLUMNS, exported=date(2026, 12, 10))
    truth = {r.number: r for r in rows}
    assert report.duplicates_removed == ledger["duplicates"]
    assert len(cleaned) == len(rows)
    assert all(c.opened == truth[c.number].opened for c in cleaned)
    assert all(c.trade == truth[c.number].trade for c in cleaned)
