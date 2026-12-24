# Frontend testing

## 1. Levels

| Level | Tool | Covers |
| --- | --- | --- |
| Unit | Vitest | Services, stores, validators, pipes, guards, interceptors |
| Component | Vitest with Angular TestBed | Form validation, states, permission-dependent actions |
| End to end | Playwright, in `e2e/` | The flows below against the real backend with demo data |

Do not test Angular Material or take snapshots of whole pages.

## 2. Conventions

- Put the requirement ID in the test name: `it('FR-HRMS-10-04 shows the available days when the balance is too low')`.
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

The required flows prove E2E-01 to 04 of the [HRMS-Backend testing guide](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/testing.md#5-acceptance-flows). The flows of the extras are written when the extra is built.

### Required

| File | Flow | Owner |
| --- | --- | --- |
| `auth/access.spec.ts` | A deactivated account loses access while signed in | Hong Thanbrathna |
| `employee/register.spec.ts` | Draft, first appointment, supervisor | Khemrak Pasey |
| `employment/separate.spec.ts` | Preview, separation, access ends, open matters listed | Khemrak Pasey |
| `contract/successor.spec.ts` | Contract, file, successor | Mom Sothireak |
| `document/visibility.spec.ts` | Upload, new version, what the employee sees | Mom Sothireak |
| `attendance/day.spec.ts` | Check in, check out, correction request and approval | Mom Sothireak |
| `leave/request.spec.ts` | 5 days available, take 2, 3 remain; cancel, 5 again | Hong Thanbrathna |
| `selfservice/hr-requests.spec.ts` | HR request from submit to download | Vy Seoul |
| `selfservice/team.spec.ts` | An item moves to the new supervisor | Vy Seoul |
| `report/export.spec.ts` | Screen, source list and CSV agree | Long Mengchheang |

### Extras

| File | Flow | Owner |
| --- | --- | --- |
| `payroll/run.spec.ts` | Gross 980, net 885, finalize, open the payslip as the employee | Long Mengchheang |
| `recruitment/hire.spec.ts` | Public application to employee with checklist | Mom Sothireak |
| `lifecycle/exit.spec.ts` | Departure, equipment return, clearance | Mom Sothireak |
| `performance/review.spec.ts` | Wrong weights, both evaluations, finalize | Mom Sothireak |
| `training/certificate.spec.ts` | Apply, approve, certificate | Mom Sothireak |
| `promotion/transfer.spec.ts` | Approve and apply once | Khemrak Pasey |
| `benefit/allowance.spec.ts` | Enroll, link the allowance, second link refused | Long Mengchheang |

Run the main flows at 360 px and 1280 px. Go through each main form once with the keyboard only.
