# employee: staff records and academic profiles

**Owner:** Khemrak Pasey · **SRS:** 3.2 (EMP-01 to EMP-05, ACAD-01 to ACAD-04) · **Folder:** `src/app/features/employee`

**API contract:** [employee in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/employee.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `EMPLOYEE_ROUTES`, `SUBJECT_ROUTES`, `LECTURER_ROUTES`.

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/employees` | `EmployeeListPage` | `employee:read:all`, `employee:read:department` | Search and filter staff |
| `/employees/new` | `EmployeeFormPage` | `employee:write` | Create |
| `/employees/:id` | `EmployeeDetailPage` | `employee:read:all`, `employee:read:department` | Profile with tabs |
| `/employees/:id/edit` | `EmployeeFormPage` | `employee:write` | Edit |
| `/subjects` | `SubjectListPage` | `employee:write` | Maintain subjects |
| `/lecturer-qualifications` | `LecturerQualificationPage` | `employee:read:all`, `employee:read:department` | Filter by department, degree, rank, subject, expiry |

## Components

| Component | Purpose |
| --- | --- |
| `EmployeeForm` | Personal, work and emergency contact sections |
| `StatusChangeDialog` | Status, effective date, reason |
| `DocumentPanel` | List, upload, download, archive |
| `AcademicPanel` | Ranks, degrees, subjects, certifications |
| `AssignmentTimeline` | Reads `/employee-assignments` |

## Behaviour

- Tabs: Overview, Employment history, Documents (HR only), Academic. Contracts, leave and attendance are links to those lists, filtered to the employee.
- Changing the department clears the position and loads that department's positions.
- Managers see a shorter profile. Hide missing private fields instead of showing "Not set".
- Changing to a final status warns that the account will be blocked at once, and suggests recording a departure for planned exits.
- Certifications that expire within 60 days have an amber label; expired ones a red label.
- Khmer and Latin names appear together in the header.

## Tests

- EMP-01: required fields and a duplicate work email shown next to the field
- EMP-02: filters stay in the URL after reload
- EMP-03: a file that is too large is refused before upload
- A manager sees no edit, documents or private fields
