# KIT HRMS — frontend prototype

Human resource management system for Kirirom Institute of Technology. Team 7, Batch 13 capstone.
This is a **frontend-only design prototype** with fictional data. Nothing here is real
authentication, authorization, persistence or payroll.

Source of truth: the KIT HRMS SRS v0.4 in the project kit (kept outside this repository).

## How this relates to the team app

This folder is a **clickable design reference**, separate from the team application in `../src`.
It does not follow `AGENTS.md`: it uses Tailwind CSS and Lucide instead of Angular Material and
SCSS, template-driven forms instead of typed reactive forms, in-memory signal stores instead of
API services with the mock interceptor, and it keeps the demo role in `localStorage`. Nothing in
`../src` imports from it, and CI does not build it.

Use it to agree on layouts, flows and validation rules, then port each screen into
`src/app/features/<feature>/` following `AGENTS.md`, one feature per pull request.

## Run it

```bash
cd prototype
npm install
npm start          # http://localhost:4200
```

Checks: `npm run lint`, `npm test -- --watch=false`, `npm run build`.

Use the dashed **Demo role** menu in the top bar to preview each role's workspace. It is mock
authorization stored in `localStorage`, clearly labelled, and must be removed before production.
Records you add or change live in browser memory and reset on reload.

## Stack

Angular 22 (standalone components, signals, zoneless, built-in control flow) · TypeScript 6 ·
Tailwind CSS 4 · Angular CDK (menus) · `@lucide/angular` icons · template-driven forms bound to signals · Vitest ·
angular-eslint. Inter and Noto Sans Khmer are self-hosted through Fontsource.

## Structure (`prototype/src/app`)

| Path | Purpose |
|---|---|
| `app.routes.ts` | Routes inside the shared shell. Feature screens are lazy-loaded. Unknown paths fall through to the planned-screen page |
| `shell/` | App shell, sidebar and icon rail, mobile drawer, top bar, demo role switcher, route guard, planned-screen and 404 pages |
| `ui/` | Shared kit: button, inputs and select, form field, page header, panel, stat card, badges, avatar, table styles, tabs, pagination, toolbar and search, dialogs (form, confirm, reason, detail sheet), detail list, timeline, toasts |
| `data/` | Injectable data services (`PeopleData`, `OrgData`). Screens read data only through these |
| `features/` | Screens: `dashboard`, `people` (directory, profile, form, contracts, movements, document requests), `org`, `time` (leave, attendance, overtime, schedules, plus `time-rules.ts` and `time-actions.ts`), `approvals` (decision rules, manager queue), `talent` (recruitment, onboarding and exits, performance, training, plus `talent-rules.ts` and `talent-actions.ts`) |
| `lib/` | Types, role navigation, planned-module registry, formatting, demo session |
| `mocks/` | Seeded fictional fixtures and signal-based in-memory stores |

To connect the real API, change `data/*.ts` and `mocks/db.ts` to call the REST endpoints. The
screens don't need to change. Every rule in the frontend (unique IDs, no self-approval, contract
overlap, scoping) must also be enforced by the server.

## Screens

Design tokens follow `03-design/01-design-system.md`: forest green `#14532D`, slate text, thin
borders, a 236 px sidebar that collapses to an icon rail, and a drawer on mobile.

