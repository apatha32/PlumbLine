from plumbline.docs.sheets import CODE_SHEET, SHEET_OF, Candidate, discipline_for, resolve


def c(token: str, height: float) -> Candidate:
    prefix = "".join(ch for ch in token if ch.isalpha() and ch.isupper())[:3]
    return Candidate(token, prefix, height)


def test_discipline_for():
    assert discipline_for("A4.00") == "architectural"
    assert discipline_for("E-001") == "electrical"
    assert discipline_for("AW1.1") == "architectural"  # NCS shape: first letter is the discipline
    assert discipline_for("TRL01") is None  # project code: no guessing
    assert discipline_for("TRL01", {"TRL": "civil"}) == "civil"


def test_label_patterns():
    code = CODE_SHEET.search("APP. INT. DATE GE 04 - SHEET 4 ANDERSON LAKE")
    of = SHEET_OF.search("CAD#: X SHEET 3 OF 14 G")
    assert code and code.group(1, 2) == ("GE", "04")
    assert of and of.group(1) == "3"


def test_resolve_uses_index_and_drops_boilerplate():
    index = [c("G1.00", 9.5), c("A1.01", 9.5), c("A1.02", 9.5), c("M1.01", 9.5), c("E1.01", 9.5)]
    pages = [[*index, c("BHU24", 18)]]
    sheets = ["A1.01", "A1.02", "M1.01", "E1.01"]
    for k, sheet in enumerate(sheets):
        # The job number BHU24 is the largest text on every page; the real number is next largest,
        # and a small cross-reference to another sheet must not win.
        pages.append([c("BHU24", 18), c(sheet, 15), c(sheets[(k + 1) % 4], 6)])
    refs = resolve(pages, [None] * len(pages))
    assert [r.sheet_number for r in refs[1:]] == ["A1.01", "A1.02", "M1.01", "E1.01"]
    assert [r.discipline for r in refs[1:]] == ["architectural", "architectural", "mechanical", "electrical"]
    assert {r.method for r in refs[1:]} == {"index"}


def test_resolve_falls_back_to_labels_without_an_index():
    # Station labels like "SL04" are the largest text on these sheets; the title block label is the truth.
    pages = [[], [], [c("SL04", 22)], [c("SL40", 22)], [c("SL12", 22)], [c("S201", 22)]]
    labels = [None, None, "RD01", "RD02", "GE01", None]
    refs = resolve(pages, labels, {"RD": "civil"})
    assert (refs[2].sheet_number, refs[2].method, refs[2].discipline) == ("RD01", "sheet_label", "civil")
    assert refs[4].discipline is None  # GE is not in the overrides: no guess
    assert refs[5].method == "prefix"  # no label: largest identifier wins, flagged by its method
