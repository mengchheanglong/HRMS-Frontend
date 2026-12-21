# leave: balances, requests and approvals

**Owner:** Hong Thanbrathna · **SRS:** 3.6 (LV-01 to LV-07) · **Folder:** `src/app/features/leave`

**API contract:** [leave in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/leave.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `LEAVE_ME_ROUTES`, `LEAVE_ROUTES`.

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/me/leave` | `MyLeavePage` | Own | Balances and requests |
| `/me/leave/new` | `LeaveRequestFormPage` | Own | Request leave |
| `/me/leave/:id` | `MyLeaveDetailPage` | Own | Status and cancel |
| `/leave/approvals` | `LeaveApprovalPage` | Signed in | Requests to decide |
| `/leave/requests` | `LeaveRequestListPage` | `leave:read:all`, `leave:read:department` | All requests in scope |
| `/leave/requests/:id` | `LeaveRequestDetailPage` | Signed in | Facts, attachment, decision |
| `/leave/calendar` | `LeaveCalendarPage` | `leave:read:all`, `leave:read:department` | Department calendar |
| `/leave/balances` | `LeaveBalancePage` | `leave:read:all` | Balances, grant, adjust |
| `/leave/types` | `LeaveTypePage` | `leave-type:manage` | Configure types |

## Components

| Component | Purpose |
| --- | --- |
| `LeaveBalanceCard` | Entitled, reserved, used, available |
| `LeaveRequestForm` | Type, dates, day part, reason, attachment |
| `LeavePreview` | Counted days and balance after the request |
| `LeaveCalendar` | Month grid; list on small screens |

## Behaviour

- When the dates or type change, wait 400 ms and call `/me/leave-requests/preview`. Cancel the earlier call.
- The preview shows which days count and which are holidays or days off.
- Half-day choices appear only when the start and end dates are equal.
- The approval view shows the balance after approval and others in the department who are away.
- HR can cancel approved leave only before it starts, with a reason.
- The calendar never shows a leave type or reason.

## Tests

- LV-03: the preview excludes a holiday
- LV-04: a low balance shows the available days
- LV-05: rejecting needs a reason
- LV-06: after approval, the balance card shows 3 of 5 days
