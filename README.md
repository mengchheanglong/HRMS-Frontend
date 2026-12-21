# HRMS-Frontend

Web client for the KIT Human Resource Management System (HRMS): HR, employee, manager, payroll and administration workspaces, and a public careers page. AI-Assisted Capstone, Team 7 (Batch 13), based on SRS v0.4.

The REST API is in [HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend), which also holds the [API contract](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/README.md).

> **Status: planning.** This repository holds the agreed design. The Angular application is not scaffolded yet; the first job is the [foundation step](docs/feature-ownership.md#2-foundation-step). Commands marked *after foundation* do not work until it is merged.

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

## Local setup (after foundation)

```bash
git clone https://github.com/mengchheanglong/HRMS-Frontend.git
cd HRMS-Frontend
npm ci
npm start
```

Open `http://localhost:4200`. The development server forwards `/api` to the backend, so no CORS setup is needed.

## Common commands (after foundation)

| Command | Purpose |
| --- | --- |
| `npm start` | Development server |
| `npm test` | Unit tests |
| `npm run build` | Production build |
| `npm run e2e` | Playwright tests; needs the backend with demo data |

## Rules that matter most

1. Work only inside your own feature folder. See [Feature ownership](docs/feature-ownership.md).
2. The backend feature specification is the API contract. Do not invent fields.
3. Hiding a button is not security. The API decides; the interface only follows.
4. Money and decimals arrive as strings. Never calculate pay in the browser.
5. Use fictional data only. Never commit secrets; this repository is public.
