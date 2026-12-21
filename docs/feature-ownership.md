# Feature ownership

Each owner builds a feature in both repositories. Feature names are the same as the backend modules. Backend tables, build order and milestones are in [module-ownership.md](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/module-ownership.md).

## 1. Owners

| Owner | Features | Shared responsibility |
| --- | --- | --- |
| Long Mengchheang | `payroll`, `benefit` | Cross-module review |
| Vy Seoul | `selfservice`, `notification` | `core/`, `shared/`, `layouts/`, routes, styles, build files |
| Khemrak Pasey | `employee`, `organization`, `contract`, `promotion` | |
| Hong Thanbrathna | `auth`, `attendance`, `leave`, `administration` | Reviews guards and interceptors |
| Mom Sothireak | `recruitment`, `lifecycle`, `performance`, `training`, `report` | |

## 2. Foundation step

Owner: Vy Seoul. One small pull request, merged before feature work starts. It creates every file that would otherwise cause conflicts.

- [ ] Angular workspace with routing, SCSS, strict mode, Angular Material theme, ECharts, Vitest and Playwright
- [ ] `core/`: session, guards, interceptors, and all permission codes from [security.md](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/security.md#4-permission-matrix)
- [ ] `shared/`: the parts listed in [architecture.md](architecture.md#7-shared-parts)
- [ ] The three layouts, with responsive navigation
- [ ] `app.routes.ts` with every prefix in section 3, and a `routes.ts` with a placeholder page in all 17 features
- [ ] `navigation.ts` with every menu entry
- [ ] Development proxy, mock data switch, `Dockerfile`, `nginx.conf`, CI workflow

## 3. Route map

"Own" means any user linked to an employee. Permission codes are in [security.md](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/security.md#4-permission-matrix).

| Prefix | Feature | Layout |
| --- | --- | --- |
| `/login`, `/change-password` | auth | Auth |
| `/careers` | recruitment | Public |
| `/home`, `/me/profile`, `/me/documents`, `/document-requests` | selfservice | Workspace |
| `/me/attendance`, `/me/overtime`, `/attendance`, `/overtime`, `/work-schedules`, `/holidays` | attendance | Workspace |
| `/me/leave`, `/leave` | leave | Workspace |
| `/me/payslips`, `/payroll`, `/compensations` | payroll | Workspace |
| `/me/benefits`, `/benefits` | benefit | Workspace |
| `/me/training`, `/training` | training | Workspace |
| `/me/reviews`, `/performance` | performance | Workspace |
| `/me/tasks`, `/lifecycle` | lifecycle | Workspace |
| `/notifications`, `/announcements` | notification | Workspace |
| `/employees`, `/subjects`, `/lecturer-qualifications` | employee | Workspace |
| `/organization` | organization | Workspace |
| `/contracts` | contract | Workspace |
| `/promotions` | promotion | Workspace |
| `/recruitment` | recruitment | Workspace |
| `/reports` | report | Workspace |
| `/admin/users` | auth | Workspace |
| `/admin/settings`, `/admin/audit` | administration | Workspace |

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
