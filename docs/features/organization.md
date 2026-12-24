# organization: departments, positions and supervisors

**Owner:** Khemrak Pasey · **Requirements:** HRMS02 (FR-HRMS-02-01 to 02-05) · **Folder:** `src/app/features/organization`

**API contract:** [organization in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/organization.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `ORGANIZATION_ROUTES`.

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/organization` | `OrganizationTreePage` | `organization:write` | Tree or list of units with staff counts |
| `/organization/departments/:id` | `DepartmentDetailPage` | `organization:write` | Detail and what blocks deactivation |
| `/organization/positions` | `PositionListPage` | `organization:write` | Positions |
| `/organization/reporting-lines` | `ReportingLinePage` | `organization:write` | Who reports to whom |

## Components

| Component | Purpose |
| --- | --- |
| `DepartmentTree` | Keyboard-accessible tree |
| `DepartmentDialog` | Create, rename, move |
| `PositionDialog` | Create and edit |
| `SupervisorDialog` | New supervisor, start date, reason |

## Behaviour

- The tree and list views show the same data; small screens start with the list.
- When deactivation is blocked, show the counts from the error and link to the staff concerned.
- Changing a supervisor warns that open requests move to the new supervisor at once.
- If the chosen supervisor lacks the supervisor role, show: "A technical operator must give this person the Supervisor role."
- Appointments are made in [employment](employment.md), not here.

## Tests

- FR-HRMS-02-01: three levels can be opened with the keyboard
- FR-HRMS-02-03: a blocked deactivation explains why
- FR-HRMS-02-04: a circular line shows the error next to the supervisor field
