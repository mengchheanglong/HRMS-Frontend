/**
 * People data access for the UI. Screens use only this service, so the mock
 * repository can later be replaced by HttpClient calls
 * (GET/POST /api/employees, GET/PATCH /api/employees/:id) without changing screens.
 */
import { computed, inject, Injectable } from "@angular/core";
import { DemoSession } from "@/lib/session";
import type { Employee, RoleId } from "@/lib/types";
import { employeeDb, employeeStore } from "@/mocks/db";
import { personas } from "@/mocks/fixtures";

export function scopeEmployees(all: Employee[], role: RoleId) {
  if (role === "hr_admin") return all;
  if (role === "manager") return all.filter((e) => e.departmentId === personas.manager.departmentId);
  return [];
}

@Injectable({ providedIn: "root" })
export class PeopleData {
  private readonly session = inject(DemoSession);

  /** Every record, for name lookups in other modules. */
  readonly all = employeeStore.state;
  readonly active = computed(() => this.all().filter((e) => e.status === "active"));
  /**
   * Employees visible to the current demo role. Mirrors the proposed access
   * matrix: HR manages all records; a department manager sees only their
   * department; other roles have no directory access in this workspace.
   */
  readonly visible = computed(() => scopeEmployees(this.all(), this.session.role()));
  private readonly byId = computed(() => new Map(this.all().map((e) => [e.id, e])));

  lookup(id: string | undefined | null) {
    return id ? this.byId().get(id) : undefined;
  }

  /** Distinguishes "does not exist" from "exists but not permitted". */
  find(id: string) {
    return { employee: this.visible().find((e) => e.id === id), exists: this.byId().has(id) };
  }

  readonly create = employeeDb.create;
  readonly update = employeeDb.update;
  readonly setStatus = employeeDb.setStatus;
  readonly emailInUse = employeeDb.emailInUse;
  readonly nextStaffId = employeeDb.nextStaffId;
}
