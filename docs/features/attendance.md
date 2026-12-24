# attendance: schedules and attendance

**Owner:** Hong Thanbrathna · **Requirements:** HRMS08 and HRMS09 (FR-HRMS-08-01 to 08-04, 09-01 to 09-06) · **Folder:** `src/app/features/attendance`

**API contract:** [attendance in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/attendance.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `ATTENDANCE_ME_ROUTES`, `OVERTIME_ME_ROUTES`, `ATTENDANCE_ROUTES`, `OVERTIME_ROUTES`, `SCHEDULE_ROUTES`, `HOLIDAY_ROUTES`.

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/me/attendance` | `MyAttendancePage` | Own | Check in and out, own days, correction requests |
| `/attendance` | `AttendanceListPage` | `attendance:read:all`, `attendance:read:team` | Filter by date, department, status |
| `/attendance/:employeeId/:date` | `AttendanceDetailPage` | `attendance:read:all`, `attendance:read:team` | One day with original events and corrections |
| `/attendance/corrections` | `CorrectionQueuePage` | `attendance:correct`, `attendance:read:team` | Requests to decide |
| `/work-schedules` | `WorkSchedulePage` | `schedule:manage` | Work patterns, assignments and exceptions |
| `/holidays` | `HolidayPage` | `calendar:manage` | Non-working dates by year |

## Components

| Component | Purpose |
| --- | --- |
| `CheckInCard` | Today's schedule, state and one button |
| `CorrectionForm` | Times and reason, with the original shown |
| `WorkPatternEditor` | Seven rows with intervals |
| `DayStatus` | Label with text for each status |

## Behaviour

- The clock on the card starts from the server time, not the device clock.
- The button is disabled while the request runs. An "already checked in" answer reloads the card instead of showing a failure.
- Show each day status as a label with text, never by colour alone.
- A correction keeps the original events visible next to the corrected times.
- `canDecide` controls the decision buttons.
- Never call time outside the schedule overtime.

## Extra: overtime

Kept from the first scope. Build or extend it after the required part. Contract: [attendance-overtime](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/attendance-overtime.md).

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/me/overtime` | `MyOvertimePage` | Own | Request and follow overtime |
| `/overtime` | `OvertimeApprovalPage` | Signed in | Requests to decide, and history |

- The hours shown in the form are a preview. The server decides.
- The schedule page also gets the action that assigns one pattern to several employees.

## Tests

- FR-HRMS-09-01: a double click sends one check-in
- FR-HRMS-09-04: a correction needs a reason and shows old and new values
- The requester never sees Approve on their own correction
