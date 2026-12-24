# document: employee documents

**Owner:** Mom Sothireak · **Requirements:** HRMS05 (FR-HRMS-05-01 to 05-04) · **Folder:** `src/app/features/document`

**API contract:** [document in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/document.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `DOCUMENT_ROUTES`, `DOCUMENT_ME_ROUTES`. This feature is new: the folder and routes come with the [foundation update](../feature-ownership.md#2-foundation-update).

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/employees/:id/documents` | `EmployeeDocumentsPage` | `document:manage` | Documents of one employee |
| `/documents/:id` | `DocumentDetailPage` | `document:manage` | Versions, class, visibility, withdraw |
| `/me/documents` | `MyDocumentsPage` | Own | Documents that HR made visible to me |

## Components

| Component | Purpose |
| --- | --- |
| `DocumentUploadDialog` | File, title, category, class, visibility |
| `VersionList` | Every version with date and author |

## Behaviour

- PDF, PNG, JPEG or TXT up to 5 MB. Check first in the browser; the server checks again.
- Say next to the upload field: "Use fictional files only."
- A restricted document cannot be made visible to the employee.
- A new version never replaces the old one. A withdrawn document stays in the list for HR.
- My documents never says that hidden documents exist.

## Tests

- FR-HRMS-05-01: a file that is too large is refused before upload
- FR-HRMS-05-02: a new version keeps the earlier one
- FR-HRMS-05-04: an employee sees only visible documents
