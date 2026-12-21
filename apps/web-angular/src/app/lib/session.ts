/**
 * DEMO ONLY — mock authorization for previewing role workspaces.
 * This is not authentication or access control. Real permissions must be
 * enforced by the API (AUTH-04). Remove from production builds.
 */
import { computed, Injectable, signal } from "@angular/core";
import { personas } from "@/mocks/fixtures";
import type { RoleId } from "./types";

const STORAGE_KEY = "kit-hrms-demo-role";
const DEFAULT_ROLE: RoleId = "hr_admin";
const VALID: RoleId[] = ["hr_admin", "manager", "employee", "payroll", "system_admin", "management"];

function read(): RoleId {
  try {
    const stored = localStorage.getItem(STORAGE_KEY) as RoleId | null;
    return stored && VALID.includes(stored) ? stored : DEFAULT_ROLE;
  } catch {
    return DEFAULT_ROLE;
  }
}

@Injectable({ providedIn: "root" })
export class DemoSession {
  private readonly _role = signal<RoleId>(read());
  readonly role = this._role.asReadonly();
  /** The fictional person signed in for the current demo role. */
  readonly person = computed(() => personas[this._role()]);
  readonly isHr = computed(() => this._role() === "hr_admin");
  /**
   * Frontend data scope that mirrors the proposed access matrix: null means
   * all departments. Not security — the API must enforce the same rules.
   */
  readonly departmentScope = computed(() => (this._role() === "manager" ? this.person().departmentId : null));

  constructor() {
    window.addEventListener("storage", () => this._role.set(read()));
  }

  setRole(role: RoleId) {
    localStorage.setItem(STORAGE_KEY, role);
    this._role.set(role);
  }

  inScope(departmentId: string) {
    const role = this._role();
    return role === "hr_admin" || role === "management" || (role === "manager" && departmentId === this.person().departmentId);
  }
}
