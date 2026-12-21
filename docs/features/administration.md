# administration: settings and audit log

**Owner:** Hong Thanbrathna · **SRS:** 3.17 (ADM-01 to ADM-04) · **Folder:** `src/app/features/administration`

**API contract:** [administration in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/administration.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `SETTINGS_ROUTES`, `AUDIT_ROUTES`.

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/admin/settings` | `SettingsPage` | `setting:system`, `setting:hr`, `setting:payroll` | Settings by category |
| `/admin/audit` | `AuditLogPage` | `audit:read` | Search the audit log |
| `/admin/audit/:id` | `AuditDetailPage` | `audit:read` | One event with before and after |

## Components

| Component | Purpose |
| --- | --- |
| `SettingRow` | Input that fits the value type |
| `ChangeTable` | Field, before, after |

## Behaviour

- Show only the categories the user may change. Save one setting at a time.
- Each setting says what it affects and that history does not change.
- The audit log has no edit or delete action.
- For compensation and payroll events, show the changed field names with "Amounts are not recorded here."
- The default period is the last 7 days, newest first.

## Tests

- ADM-01: HR sees HR settings only
- ADM-03: filters by actor, action, record and date
