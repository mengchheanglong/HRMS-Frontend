# performance: reviews and improvement plans

**Owner:** Mom Sothireak · **SRS:** 3.10 (PERF-01 to PERF-06) · **Folder:** `src/app/features/performance`

**API contract:** [performance in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/performance.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `PERFORMANCE_ROUTES`, `REVIEW_ME_ROUTES`.

> **Extra, kept from the first scope** (HRMS15, optional). The required features come first; see [the plan](../feature-ownership.md#1-owners).

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/performance/cycles` | `CycleListPage` | `performance:manage`, `performance:review:department` | Review cycles |
| `/performance/cycles/new` | `CycleFormPage` | `performance:manage` | Create with criteria |
| `/performance/cycles/:id` | `CycleDetailPage` | `performance:manage`, `performance:review:department` | Participants and progress |
| `/performance/reviews` | `ReviewListPage` | `performance:manage`, `performance:review:department` | Reviews to do and finished |
| `/performance/reviews/:id` | `ReviewPage` | `performance:manage`, `performance:review:department` | KPIs, evaluation, finalize |
| `/performance/plans` | `PlanListPage` | `performance:manage`, `performance:review:department` | Improvement plans |
| `/performance/plans/:id` | `PlanDetailPage` | `performance:manage`, `performance:review:department` | Objectives and progress; `new` creates one |
| `/me/reviews` | `MyReviewsPage` | Own | Own reviews and plans |
| `/me/reviews/:id` | `MyReviewPage` | Own | Self-evaluation and final result |

## Components

| Component | Purpose |
| --- | --- |
| `CriteriaEditor` | Criteria with a running weight total |
| `EvaluationForm` | Scores 1 to 5 with a comment each |
| `ScoreComparison` | Self and manager side by side |
| `ObjectiveEditor` | Objective, due date, progress, status |

## Behaviour

- The weight total is shown in hundredths and must be exactly 100.00. Calculate it with whole numbers, not decimals.
- Save draft and Submit are separate. Submit warns that it cannot be changed.
- Before finalization the employee sees "Waiting for your manager", not partial results.
- The final score comes from the server.

## Tests

- PERF-02: 33.33 + 33.33 + 33.34 is accepted and 100.01 is refused
- PERF-04: the employee sees the score only after finalization
- PERF-06: a plan needs at least one objective
