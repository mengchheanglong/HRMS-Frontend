# API integration

The contract is in HRMS-Backend: [conventions](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/api-conventions.md), [index](https://github.com/mengchheanglong/HRMS-Backend/blob/main/docs/api-index.md) and one file per feature.

## 1. Base URL

The client always calls the relative path `/api/v1`. In development the Angular proxy forwards it to `http://localhost:8080`; when deployed, Nginx forwards it to the API. There is no API address to configure per environment.

## 2. Sign-in flow

1. `POST /auth/login` returns an access token and sets the refresh cookie, which JavaScript cannot read.
2. `SessionStore` keeps the access token in memory, then loads `GET /auth/me`.
3. If `mustChangePassword` is true, every route leads to `/change-password`. If `employmentActive` is false, or a request fails with `EMPLOYMENT_NOT_ACTIVE`, every route leads to `/access-ended`.
4. When the app starts, it calls `POST /auth/refresh` once. If it succeeds the user stays signed in; if it fails they see the login page.
5. Sign-out calls `POST /auth/logout`, clears the stores and goes to `/login`.

`authInterceptor` adds the token to `/api/v1` requests, except login, refresh and `/public`. On `401 UNAUTHENTICATED` it refreshes once and repeats the request. Requests that fail at the same time share one refresh. On `SESSION_REVOKED`, or when the refresh fails, it clears the session and goes to login with a safe return path that must start with a single `/`.

## 3. Shared types

```ts
// shared/models/api.model.ts
export interface ApiResponse<T> { data: T; }
export interface PageMeta { page: number; size: number; totalElements: number; totalPages: number; }
export interface PagedResponse<T> { data: T[]; meta: PageMeta; }
export interface FieldError { field: string | null; code: string; message: string; }
export class ApiError extends Error {
  status: number; code: string; fieldErrors: FieldError[]; requestId: string | null;
}
export interface Money { amount: string; currency: 'USD' | 'KHR'; }
```

## 4. API service pattern

```ts
@Injectable({ providedIn: 'root' })
export class LeaveApi {
  private readonly http = inject(HttpClient);

  list(query: LeaveRequestQuery): Observable<PagedResponse<LeaveRequestResponse>> {
    return this.http.get<PagedResponse<LeaveRequestResponse>>(`${API_URL}/leave-requests`, {
      params: toHttpParams(query),
    });
  }

  approve(id: string, reason?: string): Observable<LeaveRequestResponse> {
    return this.http
      .post<ApiResponse<LeaveRequestResponse>>(`${API_URL}/leave-requests/${id}/approve`, { reason: reason ?? null })
      .pipe(map((response) => response.data));
  }
}
```

One method per endpoint, named after the action. Type names match the backend DTO names.

## 5. Errors

`errorInterceptor` turns every failure into an `ApiError`. Pages decide by `code`.

| Case | What the user sees |
| --- | --- |
| `VALIDATION_FAILED`, `DUPLICATE` with field errors | The message next to each field; focus moves to the first one |
| `STALE_VERSION` | "Someone else changed this record." with a Reload button. Keep what the user typed |
| `INVALID_STATE` | "This was already updated." and the record is loaded again |
| A code from the feature file | The specific message in the page |
| `ACCESS_DENIED`, `NOT_FOUND` | The no-access or not-found state |
| `RATE_LIMITED` | "Too many attempts. Try again later." |
| Network failure or `INTERNAL_ERROR` | The error state with Retry and the request ID |

Do not repeat a failed `POST` automatically, except after a token refresh.

## 6. Values

| Value | Rule |
| --- | --- |
| Money, hours, days, scores | Strings. Display with `hrmsMoney` or `hrmsDays`. The server calculates every total |
| HR dates | `YYYY-MM-DD` strings. Convert to and from the date picker with the shared date adapter; never with `toISOString()` |
| Timestamps | Show in Asia/Phnom_Penh with `hrmsDateTime`, whatever the browser's time zone |
| Empty optional fields | Send `null`, not an empty string |
| `version` | Keep it from the read and send it with `PUT` |

## 7. Files

- Upload with `FormData`: `file`, plus `data` as a JSON `Blob` with type `application/json`.
- Do not set the `Content-Type` header yourself.
- Check type and size first for a quick message. The server checks again.
- Download with `FileDownloadService`, which requests a blob with the token and then releases the object URL.

## 8. Working before the API is ready

Set `useMocks` to true in `src/environments/environment.development.ts`, but do not commit it. An interceptor then answers from the list in `features/<feature>/mocks/index.ts`, using the examples in the backend feature file. Production builds exclude the mocks. Remove each mock when its real endpoint is merged.
