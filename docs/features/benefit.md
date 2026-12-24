# benefit: benefits and enrollment

**Owner:** Long Mengchheang · **SRS:** 3.13 (BEN-01 to BEN-04) · **Folder:** `src/app/features/benefit`

**API contract:** [benefit in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/benefit.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `BENEFIT_ROUTES`, `BENEFIT_ME_ROUTES`.

> **Extra, kept from the first scope** (HRMS18, later phase). The required features come first; see [the plan](../feature-ownership.md#1-owners).

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/benefits` | `EnrollmentListPage` | `benefit:read` | Enrollments by type, department and status |
| `/benefits/enroll` | `EnrollmentFormPage` | `benefit:manage` | Enroll an employee |
| `/benefits/types` | `BenefitTypePage` | `benefit:read` | Types and eligibility |
| `/benefits/enrollments/:id` | `EnrollmentDetailPage` | `benefit:read` | Detail, revise, end, cancel |
| `/me/benefits` | `MyBenefitsPage` | Own | Own benefits |

## Components

| Component | Purpose |
| --- | --- |
| `EnrollmentForm` | Provider fields appear for insurance |
| `EligibilityNotice` | Why an employee is not eligible, with override reason |

## Behaviour

- Payroll officers have read access, with a "Link allowance" action that opens the employee's compensation.
- When an `ALLOWANCE` enrollment ends, tell HR that the payroll officer must also end the linked allowance.
- HR never sees an amount.

## Tests

- BEN-01: an ineligible employee needs an override reason
- BEN-02: revising shows both records in the history
- BEN-03: an employee does not see HR notes
