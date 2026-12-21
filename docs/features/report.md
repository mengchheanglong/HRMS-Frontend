# report: reports and dashboards

**Owner:** Mom Sothireak · **SRS:** 3.16 (REP-01 to REP-05), BEN-04 · **Folder:** `src/app/features/report`

**API contract:** [report in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/report.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `REPORT_ROUTES`.

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/reports` | `ReportHomePage` | Any report permission | Dashboard and available reports |
| `/reports/headcount` | `HeadcountReportPage` | `report:workforce` | By department, status, type, qualification |
| `/reports/attendance` | `AttendanceReportPage` | `report:operations:*` | Attendance and overtime |
| `/reports/leave` | `LeaveReportPage` | `report:operations:*` | Leave per type |
| `/reports/payroll` | `PayrollReportPage` | `report:payroll` | Totals per month and currency |
| `/reports/turnover` | `TurnoverReportPage` | `report:workforce` | Hires, departures, turnover |
| `/reports/recruitment` | `RecruitmentReportPage` | `report:workforce` | Applicants per stage |
| `/reports/training` | `TrainingReportPage` | `report:workforce` | Completion |
| `/reports/benefits` | `BenefitReportPage` | `report:workforce`, `benefit:read` | Enrollment |
| `/reports/performance` | `PerformanceReportPage` | `report:workforce` | Completion and average score |

## Components

| Component | Purpose |
| --- | --- |
| `ReportShell` | Filters, summary, chart, table, export |
| `StatTile` | One figure with its period |

## Behaviour

- `report:operations:*` means any of the three operations permissions.
- Every chart is followed by the same data in a table.
- One chart never mixes currencies. Use one chart per currency.
- A null percentage shows "Unavailable" with the reason, never 0%.
- `suppressed: true` shows "Hidden: fewer than 3 employees".
- Management does not see the "By employee" choice.
- The export button uses the filters currently applied.

## Tests

- REP-03: USD and KHR are separate
- REP-04: the export uses the current filters
- REP-05: a null turnover shows "Unavailable"
