# attendance: schedules, attendance and overtime

**Owner:** Hong Thanbrathna · **SRS:** 3.5 (ATT-01 to ATT-07) · **Folder:** `src/app/features/attendance`

**API contract:** [attendance in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/attendance.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `ATTENDANCE_ME_ROUTES`, `OVERTIME_ME_ROUTES`, `ATTENDANCE_ROUTES`, `OVERTIME_ROUTES`, `SCHEDULE_ROUTES`, `HOLIDAY_ROUTES`.

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/me/attendance` | `MyAttendancePage` | Own | Check in and out, own history |
| `/me/overtime` | `MyOvertimePage` | Own | Request and follow overtime |
| `/attendance` | `AttendanceListPage` | `attendance:read:all`, `attendance:read:department` | Filter by date, department, status |
| `/attendance/:id` | `AttendanceDetailPage` | `attendance:read:all`, `attendance:read:department` | Day detail with corrections |
| `/overtime` | `OvertimeApprovalPage` | Signed in | Requests to decide, and history |
| `/work-schedules` | `WorkSchedulePage` | `schedule:manage` | Assign weekly schedules |
| `/holidays` | `HolidayPage` | `calendar:manage` | Holidays by year |

## Components

| Component | Purpose |
| --- | --- |
| `CheckInCard` | Today's schedule, state and one button |
| `CorrectionDialog` | Times and reason, with the original shown |
| `WeeklyScheduleEditor` | Seven rows with start and end |
| `OvertimeForm` | Date, times, calculated hours, reason |

## Behaviour

- The clock on the card starts from `serverTime`, not the device clock.
- The button is disabled while the request runs. `ALREADY_CHECKED_IN` reloads the card instead of showing a failure.
- Show late, early, missing checkout, absence, leave, holiday and unscheduled as different labels with text.
- The approval page opens on "Assigned to me, pending". `canDecide` controls the buttons. It is open to any signed-in user because an approver may not be a manager; others see an empty list.
- The hours shown in the form are a preview. The server decides.

## Tests

- ATT-02: a double click sends one check-in
- ATT-05: a correction needs a reason and shows old and new values
- ATT-06: the requester never sees Approve on their own request
