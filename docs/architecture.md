# Frontend architecture

## 1. Structure

```
HRMS-Frontend/
├── src/
│   ├── app/
│   │   ├── core/                     One instance, used by the whole app
│   │   │   ├── services/             AuthService, SessionStore, NotificationCountStore, FileDownloadService, LookupService
│   │   │   ├── guards/               authGuard, guestGuard, permissionGuard, employeeGuard, unsavedChangesGuard
│   │   │   ├── interceptors/         authInterceptor, errorInterceptor
│   │   │   └── config/               permissions.ts, navigation.ts, api.ts
│   │   ├── shared/                   Reusable, knows no feature
│   │   │   ├── components/
│   │   │   ├── directives/
│   │   │   ├── pipes/
│   │   │   ├── models/
│   │   │   └── utils/                Dates, form errors, HTTP parameters
│   │   ├── layouts/                  WorkspaceLayout, AuthLayout, PublicLayout
│   │   ├── features/                 One folder per feature, same names as the backend modules
│   │   ├── app.config.ts
│   │   └── app.routes.ts
│   ├── assets/
│   ├── environments/
│   └── styles.scss
├── e2e/
├── docs/
├── .github/workflows/
├── angular.json
├── package.json
├── Dockerfile
├── nginx.conf
├── AGENTS.md
└── README.md
```

A feature starts with `routes.ts` and `mocks/` only. Add the other folders when you need them.

## 2. Version baseline

Latest stable releases checked on 21 December 2026.

| Package | Baseline |
| --- | --- |
| Angular and Angular Material | 22.3.x |
| TypeScript | 6.0.x, the range that the Angular 22.3 build tools accept |
| Node.js | `^22.22.3`, `^24.15.0` or `>=26` |
| Vitest | 5.x, supported by `@angular/build` 22.3 |
| Apache ECharts | 6.x |
| Playwright | 1.66.x |

Commit `package-lock.json` and install with `npm ci`.

## 3. Dependency rules

```mermaid
flowchart TD
  F[features/*] --> S[shared]
  F --> C[core]
  L[layouts] --> S
  L --> C
  S -.->|session, lookups and downloads only| C
  C -.->|types and helpers only| S
```

- A feature never imports another feature.
- `shared` never imports a feature. It uses `core` only for `*hrmsCan`, which reads `SessionStore`, for the lookup services behind the pickers, and for `FileDownloadService` behind the CSV export button.
- `core` uses only `shared/models` and `shared/utils`, never a shared component.
- Every feature is lazy loaded, so a public visitor does not download HR screens.

## 4. Inside a feature

| Folder | Holds | Example |
| --- | --- | --- |
| `pages/` | Routed components that load data and handle actions | `leave-request-list.page.ts` |
| `components/` | Parts that take inputs and emit outputs, with no API calls | `leave-balance-card.component.ts` |
| `services/` | `<feature>.api.ts` for HTTP and, when needed, `<feature>.store.ts` | `leave.api.ts` |
| `models/` | Types that mirror the API, with the same names as the backend DTOs | `leave.model.ts` |
| `mocks/` | Development answers for endpoints that are not ready | `LEAVE_MOCKS` |
| `routes.ts` | Exported route arrays | `LEAVE_ROUTES`, `LEAVE_ME_ROUTES` |

Tests sit next to the file they test, as `*.spec.ts`. Class names are `LeaveRequestListPage`, `LeaveBalanceCardComponent` and `LeaveApi`. Selectors start with `hrms-`.

## 5. State

| State | Where |
| --- | --- |
| Signed-in user, roles, permissions | `SessionStore` in `core` |
| Unread notification count | `NotificationCountStore` in `core` |
| List filters, page and sort | URL query parameters, through `hrms-filter-bar` and `injectListQuery()`, so reload and back work. Never put personal data there |
| Data of one page | Signals in the page |
| Data shared by several pages of a feature | A store in the feature, provided in its routes |
| Form values | Reactive form |

A store exposes read-only signals and methods. Server data is loaded again after a change; do not keep a second copy in sync by hand.

## 6. Routing

- `app.routes.ts` registers all route prefixes once, in the foundation step. Afterwards each owner edits only their own `routes.ts`.
- `core/config/navigation.ts` also lists every menu entry from the start, each with its permission. The menu shows only what the user may open.
- `authGuard` protects the workspace, `permissionGuard(Permissions.X, ...)` requires any one of its codes, and `employeeGuard` protects `/me`. The exception is `/me/tasks`, because a task can be assigned to an account without an employee.
- An unknown path shows "Page not found". A missing permission shows "You do not have access".

The route map is in [feature-ownership.md](feature-ownership.md#3-route-map).

## 7. Shared parts

Built in the foundation step. Ask Vy Seoul before creating something similar.

| Part | Purpose |
| --- | --- |
| `hrms-page-header` | Title, breadcrumbs, main action |
| `hrms-data-table` | Server paging and sorting, loading, empty and error states; cards on small screens |
| `hrms-filter-bar` | Filters kept in the URL, except search text, which can hold a name |
| `injectListQuery()` | Page, size and sort of a list, kept in the URL. Connect it to `hrms-data-table` |
| `hrms-value` | A value, or a dash that screen readers announce as "Not set" |
| `hrms-status-chip` | One look for every status, with text as well as colour |
| `hrms-form-field-errors` | Client and server field errors |
| `hrms-employee-picker` | Search with `/employees/lookup` |
| `hrms-department-select`, `hrms-position-select` | From `organization` |
| `hrms-date-range` | Start and end with validation |
| `hrms-file-upload` | Type and size check, progress |
| `Dialogs.confirm()`, `Dialogs.askReason()` | Confirmation, and decision with a reason |
| `hrms-empty-state`, `hrms-error-state` | Standard messages with retry |
| `hrms-chart` | ECharts wrapper: resize, theme, text alternative |
| `hrms-csv-export-button` | Export with the current filters |
| `*hrmsCan` | Shows content when the user has a permission |
| `hrmsMoney`, `hrmsDate`, `hrmsDateTime`, `hrmsDays` | Display pipes |

`hrms-employee-picker`, `hrms-department-select` and `hrms-position-select` call the API through small lookup services in `core/services`, because several features need them.
