# selfservice: employee portal and document requests

**Owner:** Vy Seoul · **SRS:** 3.14 (SELF-01 to SELF-05) · **Folder:** `src/app/features/selfservice`

**API contract:** [selfservice in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/selfservice.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `HOME_ROUTES`, `PROFILE_ROUTES`, `DOCUMENT_ME_ROUTES`, `DOCUMENT_REQUEST_ROUTES`.

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/home` | `HomePage` | Signed in | Start page for every role |
| `/me/profile` | `MyProfilePage` | Own | Profile, contract summary, schedule |
| `/me/documents` | `MyDocumentRequestsPage` | Own | Request and download documents |
| `/document-requests` | `DocumentRequestQueuePage` | `document-request:manage` | HR queue |
| `/document-requests/:id` | `DocumentRequestDetailPage` | `document-request:manage` | Decide and upload |

## Components

| Component | Purpose |
| --- | --- |
| `HomeTile` | Title, short fact and link |
| `ContactForm` | Permitted fields and emergency contacts |
| `ScheduleWeek` | Workdays, holidays and days off |
| `DocumentRequestForm` | Type, other type, reason |
| `RequestTimeline` | Submitted, decided and ready, with dates and the reason |

## Behaviour

- The home page shows links and simple facts: today's schedule, leave balance, open tasks, unread notifications, latest announcements and quick links for the user's role. Each tile loads on its own, so one failure does not empty the page.
- The leave tile reads `/me/leave-balances` (owner: Hong Thanbrathna) and the task tile reads `/me/checklist-tasks` (owner: Mom Sothireak).
- Home calls the `/me` endpoints directly through `selfservice.api.ts`. It does not import other features.
- Employment fields are shown as text, not as disabled inputs, with the note "Contact HR to change these details."
- An account without an employee profile sees Home without the employee tiles.
- My profile warns when the contract ends within 60 days.
- The HR queue shows how long each open request has waited, and filters by status, document, department and employee.
- Links to leave, attendance and payslips open those features' pages.

## Tests

- SELF-01: the profile shows the contract summary, or a clear message when there is none
- SELF-02: only permitted fields can be edited
- SELF-05: a fulfilled request offers the download
