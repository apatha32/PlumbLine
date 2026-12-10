import json
import logging

from plumbline.logging import JsonFormatter


def test_json_line_includes_extra_fields() -> None:
    record = logging.LogRecord("plumbline.x", logging.INFO, __file__, 1, "job_claimed", None, None)
    record.job_id = 7
    line = json.loads(JsonFormatter().format(record))
    assert line["event"] == "job_claimed"
    assert line["job_id"] == 7
    assert line["level"] == "info"
