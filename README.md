# HRMS-Frontend

Web client for the KIT Human Resource Management System (HRMS): employee, supervisor, HR, leadership and technical workspaces. AI-Assisted Capstone, Team 7 (Batch 13).

Thirteen features are required by the detailed HRMS specification of December 2026. Features from the first scope, such as announcements, overtime, recruitment and training, are kept as extras. See [Feature ownership](docs/feature-ownership.md).

The REST API is in [HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend), which also holds the [API contract](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/README.md).

> **Status: foundation.** Sign-in, navigation, route guards and the shared components work. So do Home, My profile, HR requests and notifications, with mock data until their endpoints exist. The other feature pages are placeholders, to be built by their owners.

## Stack

| Concern | Technology |
| --- | --- |
| Framework and language | Angular 22 standalone components, TypeScript |
| UI | Angular Material, SCSS |
| Forms | Angular Reactive Forms |
| API and async | Angular HttpClient, RxJS |
| State | Angular Signals |
| Navigation | Angular Router with guards |
| Charts | Apache ECharts |
| Tests | Vitest, Playwright |
| Delivery | Docker, Nginx, GitHub Actions |

## Start here

| You want to | Read |
| --- | --- |
| Know what you own | [Feature ownership](docs/feature-ownership.md) |
| Build your feature | Your file in [docs/features](docs/README.md#feature-specifications) |
| Understand the structure | [Architecture](docs/architecture.md) |
| Call the API | [API integration](docs/api-integration.md) and the [API index](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/api-index.md) |
| Design a screen | [UI guidelines](docs/ui-guidelines.md) |
| Write tests | [Testing](docs/testing.md) |
| Open a pull request | [Development workflow](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/development-workflow.md) |
| Use an AI coding agent | [AGENTS.md](AGENTS.md) |

## Prerequisites

- Node.js 22.22.3 or newer in version 22, 24.15 or newer in version 24, or 26 and newer (required by Angular 22; check with `node -v`)
- npm, Git
- The backend running on `http://localhost:8080`, or mock data

## Local setup

```bash
git clone https://github.com/mengchheanglong/HRMS-Frontend.git
cd HRMS-Frontend
npm ci
npm start
```

Open `http://localhost:4200`. The development server forwards `/api` to the backend, so no CORS setup is needed. Sign in with a demo account from the [backend README](https://github.com/mengchheanglong/HRMS-Backend#local-setup).

## Common commands

| Command | Purpose |
| --- | --- |
| `npm start` | Development server |
| `npm test` | Unit tests |
| `npm run build` | Production build |
| `npm run format` | Format the code; CI checks it |
| `npm run e2e` | Playwright tests; needs the backend with demo data and `DEMO_PASSWORD` set to its value. Run `npx playwright install chromium` once |

## Rules that matter most

1. Work only inside your own feature folder. See [Feature ownership](docs/feature-ownership.md).
2. The backend feature specification is the API contract. Do not invent fields.
3. Hiding a button is not security. The API decides; the interface only follows.
4. Leave quantities and other decimals arrive as strings. The server calculates every total.
5. Use fictional data only. Never commit secrets; this repository is public.
