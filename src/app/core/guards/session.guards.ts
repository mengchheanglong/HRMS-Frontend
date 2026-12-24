import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Permission } from '../config/permissions';
import { SessionStore } from '../services/session.store';

/** Requires a signed-in user whose employment is active. A temporary password must be changed first. */
export const authGuard: CanActivateFn = (_route, state) => {
  const session = inject(SessionStore);
  const router = inject(Router);
  if (!session.isSignedIn()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }
  if (!session.employmentActive()) {
    return router.createUrlTree(['/access-ended']);
  }
  return session.mustChangePassword() && !state.url.startsWith('/change-password')
    ? router.createUrlTree(['/change-password'])
    : true;
};

/** Keeps signed-in users away from the sign-in page. */
export const guestGuard: CanActivateFn = () =>
  !inject(SessionStore).isSignedIn() || inject(Router).createUrlTree(['/home']);

/** Opens the page for an account whose employment has ended, and only for such an account. */
export const accessEndedGuard: CanActivateFn = () => {
  const session = inject(SessionStore);
  return (
    (session.isSignedIn() && !session.employmentActive()) || inject(Router).createUrlTree(['/home'])
  );
};

/** Requires any one of the permissions. The API checks again; this only avoids useless screens. */
export function permissionGuard(...permissions: Permission[]): CanActivateFn {
  return () =>
    inject(SessionStore).hasAny(permissions) || inject(Router).createUrlTree(['/no-access']);
}

/** Requires an account that is linked to an employee. Used by every /me page. */
export const employeeGuard: CanActivateFn = () =>
  inject(SessionStore).isEmployee() || inject(Router).createUrlTree(['/no-access']);
