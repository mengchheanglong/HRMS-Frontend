import { computed, Injectable, signal } from '@angular/core';
import { CurrentUserResponse } from '../../shared/models/session.model';
import { Permission } from '../config/permissions';

/** The signed-in user. The access token stays in memory and is never written to browser storage. */
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly token = signal<string | null>(null);
  private readonly currentUser = signal<CurrentUserResponse | null>(null);
  private readonly permissions = computed(() => new Set(this.currentUser()?.permissions ?? []));

  readonly accessToken = this.token.asReadonly();
  readonly user = this.currentUser.asReadonly();
  readonly isSignedIn = computed(() => this.currentUser() !== null);
  readonly isEmployee = computed(() => !!this.currentUser()?.employee);
  readonly mustChangePassword = computed(() => this.currentUser()?.mustChangePassword ?? false);
  readonly employmentActive = computed(() => this.currentUser()?.employmentActive ?? true);
  readonly displayName = computed(() => this.currentUser()?.displayName ?? '');

  /** True when the user has at least one of the permissions, or when none is required. */
  hasAny(required: readonly Permission[]): boolean {
    return (
      required.length === 0 || required.some((permission) => this.permissions().has(permission))
    );
  }

  setToken(token: string): void {
    this.token.set(token);
  }

  setUser(user: CurrentUserResponse): void {
    this.currentUser.set(user);
  }

  /** The server refused a request because the employment is no longer active. */
  endEmployment(): void {
    this.currentUser.update(
      (user) => user && { ...user, employee: null, permissions: [], employmentActive: false },
    );
  }

  clear(): void {
    this.token.set(null);
    this.currentUser.set(null);
  }
}
