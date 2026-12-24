# training: training and development

**Owner:** Mom Sothireak · **SRS:** 3.11 (TRN-01 to TRN-04) · **Folder:** `src/app/features/training`

**API contract:** [training in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/training.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `TRAINING_ROUTES`, `TRAINING_ME_ROUTES`.

> **Extra, kept from the first scope** (HRMS16, optional). The required features come first; see [the plan](../feature-ownership.md#1-owners).

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/training` | `ProgramCatalogPage` | Signed in | Open programs and applying |
| `/training/:id` | `ProgramDetailPage` | Signed in | Detail; HR also sees participants |
| `/training/manage/programs` | `ProgramManagePage` | `training:manage` | All programs, including drafts |
| `/training/manage/participants` | `ParticipationPage` | `training:manage` | Filter and decide |
| `/training/manage/activities` | `ActivityPage` | `training:manage` | Assign development activities |
| `/me/training` | `MyTrainingPage` | Own | History, certificates, activities |

## Components

| Component | Purpose |
| --- | --- |
| `ProgramForm` | Dates, deadline, capacity |
| `ParticipantTable` | Decide, record results, upload certificates |
| `ApplyButton` | Follows `canApply` and my status |

## Behaviour

- Register `/training/manage` before `/training/:id` in the route array.
- Show places left. A full program can still be applied for, with the note "You will be on the waiting list."
- `PROGRAM_FULL` at approval reloads the participant list.
- The certificate action appears only for completed participants.

## Tests

- TRN-02: apply, withdraw and apply again
- TRN-03: an employee downloads their certificate
