# administration: settings and audit log

**Owner:** Hong Thanbrathna · **Requirements:** XR-HRMS-07 to 09 · **Folder:** `src/app/features/administration`

**API contract:** [administration in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/administration.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `SETTINGS_ROUTES`, `AUDIT_ROUTES`.

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/admin/settings` | `SettingsPage` | `setting:system`, `setting:hr` | Settings by category |
| `/admin/audit` | `AuditLogPage` | `audit:read:business`, `audit:read:technical` | Search the audit log |
| `/admin/audit/:id` | `AuditDetailPage` | Same | One event |

## Components

| Component | Purpose |
| --- | --- |
| `SettingRow` | Input that fits the value type |
| `ChangeTable` | Field, before, after |

## Behaviour

- Show only the categories the user may change. Save one setting at a time.
- Each setting says what it affects and that history does not change.
- HR sees business events, a technical operator sees technical events. Nobody sees both without both roles.
- The audit log has no edit or delete action.
- For restricted and contract fields, show the changed field names with "Values are not recorded here."
- The default period is the last 7 days, newest first.

## Tests

- HR sees HR settings only
- Filters by actor, action, record and date
