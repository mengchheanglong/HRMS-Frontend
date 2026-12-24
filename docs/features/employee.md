# employee: staff records

**Owner:** Khemrak Pasey · **Requirements:** HRMS01 (FR-HRMS-01-01 to 01-05) · **Folder:** `src/app/features/employee`

**API contract:** [employee in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/employee.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `EMPLOYEE_ROUTES`, `SUBJECT_ROUTES`, `LECTURER_ROUTES`.

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/employees` | `EmployeeListPage` | `employee:read:all` | Search and filter staff |
| `/employees/new` | `EmployeeFormPage` | `employee:write` | Create a draft |
| `/employees/:id` | `EmployeeDetailPage` | `employee:read:all` | Work profile, history and links |
| `/employees/:id/edit` | `EmployeeFormPage` | `employee:write` | Edit |

## Components

| Component | Purpose |
| --- | --- |
| `EmployeeForm` | Name, staff number, work email, scheduling flag |
| `DuplicateWarning` | Possible matches before saving |
| `PrivateProfilePanel` | Private contact and internal note |
| `HistoryTimeline` | Field, appointment, status and supervisor changes by date |

## Behaviour

- A new record is a draft. It becomes an employee when its first appointment is applied; the page says what is still missing.
- Before saving a new record, call the duplicate check and let HR open a match or continue.
- The private panel appears only with `employee:restricted`. Load it on request, because each view is audited.
- Appointments, contracts, documents, leave and attendance are links to those lists, filtered to the employee.
- HR staff cannot edit their own record. Say so instead of showing a form that fails.
- Do not ask for birth date, gender, address, family or national ID.

## Extra: academic profiles

Kept from the first scope. Build or extend it after the required part. Contract: [employee-academic](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/employee-academic.md).

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/subjects` | `SubjectListPage` | `employee:write` | Maintain subjects |
| `/lecturer-qualifications` | `LecturerQualificationPage` | `employee:read:all` | Filter by department, degree, rank, subject, expiry |

- The employee page gets an Academic tab with ranks, degrees, subjects and certifications.
- Certifications that expire within 60 days have an amber label; expired ones a red label.

## Tests

- FR-HRMS-01-01: required fields; a duplicate is shown before saving
- FR-HRMS-01-02: filters stay in the URL after reload
- The private panel is absent, not empty, without the permission
