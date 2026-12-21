import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Permission } from '../config/permissions';
import { SessionStore } from '../services/session.store';

/** Requires a signed-in user. A temporary password must be changed before anything else. */
export const authGuard: CanActivateFn = (_route, state) => {
  const session = inject(SessionStore);
  const router = inject(Router);
  if (!session.isSignedIn()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }
  return session.mustChangePassword() && !state.url.startsWith('/change-password')
    ? router.createUrlTree(['/change-password'])
    : true;
};

/** Keeps signed-in users away from the sign-in page. */
export const guestGuard: CanActivateFn = () =>
  !inject(SessionStore).isSignedIn() || inject(Router).createUrlTree(['/home']);

/** Requires any one of the permissions. The API checks again; this only avoids useless screens. */
export function permissionGuard(...permissions: Permission[]): CanActivateFn {
  return () =>
    inject(SessionStore).hasAny(permissions) || inject(Router).createUrlTree(['/no-access']);
}

/** Requires an account that is linked to an employee. Used by every /me page. */
export const employeeGuard: CanActivateFn = () =>
  inject(SessionStore).isEmployee() || inject(Router).createUrlTree(['/no-access']);
