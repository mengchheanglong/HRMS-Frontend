# UI guidelines

Owner: Vy Seoul. These rules implement NFR-07 and keep all features looking like one product.

## 1. Layout

| Width | Behaviour |
| --- | --- |
| Under 600 px | Navigation in a drawer, tables shown as cards, one-column forms, main action full width |
| 600 to 1023 px | Navigation in a drawer, one or two columns |
| 1024 px and wider | Fixed side navigation, tables, two-column forms |

Menu groups: My workspace, Approvals, People, Time and leave, Pay, Hiring, Growth, Reports, Administration. A user sees only groups that contain something they may open. Employees start at My workspace.

## 2. Page patterns

| Pattern | Use |
| --- | --- |
| List | Header with one main action, filters, table, paging |
| Detail | Header with status and actions, summary, sections or tabs |
| Form | A page when there are more than about 6 fields; otherwise a dialog |
| Approval | A list filtered to "Assigned to me", with the facts needed to decide and Approve and Reject |

Every page has four states: loading (skeleton), empty (what belongs here and the next step), error (reason and Retry) and content.

## 3. Theme

- Use Angular Material components and one theme in `styles.scss`. Colours, spacing and type come from tokens.
- The main colour is KIT green (`#14532d`). Content sits on white cards with a thin border, on a soft grey page.
- Status colours: green for approved, active or paid; amber for pending or due soon; red for rejected, overdue or failed; grey for draft, ended or cancelled. Always show the text too.
- Numbers in tables align right and use tabular figures.
- The font stack must include a Khmer font so names display correctly. Do not cut Khmer text in the middle; allow it to wrap.

## 4. Forms

- A visible label on every field. A placeholder is not a label.
- Mark required fields and say so at the top of the form.
- Show an error after the field loses focus or on submit, next to the field.
- Do not disable Submit because the form is invalid. On submit, show the errors and move focus to the first one.
- Disable the button and show progress while saving, so nothing is sent twice.
- Warn before leaving a form with unsaved changes.

## 5. Actions

- Name the result on the button: "Approve leave", not "OK".
- Confirm what cannot be undone, and state the effect: "Finalize January 2027 for 42 employees? Amounts cannot be edited afterwards."
- Rejecting, cancelling and correcting ask for a reason.
- After success, show a short message and the updated record.

## 6. Accessibility

- Everything works with a keyboard, with visible focus and a logical order.
- Dialogs keep focus inside, close with Escape and return focus to the button that opened them.
- Text contrast is at least 4.5 to 1.
- Icon-only buttons have an accessible name.
- Messages and loading changes are announced through a live region.
- Every chart has a table or text summary.

## 7. Wording

English only in this release. Use short, plain sentences and the same words everywhere: "Sign in", "Check in", "Leave", "Payslip", "Department". An error says what happened and what to do next.

| Item | Format |
| --- | --- |
| Date | 15 Jan 2027 |
| Date and time | 15 Jan 2027, 08:30 |
| Money | USD 1,250.00 and KHR 5,000,000 |
| Missing value | An em dash with the hidden text "Not set" |

## 8. Privacy on screen

- Never show salary in a list, a notification or a page title outside the payroll screens.
- The leave calendar shows "On leave", never the type or reason.
- Payroll pages state: "Illustrative calculation. Not certified payroll compliance software."
- Leave out what a person may not see. Never write "hidden" or "restricted" next to an employee's record.
- Leave screens state: "Demonstration policy, not an official entitlement."
