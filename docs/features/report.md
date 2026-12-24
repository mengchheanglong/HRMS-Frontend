# report: dashboard and reports

**Owner:** Long Mengchheang · **Requirements:** HRMS24 (FR-HRMS-24-01 to 24-05) · **Folder:** `src/app/features/report`

**API contract:** [report in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/report.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `REPORT_ROUTES`.

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/reports` | `ReportHomePage` | `report:hr`, `report:aggregate` | Dashboard, matters that need attention, available reports |
| `/reports/headcount` | `HeadcountReportPage` | `report:hr`, `report:aggregate` | By unit and status |
| `/reports/attendance` | `AttendanceReportPage` | `report:hr`, `report:aggregate` | Per person, or per unit without names |
| `/reports/leave` | `LeaveReportPage` | `report:hr`, `report:aggregate` | Per person and type, or days per unit |

## Components

| Component | Purpose |
| --- | --- |
| `ReportShell` | Filters, summary, chart, table, export |
| `StatTile` | One figure with its period and a link to its source |
| `AttentionList` | Matters by kind, each with a link |

## Behaviour

- Every figure can be traced: it links to the list it was counted from, when the user may open that list.
- Every chart is followed by the same data in a table.
- A null percentage shows "Unavailable" with the reason, never 0%.
- `suppressed: true` shows "Hidden: small group".
- A leadership viewer sees no names, no leave types and no choice "per person".
- The export button uses the filters currently applied.

## Extra: other reports

Kept from the first scope. Build or extend it after the required part. Contract: [report-extras](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/report-extras.md).

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/reports/turnover` | `TurnoverReportPage` | `report:hr` | Hires, departures, turnover |
| `/reports/recruitment` | `RecruitmentReportPage` | `report:hr` | Applicants per stage |
| `/reports/training` | `TrainingReportPage` | `report:hr` | Completion |
| `/reports/benefits` | `BenefitReportPage` | `report:hr`, `benefit:read` | Enrollment |
| `/reports/performance` | `PerformanceReportPage` | `report:hr` | Completion and average score |
| `/reports/payroll` | `PayrollReportPage` | `report:payroll` | Totals per month and currency; **on hold** |

- The overtime figures join the attendance report.
- One chart never mixes currencies. Use one chart per currency.

## Tests

- FR-HRMS-24-01: a figure opens its source list with the same count
- FR-HRMS-24-05: the export uses the current filters
- A leadership viewer sees no person filter
