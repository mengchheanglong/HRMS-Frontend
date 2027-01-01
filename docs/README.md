# Frontend documentation

| Document | Contents |
| --- | --- |
| [architecture.md](architecture.md) | Structure, state, routing, shared parts |
| [feature-ownership.md](feature-ownership.md) | Who owns what, foundation update, route map, conflict rules |
| [api-integration.md](api-integration.md) | Auth flow, services, errors, dates, money, files, mock data |
| [ui-guidelines.md](ui-guidelines.md) | Layout, components, forms, accessibility, wording |
| [testing.md](testing.md) | Unit and end-to-end tests |
| [deployment.md](deployment.md) | Build, Docker, Nginx, CI/CD |

These live only in HRMS-Backend, so there is one copy of each: [API conventions](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/api-conventions.md), [API index](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/api-index.md), [permissions](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/security.md), [requirements](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/requirements.md), [decisions](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/decisions.md) and [development workflow](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/development-workflow.md).

## Feature specifications

Each file lists the screens, components and behaviour. The linked backend file defines the endpoints, fields, rules and error codes. Read both.

### Required

| Feature | Owner | Backend contract |
| --- | --- | --- |
| [auth](features/auth.md) | Hong Thanbrathna | [auth](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/auth.md) |
| [administration](features/administration.md) | Hong Thanbrathna | [administration](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/administration.md) |
| [employee](features/employee.md) | Khemrak Pasey | [employee](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/employee.md) |
| [organization](features/organization.md) | Khemrak Pasey | [organization](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/organization.md) |
| [employment](features/employment.md) | Khemrak Pasey | [employment](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/employment.md) |
| [contract](features/contract.md) | Mom Sothireak | [contract](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/contract.md) |
| [document](features/document.md) | Mom Sothireak | [document](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/document.md) |
| [attendance](features/attendance.md) | Mom Sothireak | [attendance](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/attendance.md) |
| [leave](features/leave.md) | Hong Thanbrathna | [leave](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/leave.md) |
| [selfservice](features/selfservice.md) | Vy Seoul | [selfservice](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/selfservice.md) |
| [notification](features/notification.md) | Vy Seoul | [notification](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/notification.md) |
| [report](features/report.md) | Long Mengchheang | [report](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/report.md) |
| [integration](features/integration.md) | Long Mengchheang | [integration](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/integration.md) |

### Extras (kept — 5 features)

Kept from the first scope (see [decision D27](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/decisions.md#decisions)) and built after the required part. Announcements, leave calendar, academic profiles, and overtime are described inside their required feature.

| Feature | Owner | Backend contract |
| --- | --- | --- |
| [lifecycle](features/lifecycle.md) | Mom Sothireak | [lifecycle](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/lifecycle.md) |

**Deferred / out of scope for this release (specs kept for reference only):** `benefit`, `report-extras`, `recruitment`, `training`, `promotion`, `performance`, and `payroll` (on hold).
