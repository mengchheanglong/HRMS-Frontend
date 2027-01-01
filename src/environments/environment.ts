import type { HttpInterceptorFn } from '@angular/common/http';
import type { CurrentUserResponse } from '../app/shared/models/session.model';
import { MockEndpoint } from '../app/core/interceptors/mock.interceptor';

export const environment = {
  production: true,
  demo: null as { user: CurrentUserResponse; intercept: HttpInterceptorFn } | null,
  mocks: [] as MockEndpoint[],
};
