from datetime import date

from plumbline.data.clean import (
    addendum_date,
    find_duplicates,
    normalize_trade,
    parse_date,
    scrub_pii,
    trade_for_division,
)


def test_scrub_pii_leaves_coordinates_and_stations_alone():
    # real lines from drawing sheets: northings, eastings, profile stations, a quantity table
    for line in [
        "N 366725.2366 E 741729.0414 RIM=21.74",
        "343943.6819 343949.0960 Easting 1098213.7131",
        "338 340342 344 346 348 3503+77 3+00",
        "Delivered 659 980 1330 1682 2018",
    ]:
        assert scrub_pii(line) == (line, 0)
    text, n = scrub_pii("Ranger (360) 344-4402 (office), 1-800-833-6388, 360-902-8531/8620")
    assert (text, n) == ("Ranger [phone] (office), [phone], [phone]/8620", 3)


def test_scrub_pii_keeps_section_numbers():
    text, n = scrub_pii("Call (253) 383-3257 or 509.888.5542, email a.b@x.com. See Section 09 91 23.")
    assert text == "Call [phone] or [phone], email [email]. See Section 09 91 23."
    assert n == 3


def test_trades():
    assert trade_for_division("26") == "electrical"
    assert normalize_trade("Elec.") == "electrical"
    assert normalize_trade("Mechanical Sub") == "hvac"
    assert normalize_trade("HVAC/Plumbing") == "hvac"
    assert normalize_trade("Div 26") == "electrical"
    assert normalize_trade("Landscaping contractor") == "site improvements"
    assert normalize_trade("astrology") is None
    assert normalize_trade(None) is None


def test_find_duplicates():
    texts = [
        "Is the existing gazebo in the scope of work for this project?",
        "Is the existing gazebo in the scope of work for this project ?",  # exact after normalization
        "Is the existing gazebo in scope of work for this project?",  # near
        "What is the thickness of CSTC on the typical road section?",
    ]
    dups = find_duplicates(texts)
    assert [(d.index, d.of, d.kind) for d in dups] == [(1, 0, "exact"), (2, 0, "near")]


def test_parse_date_repairs():
    cutoff = date(2026, 12, 10)
    assert parse_date("3/4/25").value == date(2025, 3, 4)
    assert parse_date("3/4/25").note == "two-digit year"
    assert parse_date("13/02/2025").note == "day/month swapped"
    assert parse_date("Feb 3, 2025").value == date(2025, 2, 3)
    assert parse_date("45000").value == date(2023, 3, 15)
    assert parse_date("2025-02-30").value is None
    assert parse_date("12/01/2031", not_after=cutoff).value is None
    assert parse_date("").note == "missing"


def test_addendum_date_year_typo():
    page = "02/12/2026\nDATE: February 13, 2025\nThe Pre-Bid Conference was held Tuesday, January 27, 2026.\n"
    repaired = addendum_date(page)
    assert repaired.value == date(2026, 2, 13)
    assert repaired.note and repaired.note.startswith("year typo")
    assert addendum_date("ADDENDUM NO. 2\nDATE: May 15, 2026\n").value == date(2026, 5, 15)
