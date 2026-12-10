from plumbline.data.redaction_audit import audit


def test_audit_counts_what_the_old_pattern_wrongly_caught():
    texts = [
        "Ranger (360) 344-4402, fax 360.258.1738",  # phones: both patterns
        "N 366725.2366 E 741729.0414",  # coordinates: old only
        "346 348 3503+77",  # station labels: old only
    ]
    result = audit(texts)
    assert result["old_pattern_matches"] == 5
    assert result["new_pattern_matches"] == 2
    assert result["dropped"] == 3
    assert result["dropped_by_kind"] == {"station label": 1, "survey coordinate": 2}
    assert result["added"] == 0
