import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MAT_FORM_FIELD_DEFAULT_OPTIONS } from '@angular/material/form-field';
import { MatIconRegistry } from '@angular/material/icon';
import {
  provideRouter,
  TitleStrategy,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';
import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { PageTitleStrategy } from './core/config/page-title.strategy';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { mockInterceptor } from './core/interceptors/mock.interceptor';
import { AuthService } from './core/services/auth.service';
import { HRMS_DATE_FORMATS, HrmsDateAdapter } from './shared/utils/dates';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    ),
    // authInterceptor sees the ApiError that errorInterceptor creates, so the order matters.
    provideHttpClient(
      withInterceptors([
        ...(environment.demo ? [environment.demo.intercept] : []),
        authInterceptor,
        errorInterceptor,
        mockInterceptor(environment.mocks),
      ]),
    ),
    provideAppInitializer(() => {
      inject(MatIconRegistry).setDefaultFontSetClass('material-icons-outlined');
      return inject(AuthService).restore();
    }),
    { provide: TitleStrategy, useExisting: PageTitleStrategy },
    { provide: DateAdapter, useClass: HrmsDateAdapter },
    { provide: MAT_DATE_FORMATS, useValue: HRMS_DATE_FORMATS },
    { provide: MAT_DATE_LOCALE, useValue: 'en-GB' },
    { provide: MAT_FORM_FIELD_DEFAULT_OPTIONS, useValue: { appearance: 'outline' } },
  ],
};
