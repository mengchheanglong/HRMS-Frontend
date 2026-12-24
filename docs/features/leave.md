# leave: balances, requests and approvals

**Owner:** Hong Thanbrathna · **Requirements:** HRMS10 (FR-HRMS-10-01 to 10-08) · **Folder:** `src/app/features/leave`

**API contract:** [leave in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/leave.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `LEAVE_ME_ROUTES`, `LEAVE_ROUTES`.

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/me/leave` | `MyLeavePage` | Own | Balances, entries and requests |
| `/me/leave/new` | `LeaveRequestFormPage` | Own | Request leave |
| `/me/leave/:id` | `MyLeaveDetailPage` | Own | Status, withdraw, ask for cancellation |
| `/leave/approvals` | `LeaveApprovalPage` | Signed in | Requests and cancellations to decide |
| `/leave/requests` | `LeaveRequestListPage` | `leave:read:all`, `leave:read:team` | All requests in scope |
| `/leave/requests/:id` | `LeaveRequestDetailPage` | `leave:read:all`, `leave:read:team` | Facts and decision |
| `/leave/balances` | `LeaveBalancePage` | `leave:read:all` | Balances, entries, openings, adjustments |
| `/leave/types` | `LeaveTypePage` | `leave-type:manage` | Configure types |

## Components

| Component | Purpose |
| --- | --- |
| `LeaveBalanceCard` | Balance, and what is requested but not decided |
| `LeaveRequestForm` | Type, dates, half days, reason |
| `LeavePreview` | Counted days and balance after approval |
| `LedgerTable` | Every entry with its reason |

## Behaviour

- When the dates or type change, wait 400 ms and call the preview. Cancel the earlier call.
- The preview shows which days count and which do not.
- A pending request does not reduce the balance. Show it as "requested" next to the balance.
- Approving sends the version and quantity shown on screen. If the server answers that they changed, load the request again and let the person decide again.
- Approved leave is never deleted. Before it starts the employee can ask to cancel; afterwards only HR can.
- A supervisor never sees a confidential type, or a hint that one exists. A private reason appears only when the server sends it.
- Every page that names a type says "Demonstration policy, not an official entitlement."

## Extra: leave calendar

Kept from the first scope. Build or extend it after the required part. Contract: [leave-calendar](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/leave-calendar.md).

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/leave/calendar` | `LeaveCalendarPage` | `leave:read:all`, `leave:read:team` | Who is away |

- A month grid, or a list on small screens. It never shows a type or reason.

## Tests

- FR-HRMS-10-03: the preview excludes a day off
- FR-HRMS-10-04: a low balance shows what is available
- FR-HRMS-10-05: approving a changed request asks again
- FR-HRMS-10-07: a cancellation shows the restored days
