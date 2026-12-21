import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { delay, of } from 'rxjs';
import { API_URL } from '../config/api';

export interface MockEndpoint {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  /** Path after /api/v1. It must match the whole path, without the query string. */
  path: RegExp;
  body: unknown;
}

/** Answers from the given mocks. Requests without a mock go to the backend. Development only. */
export function mockInterceptor(mocks: readonly MockEndpoint[]): HttpInterceptorFn {
  return (request, next) => {
    const path = request.url.slice(API_URL.length);
    const mock = mocks.find((item) => {
      const match = item.path.exec(path);
      return item.method === request.method && match?.[0] === path;
    });
    return mock && request.url.startsWith(API_URL)
      ? of(new HttpResponse({ status: 200, body: structuredClone(mock.body) })).pipe(delay(300))
      : next(request);
  };
}
