# Frontend testing

## 1. Levels

| Level | Tool | Covers |
| --- | --- | --- |
| Unit | Vitest | Services, stores, validators, pipes, guards, interceptors |
| Component | Vitest with Angular TestBed | Form validation, states, permission-dependent actions |
| End to end | Playwright, in `e2e/` | The flows below against the real backend with demo data |

Do not test Angular Material or take snapshots of whole pages.

## 2. Conventions

- Put the requirement ID in the test name: `it('LV-04 shows the available days when the balance is too low')`.
- Mock HTTP with `HttpTestingController`; do not mock `HttpClient` by hand.
- Find elements by role and label. Use `data-testid` only when there is no accessible name.
- End-to-end files are `e2e/<feature>/<flow>.spec.ts`. Each test creates its own data and can run alone.
- No fixed waits. Wait for a visible result.

## 3. Foundation tests

- Two failed requests at the same time cause one token refresh.
- `SESSION_REVOKED` goes to login and clears the session.
- `permissionGuard` blocks a direct URL.
- A date picked in the calendar is sent as the same date in any browser time zone.
- `hrmsMoney` shows large amounts without losing digits.

## 4. End-to-end flows

These match the acceptance flows A1 to A9 in the HRMS-Backend testing guide.

| File | Flow | Owner |
| --- | --- | --- |
| `auth/access.spec.ts` | A deactivated account loses access while signed in | Hong Thanbrathna |
| `employee/create-and-contract.spec.ts` | Create an employee, add and renew a contract | Khemrak Pasey |
| `attendance/day.spec.ts` | Check in, check out, HR correction, overtime approval | Hong Thanbrathna |
| `leave/request.spec.ts` | 5 days available, take 2, 3 remain | Hong Thanbrathna |
| `payroll/run.spec.ts` | Gross 980, net 885, finalize, open the payslip as the employee | Long Mengchheang |
| `recruitment/hire.spec.ts` | Public application to employee with checklist | Mom Sothireak |
| `lifecycle/exit.spec.ts` | Departure, equipment return, clearance | Mom Sothireak |
| `performance/review.spec.ts` | Wrong weights, both evaluations, finalize | Mom Sothireak |
| `training/certificate.spec.ts` | Apply, approve, certificate | Mom Sothireak |
| `promotion/transfer.spec.ts` | Approve and apply once | Khemrak Pasey |
| `benefit/allowance.spec.ts` | Enroll, link the allowance, second link refused | Long Mengchheang |
| `selfservice/documents.spec.ts` | Document request from submit to download | Vy Seoul |
| `report/export.spec.ts` | Filter and export; currencies stay separate | Mom Sothireak |

Run the main flows at 360 px and 1280 px. Go through each main form once with the keyboard only.
