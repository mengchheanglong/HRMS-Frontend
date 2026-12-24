# recruitment: careers page, applicants and interviews

**Owner:** Mom Sothireak · **SRS:** 3.8 (REC-01 to REC-07) · **Folder:** `src/app/features/recruitment`

**API contract:** [recruitment in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/recruitment.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `CAREERS_ROUTES`, `RECRUITMENT_ROUTES`.

> **Extra, kept from the first scope** (HRMS06, optional). The required features come first; see [the plan](../feature-ownership.md#1-owners).

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/careers` | `JobListPage` | Public | Published vacancies |
| `/careers/:slug` | `JobDetailPage` | Public | Description and application form |
| `/careers/:slug/submitted` | `ApplicationSubmittedPage` | Public | Reference number |
| `/recruitment/openings` | `OpeningListPage` | `recruitment:manage` | Openings by status |
| `/recruitment/openings/new` | `OpeningFormPage` | `recruitment:manage` | Create |
| `/recruitment/openings/:id` | `OpeningDetailPage` | `recruitment:manage` | Edit, publish, close, counts per stage |
| `/recruitment/applicants` | `ApplicantBoardPage` | `recruitment:manage` | Applicants by stage, as board or list |
| `/recruitment/applicants/:id` | `ApplicantDetailPage` | `recruitment:manage` | Files, history, interviews, hire |
| `/recruitment/interviews` | `InterviewCalendarPage` | `recruitment:manage` | Interviews by week |

## Components

| Component | Purpose |
| --- | --- |
| `ApplicationForm` | Contact details, CV, documents, privacy consent |
| `StageMover` | Allowed next stages only; usable without dragging |
| `InterviewDialog` | Time, length, place, interviewers |
| `HireDialog` | Hire date, department, position, approver, checklist |

## Behaviour

- The public pages use the public layout and never load workspace code or call `/auth`.
- On `RATE_LIMITED`, keep the form content and show when to try again.
- Pass the reference number through router state, not the URL. If it is missing, show a general thank-you.
- Drag and drop is optional; every move is also available from a menu.
- After hiring, show the staff number, a link to the checklist, and a reminder that an administrator creates the account.

## Tests

- REC-03: only allowed stages are offered
- REC-05: a double click hires once
- REC-06: a visitor applies using the keyboard only
- REC-07: a non-PDF CV is refused before upload