| Screen | Status |
|---|---|
| App shell, role-aware navigation (6 roles), breadcrumbs, account menu | Done (UI) |
| HR administrator dashboard | Done, live from the mock stores. No salary data |
| Employee directory | Done: search, 4 filters, URL-synced, paginated, mobile list |
| Employee profile (Overview, Employment, Academic, Documents) | Done (UI). Upload is labelled "not connected" |
| Add / edit employee, deactivate | Done: validation, unsaved-change warning, in-memory save, history kept |
| Organization (structure, departments, positions) | Done: create, edit, archive blocked while staff are assigned |
| Contracts | Done: expiry filters, renew / replace with overlap check, compensation shown as "Payroll only" |
| Promotions & transfers | Done: request, approve / reject with reason, apply once on or after the effective date |
| Document requests | Done: approve, reject with reason, fulfil with a PDF type and size check (file is not uploaded) |
| Leave | Done: queue, review with balance, approve / reject with reason, withdraw, HR cancel of future leave, department calendar, balances with reasoned adjustments, editable leave types |
| Attendance | Done: daily view by date and department, late / left early / missing check-out / absent / on leave / not scheduled, corrections with reason, per-person history |
| Overtime | Done: queue, approve / reject with reason, payroll eligibility only for approved hours, monthly totals |
| Schedules | Done: workdays and same-day hours per person, history kept, upcoming schedules don't change earlier days |
| Approvals (manager) | Done: leave and overtime assigned to the manager, with balance left after each request |
| Recruitment | Done: job openings (draft, publish, close, reopen), applicant stage board, CV checked as PDF (not uploaded), interviews with outcome notes, rejection with reason, one-time conversion to an employee with onboarding started |
| Onboarding & exits | Done: checklists with progress and overdue tasks, complete / waive with reason / reopen / reassign, close blocked while tasks are open, exit deactivates on the departure date, editable templates |
| Performance | Done: cycles with weighted criteria (must total 100%), reviews scoped to the assigned reviewer, manager scoring 1–5 with comments, finalize once, past results, improvement plans with progress |
| Training | Done: programs with seats and audience, apply, approve / reject with reason, HR assignment, attendance after the start date, completion with certificate reference, participation report |
| "Request my leave" / "Request my overtime" | Done for the signed-in person (validates and routes). The full self-service workspace (`/me`) is not built |
| Other 5 role dashboards | Placeholder only. Shell and navigation switch per role |
| 22 other inventory routes | Placeholder pages that list their SRS IDs. Nothing on them is connected |

### SRS checklist

*UI* means the screen exists. *Simulated* means the behaviour runs in browser memory only.
*Tested* means a unit test covers the rule (`npm test`); there are no end-to-end tests yet.

