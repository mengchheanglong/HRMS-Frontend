# lifecycle: onboarding and offboarding

**Owner:** Mom Sothireak · **SRS:** 3.9 (LIFE-01 to LIFE-05) · **Folder:** `src/app/features/lifecycle`

**API contract:** [lifecycle in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/lifecycle.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `LIFECYCLE_ROUTES`, `TASK_ME_ROUTES`.

> **Extra, kept from the first scope** (HRMS07 and HRMS21, optional). The required features come first; see [the plan](../feature-ownership.md#1-owners).

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/me/tasks` | `MyTasksPage` | Signed in | Tasks assigned to me and my own checklists |
| `/lifecycle/checklists` | `ChecklistListPage` | `lifecycle:manage` | Progress and overdue tasks |
| `/lifecycle/checklists/:id` | `ChecklistDetailPage` | `lifecycle:manage` | Tasks, assign, waive |
| `/lifecycle/templates` | `TemplateListPage` | `lifecycle:manage` | Templates |
| `/lifecycle/templates/:id` | `TemplateFormPage` | `lifecycle:manage` | Edit items and order; `new` creates one |
| `/lifecycle/departures` | `DepartureListPage` | `lifecycle:manage` | Planned and past departures |
| `/lifecycle/departures/new` | `DepartureFormPage` | `lifecycle:manage` | Record a departure |
| `/lifecycle/departures/:id` | `DepartureDetailPage` | `lifecycle:manage` | Checklist, equipment, clearance |
| `/lifecycle/equipment` | `EquipmentPage` | `lifecycle:manage` | Issued and returned equipment |

## Components

| Component | Purpose |
| --- | --- |
| `TaskList` | Due date, assignee, status, complete |
| `ProgressBar` | Completed, waived and overdue with numbers |
| `TemplateItemEditor` | Add, remove and reorder with buttons |
| `ClearancePanel` | What still blocks clearance |

## Behaviour

- Overdue tasks come first and are marked with text as well as colour.
- The departure form states: "Access ends at the end of this date, even if tasks are unfinished."
- A past departure date warns that access ends immediately.
- Tasks without an assignee have a warning and an Assign action.

## Tests

- LIFE-03: a person completes only their own tasks
- LIFE-04: waiving needs a reason
- LIFE-05: clearance lists the outstanding equipment
