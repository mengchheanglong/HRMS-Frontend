# promotion: promotions and transfers

**Owner:** Khemrak Pasey · **SRS:** 3.12 (PROM-01 to PROM-04) · **Folder:** `src/app/features/promotion`

**API contract:** [promotion in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/promotion.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `PROMOTION_ROUTES`.

> **Extra, kept from the first scope** (not named in the specification). The required features come first; see [the plan](../feature-ownership.md#1-owners).

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/promotions` | `PromotionListPage` | `promotion:request:all`, `promotion:request:department` | Requests by status |
| `/promotions/new` | `PromotionFormPage` | `promotion:request:all`, `promotion:request:department` | Submit |
| `/promotions/salary-reviews` | `SalaryReviewPage` | `promotion:salary-review` | Payroll officer's queue |
| `/promotions/:id` | `PromotionDetailPage` | `promotion:request:all`, `promotion:request:department` | Compare, decide, apply |

## Components

| Component | Purpose |
| --- | --- |
| `AssignmentComparison` | Current and proposed side by side |

## Behaviour

- The employee picker for managers lists only their departments.
- Show "Apply" only when `canApply` is true. Before that, show the date from which it can be applied.
- Applying asks for confirmation and shows the new assignment afterwards.
- A salary review item offers "Adjust compensation", which opens `/compensations/new` with the employee and request filled in, or "No change needed".
- The person who submitted the request, and its subject, do not see Approve or Reject.

## Tests

- PROM-02: the requester has no decision buttons
- PROM-03: a second apply shows "already updated" and reloads
