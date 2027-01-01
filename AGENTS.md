# AGENTS.md: HRMS-Frontend

Instructions for AI coding agents and the people directing them. The nearest `AGENTS.md` applies. A direct instruction from the user wins over this file.

## Project

Angular 22 web client for the KIT HRMS. The backend is a **separate repository**, [HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend). Never merge the two, create more repositories, or add backend code here.

## Scope

- **Required:** the 13 features marked so in `docs/README.md`. They come first.
- **Extras (5 kept per D27):** announcements, leave calendar, academic profiles, overtime, and `lifecycle`. Keep existing extras working. Do not start a new extra before the required part is finished, unless the user asks.
- **Deferred / On hold:** `benefit`, `report-extras`, `recruitment`, `training`, `promotion`, `performance`, and `payroll` (and every screen that shows salary). Do not build these unless the user explicitly re-approves them.
- Never remove or replace an existing screen because a document does not mention it. Ask first.

## Before you write code

1. Ask which feature the user is working on if it is not clear. Do not guess.
2. Read `docs/features/<feature>.md` here for screens, and `docs/features/<feature>.md` in HRMS-Backend for endpoints, fields, rules and error codes. If you cannot reach that repository, ask for the file. Never invent an endpoint or a field.
3. Read `docs/architecture.md`, `docs/api-integration.md` and `docs/ui-guidelines.md`.
4. Inspect the existing code. If the feature already has an implementation, extend it. Do not rewrite or restructure without approval.
5. Look in `shared/` before creating a component. Reuse what is there.

## Boundaries

- Edit only `src/app/features/<feature>/`, its end-to-end tests and its feature file.
- Never import from another feature. Share through `shared/` or `core/`.
- `core/`, `shared/`, `layouts/`, `app.routes.ts`, `app.config.ts`, `styles.scss`, `angular.json` and `package.json` need a separate small pull request reviewed by the frontend architecture owner. Stop and tell the user when you need one.
- Do not add a dependency or a UI library outside the agreed stack without approval.
- Do not add fields for national ID, birth date, home address, family, bank, health, religion, salary or biometric data.
- Do not build SSO, device check-in, GPS, bank transfers or statutory tax calculation. The browser never calls AMS, LMS or the service API under `/hrms`.

## Feature layout

```
features/<feature>/
├── pages/         Routed components: load data, handle actions
├── components/    Presentational parts: inputs and outputs only
├── services/      API service and, if needed, a signal store
├── models/        Types that mirror the API
└── routes.ts      Route arrays for this feature
```

## Coding rules

- Standalone components with `ChangeDetectionStrategy.OnPush`. No NgModules.
- Use `input()`, `output()`, `model()`, `signal()`, `computed()` and `inject()`. Use `@if`, `@for` with `track`, and `@switch`.
- Signals hold state. RxJS handles HTTP and events. Do not add another state library.
- Do not nest subscriptions. Use `takeUntilDestroyed` or `toSignal`.
- Strict TypeScript. No `any`, no non-null assertion to silence an error.
- Only services call `HttpClient`. Components never build URLs.
- Typed, non-nullable reactive forms. No template-driven forms.
- Money, hours, days and scores are `string` in models. Show them with the shared pipes. Never convert money to `number` to calculate.
- Dates from the API are `YYYY-MM-DD` strings. Never pass them to `new Date()`, which can shift the day; use the shared date helpers.
- Styles go in the component's SCSS and use theme tokens. No hard-coded colours, `!important` or `::ng-deep`.
- User text is rendered as text. Never use `innerHTML` or bypass the sanitizer.

## Security rules

- Keep the access token in memory. Never write tokens or personal data to `localStorage`, `sessionStorage`, URLs or the console.
- Protect routes with `permissionGuard` and actions with `*hrmsCan`. Permission codes come from `core/config/permissions.ts`.
- When the API leaves out a field, leave out its label too. Never write that something is hidden.
- Download files through the API service as a blob, never with a plain link.

## Every screen must have

- Loading, empty, error and content states.
- Labels on every field, errors next to the field, and full keyboard use.
- A working layout at 360 px and at 1280 px.
- Confirmation before an action that cannot be undone.
- Server errors mapped by `error.code`, not by message.

## Tests required for a change

- Unit tests for logic in services, stores, validators and pipes.
- Component tests for form validation and permission-dependent actions.
- An end-to-end test when the change completes an acceptance flow in `docs/testing.md`.

Run `npm test` and `npm run build` before you report that work is complete. If they were not run or they failed, say so.

## Git

- Branch from `main`: `feature/<feature>-<short-name>`, `fix/...`, `docs/...`, `chore/...`.
- Conventional commits: `feat(leave): add request form`.
- One feature per pull request. Never push to `main` directly or force-push a shared branch.
- Commit or push only when the user asks.

## When the documents and the request disagree

Do not choose silently. Name the conflict and propose the change. A new field or endpoint starts with a pull request to the feature file in HRMS-Backend.
