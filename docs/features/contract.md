# contract: employment contracts

**Owner:** Khemrak Pasey · **Requirements:** HRMS04 (FR-HRMS-04-01 to 04-04) · **Folder:** `src/app/features/contract`

**API contract:** [contract in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/contract.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `CONTRACT_ROUTES`.

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/contracts` | `ContractListPage` | `contract:manage` | List with state and end date filters |
| `/contracts/new` | `ContractFormPage` | `contract:manage` | Record a draft, or a successor |
| `/contracts/expiring` | `ExpiringContractsPage` | `contract:manage` | Ending soon or expired, nearest first |
| `/contracts/:id` | `ContractDetailPage` | `contract:manage` | Terms, file, chain of contracts |

## Components

| Component | Purpose |
| --- | --- |
| `ContractForm` | End date becomes required by type |
| `SuccessorDialog` | Renew or replace: starts from the day after the current end |
| `ContractChain` | Previous and next contracts |

## Behaviour

- Actions follow the state: edit, confirm and discard for drafts; renew, replace, renewal status and end for current ones.
- An overlap error names the other contract and links to it.
- The file needs `document:restricted` as well. Without it, leave the file section out.
- Never show salary here.
- Only HR officers with the contract role see contracts. Employees and supervisors never do.

## Tests

- FR-HRMS-04-02: a successor keeps the earlier contract visible
- FR-HRMS-04-01: an end date before the start date is refused in the form
- FR-HRMS-04-03: the expiring list shows the days left
