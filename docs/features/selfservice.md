# selfservice: employee and supervisor portals, HR requests

**Owner:** Vy Seoul · **Requirements:** HRMS12, HRMS13 and HRMS14 (FR-HRMS-12-01 to 12-04, 13-01 to 13-04, 14-01 to 14-04) · **Folder:** `src/app/features/selfservice`

**API contract:** [selfservice in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/selfservice.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `HOME_ROUTES`, `PROFILE_ROUTES`, `HR_REQUEST_ME_ROUTES`, `HR_REQUEST_ROUTES`.

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/home` | `HomePage` | Signed in | Start page for every role |
| `/me/profile` | `MyProfilePage` | Own | Work profile, private contact, schedule. Read-only |
| `/me/requests` | `MyHrRequestsPage` | Own | Send, follow and withdraw HR requests |
| `/hr-requests` | `HrRequestQueuePage` | `document-request:manage` | HR queue |
| `/hr-requests/:id` | `HrRequestDetailPage` | `document-request:manage` | Take, complete or reject |
| `/team` | `MyTeamPage` | `team:read` | Current direct reports with today's status and a period summary; to build |
| `/decisions` | `DecisionInboxPage` | `team:read`, `leave:decide:all` | Everything I decide now; to build |

## Components

| Component | Purpose |
| --- | --- |
| `HomeTile` | Title, short fact and link |
| `ScheduleWeek` | Workdays, holidays and days off |
| `HrRequestForm` | Category, subject, details |
| `RequestTimeline` | Submitted, in review and the outcome, with dates |
| `HrResponse` | The response, always labelled as a synthetic demonstration |

## Behaviour

- Home shows today's schedule, leave balance, open HR requests, unread notices and quick links for the user's role. The tasks and announcements tiles are extras and stay. Each tile loads on its own, so one failure does not empty the page.
- The leave tile reads `/me/leave-balances`, which the leave owner provides.
- Home calls the `/me` endpoints directly through `selfservice.api.ts`. It does not import other features.
- An account without an employee profile sees Home without the employee tiles.
- My profile has no form. The employee sends a profile correction request, and HR changes the record. The page never mentions contract data, the internal note or hidden documents.
- My team shows work data only: no private contact, contract, document or confidential leave.
- The decision inbox lists leave, cancellations and corrections, and opens the page of the feature that owns the item.
- The code still uses `document-request:manage`. It becomes `hr-request:manage` with the foundation update.
- The request form points to My leave and My attendance for those matters, and asks for no health, family or payment data.
- The requester sees the state, not the officer. Only the assigned HR officer can complete or reject. Taking a request over needs a reason. HR staff cannot handle their own request.
- A request needs a response text or a document to be completed.
- The form creates one `requestKey`, so a repeated submission creates no second request.

## Tests

- FR-HRMS-12-01: the profile has nothing to edit and does not mention the contract
- FR-HRMS-13-01: a former direct report disappears from My team
- FR-HRMS-14-01: category, subject and details are required
- FR-HRMS-14-02: no action is offered on your own request; a lost race is explained
- FR-HRMS-14-03: completing needs a response or a document
- FR-HRMS-14-04: an open request can be withdrawn; a completed one offers the download
