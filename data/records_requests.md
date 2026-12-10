# Public records requests

Requests for construction-phase RFI logs, under Decision D2 in
[docs/PHASE2_PLAN.md](../docs/PHASE2_PLAN.md). Nothing in the build waits on these. If they don't arrive,
the real-data survival evaluation is published as "limited" ([ADR-020](../DECISIONS.md#adr-020-real-and-synthetic-data-are-separate-classes-reported-separately)).

All three agencies are in Washington State. The Public Records Act (RCW 42.56) lets any person request
records, with no residency requirement. Agencies must respond within 5 business days with the records, an
acknowledgement and estimated date, or a written denial.

## Tracker

| # | Agency | Type | Channel | Date sent | Status | Ref no. | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Washington State Department of Transportation (WSDOT) | State DOT | Public Disclosure Request Center (online), or HQPDRCoordinators@wsdot.wa.gov | — | Draft | — | |
| 2 | Seattle Public Schools | School district | GovQA portal, or publicrecords@seattleschools.org | — | Draft | — | |
| 3 | University of Washington | University | NextRequest portal, or pubrec@uw.edu | — | Draft | — | |

Statuses: Draft → Sent → Acknowledged → Installments / Fee estimate → Received → Closed (or Denied / Withdrawn).

**Before sending:**
1. Confirm each portal link on the agency's own public records page. The links above come from search
   results, not from opening the portals.
2. Copy this file to `data/private/records_requests.filled.md` and fill in `[YOUR NAME]`, `[YOUR EMAIL]`
   and `[YOUR PHONE]` there, never in this file. `data/private/` is gitignored, so your contact details
   stay off the public repo. This file stays a template; only the tracker's dates and statuses change here.
3. Optionally, name a specific project in each request. A named project with public bid documents gets a
   faster answer, and it lets us link the RFIs to that project's spec book. The M1 source hunt can suggest
   candidates.

## Draft 1: WSDOT

> **Subject:** Public records request: RFI logs for completed construction contracts
>
> Hello,
>
> Under the Public Records Act (RCW 42.56), I request the following records:
>
> The Request for Information (RFI) log, or equivalent contractor RFI tracking record, for **one or two
> completed highway or bridge construction contracts** that reached physical completion between
> January 1, 2023 and December 31, 2025. [Optional: specifically Contract No. ______.]
>
> For each RFI, I am looking for: RFI number, subject or question, date submitted, date answered or
> closed, and the responding party or discipline, if recorded. Only closed RFIs are needed.
>
> Please provide the records electronically, ideally as a spreadsheet export (XLSX or CSV) from the
> project-management system used. A PDF export is fine if that's what exists. I do not need correspondence,
> attachments, drawings or individual RFI forms, only the log. Personal contact details such as phone
> numbers and email addresses may be redacted; I don't need them.
>
> If producing records for two contracts is burdensome, one contract is sufficient. If fees will exceed
> $25, please contact me before proceeding.
>
> The records will be used for non-commercial research on construction document analysis.
>
> Thank you,
> [YOUR NAME]
> [YOUR EMAIL]
> [YOUR PHONE]

## Draft 2: Seattle Public Schools

> **Subject:** Public records request: RFI logs for completed school construction projects
>
> Hello,
>
> Under the Public Records Act (RCW 42.56), I request the following records:
>
> The Request for Information (RFI) log for **one or two completed school construction projects**
> (new construction or major modernization) that reached substantial completion between
> January 1, 2023 and December 31, 2025. [Optional: specifically the ______ project.]
>
> For each RFI, I am looking for: RFI number, subject or question, date submitted, date answered or
> closed, and the responding party or discipline (for example, architect, structural engineer), if
> recorded. Only closed RFIs are needed.
>
> Please provide the records electronically, ideally as a spreadsheet export (XLSX or CSV) from the
> project-management system used by the district or its construction manager. A PDF export is fine if that's
> what exists. I do not need correspondence, attachments or individual RFI forms, only the log. Personal
> contact details may be redacted.
>
> If producing records for two projects is burdensome, one project is sufficient. If fees will exceed $25,
> please contact me before proceeding.
>
> The records will be used for non-commercial research on construction document analysis.
>
> Thank you,
> [YOUR NAME]
> [YOUR EMAIL]
> [YOUR PHONE]

## Draft 3: University of Washington

> **Subject:** Public records request: RFI logs for completed capital construction projects
>
> Hello,
>
> Under the Public Records Act (RCW 42.56), I request the following records:
>
> The Request for Information (RFI) log for **one or two completed capital construction projects**
> managed by UW Capital Planning & Development that reached substantial completion between
> January 1, 2023 and December 31, 2025. [Optional: specifically the ______ project.]
>
> For each RFI, I am looking for: RFI number, subject or question, date submitted, date answered or
> closed, and the responding party or discipline, if recorded. Only closed RFIs are needed.
>
> Please provide the records electronically through the portal, ideally as a spreadsheet export (XLSX or
> CSV) from the project-management system used. A PDF export is fine if that's what exists. I do not need
> correspondence, attachments or individual RFI forms, only the log. Personal contact details may be
> redacted.
>
> If producing records for two projects is burdensome, one project is sufficient. If fees will exceed $25,
> please contact me before proceeding.
>
> The records will be used for non-commercial research on construction document analysis.
>
> Thank you,
> [YOUR NAME]
> [YOUR EMAIL]
> [YOUR PHONE]

## Sources for the channels above

- WSDOT public disclosure: https://wsdot.wa.gov/about/contacts/public-disclosure
- Seattle Public Schools public records: https://www.seattleschools.org/departments/Legal-Department/public-records-requests/
- University of Washington public records: https://www.washington.edu/publicrecords/request-a-public-record
