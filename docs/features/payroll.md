# payroll: compensation, runs and payslips

**Owner:** Long Mengchheang · **SRS:** 3.7 (PAY-01 to PAY-09), CON-02, PROM-04, BEN-04 · **Folder:** `src/app/features/payroll`

**API contract:** [payroll in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/payroll.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `PAYROLL_ROUTES`, `COMPENSATION_ROUTES`, `PAYROLL_ME_ROUTES`.

> **Extra, kept from the first scope** (HRMS19, later phase). The required features come first; see [the plan](../feature-ownership.md#1-owners). **On hold:** the specification forbids salary data in the required version. Keep existing code and add no real screens until that rule is lifted.

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/payroll` | `PayrollRunListPage` | `payroll:manage` | Months with status and totals |
| `/payroll/new` | `PayrollRunCreatePage` | `payroll:manage` | Month and eligible employees |
| `/payroll/:id` | `PayrollRunDetailPage` | `payroll:manage` | Steps, issues, entries, totals |
| `/payroll/:id/entries/:entryId` | `PayrollEntryPage` | `payroll:manage` | Lines, manual changes, payment |
| `/compensations` | `CompensationListPage` | `compensation:manage` | Current terms; who has none |
| `/compensations/new` | `CompensationFormPage` | `compensation:manage` | New terms from a date |
| `/compensations/:id` | `CompensationDetailPage` | `compensation:manage` | Terms, items and history |
| `/me/payslips` | `MyPayslipsPage` | Own | Own payslips by year |
| `/me/payslips/:entryId` | `MyPayslipDetailPage` | Own | Detail and PDF |

## Components

| Component | Purpose |
| --- | --- |
| `RunStepper` | Select, calculate, review, finalize |
| `IssueList` | Blocking issues first, each linked to its entry |
| `PayrollLineTable` | Earnings and deductions with their origin |
| `LineDialog` | Bonus, deduction or correction with reason |
| `CurrencyTotals` | One block per currency |
| `PaymentDialog` | Status, date, reference |

## Behaviour

- Never add, round or convert money in the browser. Show the server's totals.
- Totals in different currencies are never combined.
- Any draft change shows "Calculate again" until the run is calculated.
- Finalize is offered only without blocking issues. The confirmation names the month, the number of employees and the totals.
- After finalizing, everything is read-only except payment status.
- Every payroll page shows the "Illustrative calculation" note from the UI guidelines.
- Amounts never appear in the page title, the URL or a message.
- `/compensations/new` accepts `employeeId` and `promotionRequestId`. For a benefit allowance, the item dialog accepts an enrollment.

## Tests

- PAY-04: the entry shows gross 980.00 and net 885.00 exactly as received
- PAY-06: a blocking issue prevents finalizing
- PAY-07: a finalized run has no edit actions
- PAY-08: an employee opens their own payslip only
