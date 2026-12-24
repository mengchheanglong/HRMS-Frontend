# auth: accounts and sign-in

**Owner:** Hong Thanbrathna · **Requirements:** access rules XR-HRMS-01 to 05 · **Folder:** `src/app/features/auth`

**API contract:** [auth in HRMS-Backend](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/features/auth.md). It defines every endpoint, field, rule and error code used here.

`routes.ts` exports `AUTH_ROUTES`, `USER_ADMIN_ROUTES`.

## Screens

| Route | Page | Access | Purpose |
| --- | --- | --- | --- |
| `/login` | `LoginPage` | Signed out | Sign in |
| `/change-password` | `ChangePasswordPage` | Signed in | Change own or temporary password |
| `/access-ended` | `AccessEndedPage` | Employment not active | A neutral page with sign-out. It gives no status or reason |
| `/admin/users` | `UserListPage` | `user:manage` | Search accounts by name, status and role |
| `/admin/users/new` | `UserFormPage` | `user:manage` | Create an account |
| `/admin/users/:id` | `UserDetailPage` | `user:manage` | Edit, roles, reset, activate, deactivate |

## Components

| Component | Purpose |
| --- | --- |
| `UserForm` | Username, email, linked employee, roles |
| `RolePicker` | Roles with a readable list of what each allows |
| `TemporaryPasswordDialog` | Shows the password once, with Copy |

## Behaviour

- Login shows one message for every failure: "The username or password is incorrect, or the account is locked."
- After sign-in, go to the requested page if it is a path inside the app; otherwise to `/home`.
- With a temporary password, only the change password page is reachable.
- The temporary password dialog warns that it cannot be shown again, and clears the value when closed.
- The three add-on roles can be chosen only together with HR officer. Hide deactivate and role editing on one's own account.
- A person whose employment is not active sees one neutral page and can only sign out.
- The session ends after 30 minutes without activity. Polling for notices does not extend it.
- `core` owns the session and token handling. This feature owns only the pages.

## Tests

- Sign in, reload and stay signed in, sign out
- The role picker sends every selected role
- A revoked session goes to login
