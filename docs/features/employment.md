# employment: appointments and employment status

**Owner:** Khemrak Pasey · **Requirements:** HRMS03 (FR-HRMS-03-01 to 03-05) · **Folder:** `src/app/features/employment`

**API contract:** [employment in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/employment.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `EMPLOYMENT_ROUTES`. This feature is new: the folder and routes come with the [foundation update](../feature-ownership.md#2-foundation-update).

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/appointments` | `AppointmentListPage` | `employment:write` | Planned, current and ended appointments |
| `/appointments/new` | `AppointmentFormPage` | `employment:write` | Plan an appointment |
| `/appointments/:id` | `AppointmentDetailPage` | `employment:write` | Apply, change or cancel |
| `/employees/:id/status` | `StatusChangePage` | `employment:write` | Change the employment status |

## Components

| Component | Purpose |
| --- | --- |
| `AppointmentForm` | Unit, position, type, dates, probation |
| `StatusPreview` | What the new status will do |
| `OpenMatters` | Requests and leave that still need a decision |

## Behaviour

- Planning and applying are two steps. A planned appointment changes nothing until HR applies it on or after its start date.
- Before a status change, always show the preview: access, both published lists, open requests, future leave.
- Separation asks for a second confirmation with the employee's name.
- After a separation, show the open matters with a link to each.
- HR staff cannot change their own appointment or status.

## Tests

- FR-HRMS-03-01: applying the first appointment registers a draft
- FR-HRMS-03-03: a status change cannot be saved without the preview
- FR-HRMS-03-05: open matters are listed after a separation
