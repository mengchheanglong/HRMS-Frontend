# Feature ownership

Each owner builds a feature in both repositories. Feature names are the same as the backend modules. Backend tables, build order and milestones are in [module-ownership.md](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/module-ownership.md).

## 1. Owners

13 features are **required** by the detailed HRMS specification of December 2026 and come first. The others are **extras**: they stay in the application with the same owner, and grow after the required part is finished.

| Owner | Required | Extras | Shared responsibility |
| --- | --- | --- | --- |
| Long Mengchheang | `integration` (new), `report` | `benefit`, other reports, `payroll` (on hold) | Cross-module review |
| Vy Seoul | `selfservice`, `notification` | Announcements | `core/`, `shared/`, `layouts/`, routes, styles, build files |
| Khemrak Pasey | `employee`, `organization`, `employment` (new) | Academic profiles, `promotion` | |
| Hong Thanbrathna | `auth`, `administration`, `leave` | Leave calendar | Reviews guards and interceptors |
| Mom Sothireak | `attendance`, `contract`, `document` (new) | Overtime, `recruitment`, `lifecycle`, `performance`, `training` | |

Each owner has 15 to 18 required requirements; the count is in the [backend ownership document](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/module-ownership.md#1-owners).

Never remove an extra because the specification does not mention it. Ask the team first.

## 2. Foundation update

The first foundation brought the workspace, layouts, guards, interceptors, shared parts, routes and placeholders. This update brought the roles and features of the detailed specification. It needs the matching backend version.

- [x] `core/config/permissions.ts`: the codes of [security.md](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/security.md#4-permission-matrix). Rename the changed ones and keep those of the extras
- [x] `navigation.ts` and the route guards use the new codes; `document-request:manage` becomes `hr-request:manage`
- [x] Folders, routes and menu entries for `employment`, `document` and `integration`, and for `/team`, `/decisions` and `/reminders`
- [x] A neutral page for `EMPLOYMENT_NOT_ACTIVE`
- [x] Sign out after 30 minutes without activity; the notice count does not extend the session
- [x] Shared types: `takeoverReason` in `Decision`, TXT in the upload check, 5 MB
- [x] Browser tests sign in with the new demo accounts

## 3. Route map

"Own" means any user linked to an employee. Permission codes are in [security.md](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/security.md#4-permission-matrix).

| Prefix | Feature | Layout |
| --- | --- | --- |
| `/login`, `/change-password`, `/access-ended` | auth | Auth |
| `/careers` | recruitment | Public |
| `/home`, `/me/profile`, `/me/requests`, `/hr-requests`, `/team`, `/decisions` | selfservice | Workspace |
| `/me/attendance`, `/me/overtime`, `/attendance`, `/overtime`, `/work-schedules`, `/holidays` | attendance | Workspace |
| `/me/leave`, `/leave` | leave | Workspace |
| `/me/payslips`, `/payroll`, `/compensations` | payroll | Workspace |
| `/me/benefits`, `/benefits` | benefit | Workspace |
| `/me/training`, `/training` | training | Workspace |
| `/me/reviews`, `/performance` | performance | Workspace |
| `/me/tasks`, `/lifecycle` | lifecycle | Workspace |
| `/notifications`, `/announcements`, `/reminders` | notification | Workspace |
| `/employees`, `/subjects`, `/lecturer-qualifications` | employee | Workspace |
| `/organization` | organization | Workspace |
| `/appointments`, `/employees/:id/status` | employment | Workspace |
| `/me/documents`, `/documents`, `/employees/:id/documents` | document | Workspace |
| `/contracts` | contract | Workspace |
| `/promotions` | promotion | Workspace |
| `/recruitment` | recruitment | Workspace |
| `/reports` | report | Workspace |
| `/admin/users` | auth | Workspace |
| `/admin/settings`, `/admin/audit` | administration | Workspace |
| `/admin/integration` | integration | Workspace |

## 4. Conflict rules

| Situation | Rule |
| --- | --- |
| I need something from another feature | Do not import it. Link to its route, or ask Vy Seoul to move the part to `shared/` |
| I need a new shared component | First build it in your feature. Move it to `shared/` in a separate pull request when a second feature needs it |
| I need a new route prefix, menu entry or package | Separate small pull request, reviewed by Vy Seoul |
| `package-lock.json` conflicts | Take the version from `main`, then run `npm install` again. Do not merge it by hand |
| The endpoint is not ready | Use mock data that follows the backend feature file |
| The endpoint is missing a field | Pull request to the backend feature file first |

A tab that belongs to another feature, such as contracts on the employee page, is a link to that feature's list with the employee filter set. This keeps features independent.
