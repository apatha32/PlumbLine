from pathlib import Path

import pytest

from plumbline.data.labels import (
    COLUMNS,
    agreement,
    cohen_kappa,
    export_blind,
    parse_refs,
    read_csv,
    seal,
    verify,
    write_csv,
)


def test_kappa_known_values():
    assert cohen_kappa(["a", "b", "a", "b"], ["a", "b", "a", "b"]) == 1.0
    # observed 0.5, expected 0.5 -> 0
    assert cohen_kappa(["a", "a", "b", "b"], ["a", "b", "a", "b"]) == 0.0
    # textbook 2x2: 20 yes/yes, 5 yes/no, 10 no/yes, 15 no/no -> po 0.7, pe 0.5, kappa 0.4
    a = ["y"] * 25 + ["n"] * 25
    b = ["y"] * 20 + ["n"] * 5 + ["y"] * 10 + ["n"] * 15
    assert cohen_kappa(a, b) == pytest.approx(0.4)
    assert cohen_kappa(["x", "x"], ["x", "x"]) == 1.0
    with pytest.raises(ValueError):
        cohen_kappa([], [])


def test_parse_refs_normalises_and_dedupes():
    assert parse_refs("033000; 03 30 00 ; c-101; none") == ["03 30 00", "C101"]
    assert parse_refs("None") == []
    assert parse_refs("GE 04;SHEET  4; GE04") == ["GE04", "SHEET4"]


def row(item_id: str, division: str, primary: str, related: str = "", unsure: str = "") -> dict:
    return {
        "item_id": item_id,
        "division": division,
        "primary": primary,
        "related": related,
        "unsure": unsure,
        "notes": "",
    }


def test_agreement_counts_and_disagreements():
    human = {
        r["item_id"]: r
        for r in [
            row("P/A1-Q1", "03", "03 30 00"),
            row("P/A1-Q2", "00", "none"),
            row("P/A1-Q3", "32", "32 12 16", "C-2", unsure="1"),
            row("P/A1-Q4", "", "31 23 00"),  # no division: left out of kappa
        ]
    }
    claude = {
        r["item_id"]: r
        for r in [
            row("P/A1-Q1", "03", "033000"),
            row("P/A1-Q2", "00", ""),
            row("P/A1-Q3", "33", "33 41 00", "32 12 16"),
            row("P/A1-Q4", "31", "31 23 00"),
        ]
    }
    a = agreement(human, claude)
    assert (a.items, a.division_items, a.both_none, a.unsure_human) == (4, 3, 1, 1)
    assert a.division_agreement == pytest.approx(0.667, abs=1e-3)
    assert a.primary_top1_agreement == pytest.approx(0.667, abs=1e-3)  # Q1 and Q4 agree, Q3 doesn't
    # Jaccard: Q1 1, Q3 {32 12 16, C2} vs {33 41 00, 32 12 16} = 1/3, Q4 1
    assert a.top5_overlap == pytest.approx((1 + 1 / 3 + 1) / 3, abs=1e-3)
    assert {d["item_id"] for d in a.disagreements} == {"P/A1-Q3", "P/A1-Q4"}


def test_blind_export_has_no_prelabels_and_never_overwrites(tmp_path: Path):
    path = tmp_path / "blind.csv"
    export_blind(
        [{"item_id": "P/A1-Q1", "project": "P x", "addendum": "a1", "question": "q", "answer": "a"}], path
    )
    rows = read_csv(path)
    assert path.read_text().splitlines()[0] == ",".join(COLUMNS)
    assert rows["P/A1-Q1"]["division"] == ""
    with pytest.raises(FileExistsError):
        export_blind([], path)


def test_seal_detects_any_change(tmp_path: Path):
    pre, sealed = tmp_path / "pre.csv", tmp_path / "pre.sha256"
    write_csv(pre, [row("P/A1-Q1", "03", "03 30 00")])
    seal(pre, sealed)
    assert verify(pre, sealed)
    write_csv(pre, [row("P/A1-Q1", "04", "03 30 00")])
    assert not verify(pre, sealed)


def test_status_counts_only_rows_with_a_division(tmp_path: Path):
    from plumbline.data.labels import status

    blind = tmp_path / "blind.csv"
    write_csv(blind, [row("P/A1-Q1", "03", ""), row("P/A1-Q2", "", ""), row("P/A1-Q3", "x", "")])
    assert status(blind)["overlap_items"] == 3
    assert status(blind)["overlap_labelled"] == 1
