# Data sources

Every source Plumbline uses is listed here: where it came from, its terms, when we retrieved it, and what we
use it for. A source enters the pipeline only after it is listed here. Where the terms are unclear, we
don't use the source ([plan §2](docs/PHASE2_PLAN.md#2-data-sources)).

**What is committed and what is not.** Raw files stay local under `data/raw/` (git-ignored). The repository
holds only:
- manifests (URL, SHA-256, size, retrieval date)
- derived structure: section numbers, sheet numbers, page ranges
- short excerpts quoted with a citation

Spec books are written by design firms and may carry their copyright. We read them, but we don't
redistribute them.

All data in this file is **real**. Synthetic data is described in
[ADR-020](DECISIONS.md#adr-020-real-and-synthetic-data-are-separate-classes-reported-separately) and
ADR-025, and never appears here.

---

## 1. Washington State Parks and Recreation Commission: public works bid packages

| | |
| --- | --- |
| Owner | Washington State Parks and Recreation Commission (state agency) |
| Listing | https://parks.wa.gov/about/contact-us/contracting-opportunities/construction-projects |
| Manifest | [data/manifests/wa_state_parks.json](data/manifests/wa_state_parks.json): 20 files, each pinned by SHA-256 |
| Retrieved | 2026-12-10, one request per file, 1 s apart, with a `plumbline-research` user agent |
| Terms | The site's privacy notice (https://parks.wa.gov/about-us/privacy-policy) says visitors may "read or download any information provided on the site." The agency is subject to the Washington Public Records Act (RCW 42.56). The site has no copyright or reuse terms. Its robots.txt disallows only `/core/` and `/profiles/`; the files are under `/sites/default/files/`. |
| Our use | Non-commercial research and evaluation. Raw files local only. Committed: structure and short cited excerpts. |
| Kind | `public_bid_package` |

**Projects.** The four were chosen because each has a spec book, a drawing set, numbered addenda, and a bid
result.

| Code | Project | Spec book | Drawings | Addenda | Bid result |
| --- | --- | --- | --- | --- | --- |
| EW-C6623 | Ginkgo Petrified Forest State Park: Interpretive Center HVAC & re-roof | 291 pp | 14 sheets | 1 | yes |
| EW-C7713 | Sun Lakes-Dry Falls State Park: Visitor Center renovation | 1,068 pp | 89 sheets | 1 | yes |
| SW-C1124 | Cape Disappointment State Park: Welcome Center and entrance improvements | 981 pp | 122 sheets | 4 | yes |
| SW-C1831 | Anderson Lake State Park: new day use facilities and trail development | 224 pp | 51 sheets | 2 | yes |

**What these documents can support.** These are bid documents, not construction records. They support:
- retrieval and citations
- spec segmentation and sheet indexing
- OCR measurement on the scanned pages
- the **bid-phase** questions and answers in the addenda, which are real questions about these real
  documents, used for routing and retrieval evaluation

They have **no construction-phase RFI dates**, so they can't support the survival model's real evaluation.
That depends on the [public records requests](data/records_requests.md), and is labelled "limited" if those
don't arrive.

**Personal data in the documents.** Some appended reports include names, phone numbers and email addresses,
for example a lab's chain-of-custody form in a hazardous materials survey. Addenda are signed by agency
staff, and cover sheets list commissioners and consultants. These details stay in the local raw files.
Text that reaches the knowledge base or the app is scrubbed of phone numbers and email addresses (M1
cleaning). Names of public officials acting in their role are left as printed.

---

## Considered and not used

| Source | Why not |
| --- | --- |
| Parkway School District (MO) bid documents | The district site refused automated access (HTTP 403), so its terms couldn't be checked |
| University of Washington capital projects | Project manuals and addenda sit behind Workday Strategic Sourcing registration |
| Saugerties Central School District (NY) | Bid documents carry a $25 non-refundable fee |
| Central Washington University bid manuals | Manuals are downloadable, but the drawings and most addenda were not found on the public site |
