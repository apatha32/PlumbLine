import hashlib
import io
import json

import pytest

from plumbline.data.fetch import HashMismatch, fetch_entry, fetch_manifest

BODY = b"%PDF-1.7 fake"


def opener(req, timeout):
    return io.BytesIO(BODY)  # BytesIO is already a context manager, like an HTTP response


def test_fetch_entry_downloads_and_verifies(tmp_path):
    manifest = {"source": "src"}
    entry = {"project_code": "P-1", "url": "https://example.org/a%20b.pdf"}
    result = fetch_entry(manifest, entry, tmp_path, opener)
    assert result.path == tmp_path / "src" / "P-1" / "a b.pdf"
    assert result.sha256 == hashlib.sha256(BODY).hexdigest()
    assert result.downloaded
    entry["sha256"] = "0" * 64
    with pytest.raises(HashMismatch):
        fetch_entry(manifest, entry, tmp_path, opener)


def test_fetch_manifest_pins_hashes(tmp_path, monkeypatch):
    path = tmp_path / "m.json"
    path.write_text(json.dumps({"source": "src", "files": [{"project_code": "P", "url": "https://x/y.pdf"}]}))
    monkeypatch.setattr("urllib.request.urlopen", opener)
    monkeypatch.setattr("plumbline.data.fetch.fetch_entry.__defaults__", (tmp_path, opener))
    fetch_manifest(path, root=tmp_path, delay_s=0)
    entry = json.loads(path.read_text())["files"][0]
    assert entry["sha256"] == hashlib.sha256(BODY).hexdigest()
    assert entry["bytes"] == len(BODY)
