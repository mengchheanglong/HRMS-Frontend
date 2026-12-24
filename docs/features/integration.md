# integration: service status

**Owner:** Long Mengchheang · **Requirements:** IR-HRMS-11 · **Folder:** `src/app/features/integration`

**API contract:** [integration in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/integration.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `INTEGRATION_ROUTES`. This feature is new. The service API itself has no screen.

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/admin/integration` | `IntegrationStatusPage` | `integration:read` | Last successful read and request counts per consumer |
| `/admin/integration/log` | `AccessLogPage` | `integration:read:log` | Search the access log |

## Components

| Component | Purpose |
| --- | --- |
| `ConsumerCard` | AMS or LMS, last read, failures |

## Behaviour

- Read-only. The browser never calls the service API under `/hrms` and never holds its credentials.
- A consumer that never read shows "No request yet", not an error.

## Tests

- IR-HRMS-11: the page shows both consumers and no secret
