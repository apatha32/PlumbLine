"""Download the raw files a manifest lists, and pin each one by SHA-256.

A manifest (``data/manifests/*.json``) is committed; the files it names are not. Raw files land in
``data/raw/<source>/<project_code>/`` (git-ignored). The first fetch records each file's hash and size;
every later fetch verifies them, so a silently changed upstream file fails loudly instead of changing
the dataset under us.

    uv run python -m plumbline.data.fetch data/manifests/wa_state_parks.json
"""

from __future__ import annotations

import argparse
import hashlib
import json
import time
import urllib.parse
import urllib.request
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path

from plumbline.logging import configure_logging, get_logger

log = get_logger(__name__)
USER_AGENT = "plumbline-research/0.1 (non-commercial research; one request per file)"
RAW_ROOT = Path("data/raw")


class HashMismatch(RuntimeError):
    pass


@dataclass(frozen=True)
class FetchResult:
    path: Path
    sha256: str
    bytes: int
    downloaded: bool


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def local_path(manifest: dict, entry: dict, root: Path = RAW_ROOT) -> Path:
    name = urllib.parse.unquote(entry["url"].rsplit("/", 1)[-1])
    return root / manifest["source"] / entry["project_code"] / name


def fetch_entry(
    manifest: dict, entry: dict, root: Path = RAW_ROOT, opener=urllib.request.urlopen
) -> FetchResult:
    path = local_path(manifest, entry, root)
    downloaded = False
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        req = urllib.request.Request(entry["url"], headers={"User-Agent": USER_AGENT})
        tmp = path.with_suffix(path.suffix + ".part")
        with opener(req, timeout=120) as resp, tmp.open("wb") as out:
            while block := resp.read(1 << 20):
                out.write(block)
        tmp.rename(path)
        downloaded = True
    digest = sha256_file(path)
    expected = entry.get("sha256")
    if expected and expected != digest:
        raise HashMismatch(f"{path}: manifest says {expected}, file is {digest}")
    return FetchResult(path, digest, path.stat().st_size, downloaded)


def fetch_manifest(manifest_path: Path, root: Path = RAW_ROOT, delay_s: float = 1.0) -> list[FetchResult]:
    manifest = json.loads(manifest_path.read_text())
    results: list[FetchResult] = []
    changed = False
    for entry in manifest["files"]:
        result = fetch_entry(manifest, entry, root)
        results.append(result)
        if not entry.get("sha256"):
            entry["sha256"] = result.sha256
            entry["bytes"] = result.bytes
            entry["retrieved_at"] = datetime.now(UTC).date().isoformat()
            changed = True
        log.info("fetched", extra={"file": str(result.path), "downloaded": result.downloaded})
        if result.downloaded:
            time.sleep(delay_s)  # be polite to small agency web servers
    if changed:
        manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
    return results


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    args = parser.parse_args()
    configure_logging("INFO")
    fetch_manifest(args.manifest)


if __name__ == "__main__":
    main()
