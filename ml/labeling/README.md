# Labelling guide

This guide is committed before anyone labels. Changing a rule after labelling starts means relabelling
what the old rule touched, and saying so in the data-quality report.

Protocol (Decision D4, [ADR-028](../../DECISIONS.md#adr-028-labelling-protocol-blind-overlap-first-sealed-pre-labels)):

1. Claude pre-labels every item. The pre-labels go to a git-ignored file; **only their SHA-256 is
   committed**, before the human starts. They can't be edited after that without the hash changing.
2. The human labels the **overlap set first, blind**, from a file that contains no pre-labels.
3. Agreement is computed between the two and reported:
   - Cohen's kappa for the division label
   - top-1 match and top-5 overlap for the section lists
4. Only then does the human review Claude's pre-labels for the rest. Disagreements on the overlap set are
   settled by the human, and the settled label is the ground truth.

---

## The items: bid questions (real)

Each item is one question a bidder asked during the bid period, with the agency's published answer,
taken from an addendum (`rfis.phase = 'bid'`). Projects and sources are listed in
[DATA_SOURCES.md](../../DATA_SOURCES.md).

**Current size: 45 items, all real.** D4 asks for a 50-item overlap set. We don't have 50 yet, so the
overlap set is all 45, and the report says so. New items from M2 sources are added in a later round
under this same guide.

You see: `item_id`, `project`, the question, the answer, and the addendum it came from. Read the
question **and** the answer. The answer often tells you who owns the problem.

---

## Task A: routing label (division)

**Field:** `division`. A two-digit MasterFormat division, e.g. `03`, `23`, `32`.

**The rule:** pick the division whose specification section would have to change, or be read, to answer
the question. That is the trade a general contractor would forward this question to.

| Situation | Label |
|---|---|
| The question names a section and the answer is about that section | That section's division |
| The question names a section, but the answer says the work belongs elsewhere | The division the answer points to |
| Drawing-only question (a sheet, no section) | The division whose work is shown at that spot: a storm-drain detail is `33`, a footing is `03` |
| About the bid itself: dates, bonds, bid forms, prevailing wages, plan holders | `00` |
| About how the job is run: schedule, phasing, staging, submittals, temporary facilities, testing agency | `01` |
| Two trades genuinely share it (e.g. a conduit sleeve through a concrete wall) | The trade that must act first, and add the other in `notes` |
| You cannot tell | Best guess and set `unsure` to `1` |

Trade names are derived from the division by `TRADE_BY_DIVISION` in
[clean.py](../plumbline/data/clean.py). Don't type trade names.

### Examples (written for this guide, not taken from the items)

- *"Section 32 12 16 calls for a 3-inch lift but sheet C-2 says 2 inches. Which governs?"*
  Answer: *"Use 3 inches per the specification."* → `32`.
- *"Is a pre-bid site walk mandatory?"* → `00`.
- *"Can the contractor stage materials in the north lot?"* → `01`.
- *"Detail 4/S-501 shows #5 bars at 12 inches; the schedule shows #4. Which is correct?"* → `03`.

---

## Task B: retrieval relevance (sections and sheets)

**Fields:** `primary`, `related`. Both are lists separated by `;`.

- `primary`: the spec sections and sheets that **contain the information that answers the question**,
  as the documents stood at bid time. These are what a search should return first. Usually 1 or 2.
- `related`: other places a reader would also want to check. Optional, at most 5.

Format:
- Sections as six digits with spaces: `03 30 00`. Write the number as it appears in **this project's**
  book. Don't map to a MasterFormat edition.
- Sheets as printed: `C-101`, `GE 04`. For sets with no sheet numbers, use `SHEET 4`, as listed in the
  database.
- `none` if no section or sheet in the package answers it. This happens when the answer adds new
  information that wasn't in the documents. These items are still useful: retrieval should find nothing
  confident for them.

**Rules:**
- A reference the question merely mentions is not automatically primary. It is primary only if it holds
  the answer.
- If the addendum *changes* a section in reply, the section being changed is primary.
- Search the project's documents to check; don't label from memory. A section number that doesn't exist
  in the project's book is an error. Note it in `notes` and don't list it.

---

## Fields in the blind file

| Column | Filled by | Meaning |
|---|---|---|
| `item_id` | export | Stable id (the RFI uuid) |
| `project`, `addendum`, `question`, `answer` | export | Read-only context |
| `division` | you | Task A |
| `primary`, `related` | you | Task B |
| `unsure` | you | `1` if you guessed, else blank |
| `notes` | you | Anything odd: an ambiguous question, a wrong reference, a shared trade |

Leave the order and the read-only columns alone. Save as CSV (UTF-8).

## Where the files live (all git-ignored)

- `data/labels/overlap_blind.csv`: your file. Fill it in place.
- `data/labels/prelabels_claude.csv`: Claude's pre-labels. **Don't open this until your overlap labels
  are saved.**
- `evals/labels/prelabels_claude.sha256` (committed): the seal.

Commands:

```bash
uv run python -m plumbline.data.labels export        # writes the blind file
uv run python -m plumbline.data.labels verify        # checks the pre-labels still match the seal
uv run python -m plumbline.data.labels status        # progress counts for the build dashboard
uv run python -m plumbline.data.labels agreement     # kappa and overlap, after you finish
```
