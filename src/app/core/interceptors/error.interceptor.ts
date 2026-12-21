import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, from, mergeMap, throwError } from 'rxjs';
import { ApiError, ErrorBody } from '../../shared/models/api.model';

/** Turns every failure into an ApiError, including failed downloads and lost connections. */
export const errorInterceptor: HttpInterceptorFn = (request, next) =>
  next(request).pipe(
    catchError((failure: unknown) => {
      if (!(failure instanceof HttpErrorResponse)) {
        return throwError(() => failure);
      }
      if (failure.error instanceof Blob) {
        return from(failure.error.text()).pipe(
          mergeMap((text) => throwError(() => toApiError(failure.status, parse(text)))),
        );
      }
      return throwError(() => toApiError(failure.status, failure.error));
    }),
  );

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function toApiError(status: number, body: unknown): ApiError {
  const error = (body as { error?: ErrorBody } | null)?.error;
  if (typeof error?.code === 'string') {
    return new ApiError(status, { ...error, fieldErrors: error.fieldErrors ?? [] });
  }
  return new ApiError(status, {
    code: status === 0 ? 'NETWORK_ERROR' : 'INTERNAL_ERROR',
    message:
      status === 0
        ? 'The server cannot be reached. Check your connection.'
        : 'Something went wrong. Try again later.',
    fieldErrors: [],
    requestId: null,
    timestamp: null,
  });
}
