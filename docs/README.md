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

### Extras

Kept from the first scope and built after the required part. Overtime, academic profiles, the leave calendar, announcements and the other reports are described inside their required feature.

| Feature | Owner | Backend contract |
| --- | --- | --- |
| [recruitment](features/recruitment.md) | Mom Sothireak | [recruitment](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/recruitment.md) |
| [lifecycle](features/lifecycle.md) | Mom Sothireak | [lifecycle](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/lifecycle.md) |
| [performance](features/performance.md) | Mom Sothireak | [performance](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/performance.md) |
| [training](features/training.md) | Mom Sothireak | [training](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/training.md) |
| [promotion](features/promotion.md) | Khemrak Pasey | [promotion](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/promotion.md) |
| [benefit](features/benefit.md) | Long Mengchheang | [benefit](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/benefit.md) |
| [payroll](features/payroll.md) | Long Mengchheang | [payroll](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/payroll.md) |
