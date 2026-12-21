/**
 * In-memory mock repository. It stands in for the REST API during the
 * frontend-only prototype: changes live in browser memory and reset on reload.
 * Server-side rules (unique staff IDs, audit, authorization) are only
 * simulated here and must be enforced by the real API (AUTH-04, NFR-04).
 */
import type { Employee, EmploymentStatus } from "@/lib/types";
import { DEMO_TODAY, employees as seed } from "./fixtures";
import { createStore, MockApiError } from "./store";

export const employeeStore = createStore<Employee[]>(seed);
const emit = (next: Employee[]) => employeeStore.set(next);

export const employeeDb = {

  /** Simulates a system-generated, unique staff ID (EMP-01). */
  nextStaffId() {
    const max = employeeStore.get().reduce((n, e) => Math.max(n, Number(e.id.slice(4))), 0);
    return `STF-${String(max + 1).padStart(4, "0")}`;
  },

  emailInUse(email: string, exceptId?: string) {
    const target = email.trim().toLowerCase();
    return employeeStore.get().some((e) => e.id !== exceptId && e.email.toLowerCase() === target);
  },

  create(input: Omit<Employee, "id">): Employee {
    if (employeeDb.emailInUse(input.email)) throw new MockApiError("EMAIL_IN_USE", "This email is already used by another employee.");
    const created: Employee = { ...input, id: employeeDb.nextStaffId() };
    emit([...employeeStore.get(), created]);
    return created;
  },

  update(id: string, patch: Partial<Omit<Employee, "id">>, recordedBy: string): Employee {
    const current = employeeStore.get().find((e) => e.id === id);
    if (!current) throw new MockApiError("NOT_FOUND", "Employee not found.");
    if (patch.email && employeeDb.emailInUse(patch.email, id)) {
      throw new MockApiError("EMAIL_IN_USE", "This email is already used by another employee.");
    }
    const next: Employee = { ...current, ...patch };
    // Retain assignment history when department or position changes (ORG-02).
    if (patch.departmentId !== undefined || patch.position !== undefined) {
      if (next.departmentId !== current.departmentId || next.position !== current.position) {
        next.assignments = [
          { effectiveDate: DEMO_TODAY, departmentId: next.departmentId, position: next.position, note: `Updated by ${recordedBy}` },
          ...current.assignments,
        ];
      }
    }
    emit(employeeStore.get().map((e) => (e.id === id ? next : e)));
    return next;
  },

  /** Deactivates without deleting any history (EMP-04, EMP-05). */
  setStatus(id: string, status: EmploymentStatus, effectiveDate: string, reason: string, recordedBy: string) {
    const current = employeeStore.get().find((e) => e.id === id);
    if (!current) throw new MockApiError("NOT_FOUND", "Employee not found.");
    if (current.status === status) throw new MockApiError("CONFLICT", `Employee is already ${status}.`);
    const next: Employee = {
      ...current,
      status,
      statusHistory: [...current.statusHistory, { effectiveDate, status, reason, recordedBy }],
    };
    emit(employeeStore.get().map((e) => (e.id === id ? next : e)));
    return next;
  },
};

export { MockApiError };
