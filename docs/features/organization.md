# organization: departments, positions and assignments

**Owner:** Khemrak Pasey · **SRS:** 3.3 (ORG-01 to ORG-04) · **Folder:** `src/app/features/organization`

**API contract:** [organization in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/organization.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `ORGANIZATION_ROUTES`.

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/organization` | `OrganizationTreePage` | Signed in | Tree or list of departments with managers |
| `/organization/departments/:id` | `DepartmentDetailPage` | Signed in | Detail, positions, staff count |
| `/organization/positions` | `PositionListPage` | Signed in | Positions and job descriptions |
| `/organization/assignments/new` | `AssignmentFormPage` | `organization:write` | Direct reassignment |

## Components

| Component | Purpose |
| --- | --- |
| `DepartmentTree` | Keyboard-accessible tree |
| `DepartmentDialog` | Create and edit |
| `PositionDialog` | Create and edit with job description |

## Behaviour

- The tree and list views show the same data; small screens start with the list.
- When archiving is blocked, show the counts from the error and link to the staff who must be reassigned.
- If the chosen manager does not have the manager role, show: "An administrator must give this person the Department manager role."
- The reassignment page points HR to a promotion request for promotions and transfers.

## Tests

- ORG-03: three levels can be opened with the keyboard
- ORG-04: a blocked archive explains why
