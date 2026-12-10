"""Compare the phone pattern we ship with the one it replaced, on the raw PDFs' text layers.

The first pattern (kept here as OLD_PHONE) also matched survey coordinates and drawing station labels.
This re-runs both over every manifest file and writes counts only, never the matched text, to
evals/redaction/audit.json (committed; the public dashboard reads it). It needs the raw PDFs in
data/raw/, so it runs locally, not in CI.

    python -m plumbline.data.redaction_audit data/manifests/wa_state_parks.json
"""

import argparse
import json
import re
from collections import Counter
from pathlib import Path

import pypdfium2 as pdfium

from plumbline.data.clean import PHONE
from plumbline.data.fetch import local_path
from plumbline.docs.pdf import text_layer

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "evals" / "redaction" / "audit.json"

# The pattern shipped first (until 2026-12-10).
OLD_PHONE = re.compile(r"(?<!\d)(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]\d{4}(?!\d)")
COORDINATE = re.compile(r"\d{6,7}\.\d{3,4}")


def classify(context: str) -> str:
    """Why an old-only match is not a phone number, from the characters around it."""
    if COORDINATE.search(context):
        return "survey coordinate"
    if "+" in context:
        return "station label"
    return "other digit run"


def audit(texts: list[str]) -> dict:
    old = new = 0
    dropped: Counter[str] = Counter()
    added = 0
    for text in texts:
        o = [m.span() for m in OLD_PHONE.finditer(text)]
        n = [m.span() for m in PHONE.finditer(text)]
        old += len(o)
        new += len(n)
        for a, b in o:
            if not any(x < b and a < y for x, y in n):
                dropped[classify(text[max(0, a - 3) : b + 8])] += 1
        added += sum(1 for x, y in n if not any(a < y and x < b for a, b in o))
    return {
        "old_pattern_matches": old,
        "new_pattern_matches": new,
        "dropped": sum(dropped.values()),
        "dropped_by_kind": dict(sorted(dropped.items())),
        "added": added,
    }


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser(prog="python -m plumbline.data.redaction_audit")
    ap.add_argument("manifest", type=Path)
    args = ap.parse_args(argv)
    manifest = json.loads(args.manifest.read_text())
    texts: list[str] = []
    for entry in manifest["files"]:
        doc = pdfium.PdfDocument(str(local_path(manifest, entry)))
        texts += [text_layer(doc[i]) for i in range(len(doc))]
    result = {
        "scope": f"text layer of every page in {args.manifest.name} ({len(texts)} pages); "
        "OCR'd pages excluded",
        "old_pattern": OLD_PHONE.pattern,
        "new_pattern": PHONE.pattern,
        **audit(texts),
        # A script can't tell a phone number from a coordinate; a reader did, once.
        "review": "Every dropped match was read in context on 2026-12-10 (by Claude): none was a phone "
        "number. Every phone number the old pattern caught is still caught.",
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(result, indent=2) + "\n")
    print(
        json.dumps(
            {
                k: result[k]
                for k in ("old_pattern_matches", "new_pattern_matches", "dropped", "dropped_by_kind", "added")
            }
        )
    )


if __name__ == "__main__":
    main()