| ID | Status | Notes |
|---|---|---|
| EMP-01 | Simulated, tested | Create/update profile, generated staff ID (`STF-####`), duplicate email rejected |
| EMP-02 | Simulated | Search by name/ID/email. Filter by department, position, status, category |
| EMP-03 | UI only | Document list shown to HR. Upload disabled and labelled "not connected" |
| EMP-04, EMP-05 | Simulated, tested | Status history with effective dates; deactivate without deleting history |
| ACAD-01 | Simulated | Lecturer rank, effective date and employment type, set in the form |
| ACAD-02, ACAD-03 | UI only | Qualifications and teachable subjects shown. No editors yet |
| ACAD-04 | Partial | Certifications with expiry status. Department filter not built |
| ORG-01 | Simulated | Create and edit departments, unique names, manager from the department's staff |
| ORG-02 | Simulated, tested | Positions with job descriptions; occupied positions keep title and department; assignment history kept |
| ORG-03 | Simulated | Structure view of managers and the positions under them |
| ORG-04 | Simulated | Departments and positions with active staff can't be archived |
| CON-01, CON-03 | Simulated | Contract register; renewals keep the previous contract in history |
| CON-04 | Simulated, tested | No overlapping active contracts unless the new one replaces the current one |
| CON-05 | UI only | Lists contracts ending within the **proposed** reminder lead time. No reminders are sent |
| PROM-01..04 | Simulated, tested | Requests, decisions with reasons, no self-approval, applied once on the effective date, salary change flagged for payroll |
| SELF-05 (HR side) | Simulated | Approve, reject with reason, fulfil with PDF type and size check |
| ATT-01 | Simulated, tested | Fixed workdays and same-day start/end times; part-time schedules; overnight times rejected; history kept |
| ATT-02 | Not built | Check-in / check-out belongs in the staff workspace. Seeded records stand in for it |
| ATT-03, ATT-04 | Simulated, tested | Duration, late (proposed 10-minute grace), early departure, missing check-out, absent, leave, holiday and not scheduled |
| ATT-05 | Simulated, tested | HR corrections need a reason and a real change; original and revised times are kept |
| ATT-06 | Simulated, tested | Overtime request (worked dates, quarter hours, one per date), manager or HR fallback decision, only approved hours eligible. Payroll consumption is not built |
| ATT-07 | Simulated | Filter by date and department; per-person history. Staff self-view is not built |
| LV-01 | Simulated | Leave types with paid status and entitlement (demo values, editable); holiday list shown read-only |
| LV-02 | Simulated | Request with type, dates, half day, reason, optional PDF (checked, not uploaded) |
| LV-03, LV-04 | Simulated, tested | Scheduled workdays only, holidays excluded, half days; overlap and balance-after-reservations checks |
| LV-05 | Simulated, tested | Assigned manager or HR fallback decides; rejection needs a reason; no self-approval |
| LV-06 | Simulated, tested | Balance deducted once on approval; withdraw releases the reservation; HR cancels future approved leave with a reason and restores it once |
| LV-07 | Partial | Department calendar and request history for HR and managers. Staff balance view is not built |
| REC-01 | Simulated, tested | Job openings with department, category, type, description and closing date; draft, published and closed states |
| REC-02 | Simulated, tested | HR records applicants against published jobs; CV must be a PDF under the size limit; one application per email per job |
| REC-03 | Simulated, tested | Stages applied → shortlisted → interview → offer → hired, or rejected with a reason; one stage forward at a time; history kept |
| REC-04 | Simulated, tested | Interviews only at the interview stage; outcome needs notes; an offer needs a passed interview |
| REC-05 | Simulated, tested | A hired applicant becomes an employee once (staff ID, demo work email, position from the job) and onboarding starts |
| REC-06, REC-07 | Not built | The public careers page and application form need server rate limits and file scanning. HR records applicants instead |
| LIFE-01..03 | Simulated, tested | Onboarding templates, checklists with assignees and due dates, waive with reason, completion only when every task is closed |
| LIFE-04, LIFE-05 | Simulated, tested | Exit checklists with departure type and reason; closing deactivates the employee on the departure date (now if it has passed, otherwise shown as scheduled) |
| PERF-01, PERF-02 | Simulated, tested | Cycles with dates and criteria; whole-number weights that total 100% when weighted |
| PERF-03 | Partial, tested | Manager scoring 1–5 with comments. Staff self-evaluation needs the `/me` workspace (seeded self-evaluations stand in) |
| PERF-04, PERF-05 | Simulated, tested | Finalize once after the manager review, never your own; managers see only reviews assigned to them; past finalized results shown |
| PERF-06 | Simulated | Improvement plans with objective, due date and progress; completed at 100% |
| TRN-01..03 | Simulated, tested | Programs with seats and audience; apply, approve / reject with reason, no self-decision, capacity check; attendance only after the start date; completion needs attendance |
| TRN-04 | Simulated | Participation report with search and filters |
| AUTH-04 | Mock only | Frontend scoping: managers see their department; employees have no directory access. **Not security** |
| NFR-06 | Partial | Checked in the browser at 1440 and 375 px; visible labels, inline errors, keyboard focus, skip link. Not audited |
| NFR-08 | Done | All data is generated and fictional. Emails use the reserved `.invalid` domain |

## Assumptions and open decisions

- Counts follow `04-engineering/demo-fixtures.json`: 100 active staff across 5 departments, plus former staff kept for history.
- The demo "today" is fixed at **21 Dec 2026** so the counts stay consistent.
- The team still needs to confirm: the 60-day contract reminder lead time, staff categories and departments, lecturer rank names, the document size limit, and the `STF-####` ID format. These are shown as proposed values, not policy.
- Proposed values that need sign-off: the 10-minute late grace period, the 12-hour cap on one overtime entry, the leave entitlements, and that a leave request is counted against the schedule in effect on its first day.
- Proposed talent rules that need sign-off: one stage forward at a time, an offer needs a passed interview, review scores of 1–5, and that an exit deactivates access on the departure date (a server job in the real system).
- Seed data fix: auto-numbered leave and overtime IDs used to collide with hand-picked ones (for example two `LV-2026-0412`). They now start after the fixed IDs, and a test checks IDs are unique.
- The initial bundle is about 757 kB (129 kB compressed), mostly the in-browser mock dataset. The warning budget is set to 800 kB; it should drop once the real API replaces the mocks.
- Every person and institution is generated. No real KIT staff records are used.
