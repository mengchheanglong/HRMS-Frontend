# contract: employment contracts

**Owner:** Khemrak Pasey · **SRS:** 3.4 (CON-01 to CON-05) · **Folder:** `src/app/features/contract`

**API contract:** [contract in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/contract.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `CONTRACT_ROUTES`.

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/contracts` | `ContractListPage` | `contract:read:all` | List with status, type and end date filters |
| `/contracts/new` | `ContractFormPage` | `contract:write` | Create |
| `/contracts/expiring` | `ExpiringContractsPage` | `contract:read:all` | Ending soon, nearest first |
| `/contracts/:id` | `ContractDetailPage` | `contract:read:all` | Terms, file, chain of contracts |

## Components

| Component | Purpose |
| --- | --- |
| `ContractForm` | End date becomes required by type |
| `RenewContractDialog` | Starts from the day after the current end |
| `ReplaceContractDialog` | New terms and reason |
| `ContractChain` | Previous and next contracts |

## Behaviour

- Actions follow the status: edit and cancel for upcoming; renew, replace and end for active; renew for expired.
- `CONTRACT_OVERLAP` names the other contract and links to it.
- Payroll officers see a read-only page without terms or file.
- Never show salary here. HR has no access to it.

## Tests

- CON-03: renewal keeps the earlier contract visible
- CON-04: an end date before the start date is refused in the form
- CON-05: the expiring list shows the days left
