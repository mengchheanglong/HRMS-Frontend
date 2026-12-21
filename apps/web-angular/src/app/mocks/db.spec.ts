import { beforeEach, describe, expect, it } from "vitest";
import { employees as seed } from "./fixtures";
import { employeeDb, employeeStore } from "./db";

describe("employeeDb (mock repository)", () => {
  beforeEach(() => employeeStore.set(seed));

  it("generates the next unique staff ID", () => {
    const id = employeeDb.nextStaffId();
    expect(id).toMatch(/^STF-\d{4}$/);
    expect(employeeStore.get().some((e) => e.id === id)).toBe(false);
  });

  it("rejects a duplicate email on create", () => {
    const copy: Partial<(typeof seed)[number]> = { ...seed[0] };
    delete copy.id;
    expect(() => employeeDb.create(copy as Omit<(typeof seed)[number], "id">)).toThrow(/already used/);
  });

  it("keeps the previous assignment when the position changes", () => {
    const before = employeeStore.get()[0];
    const after = employeeDb.update(before.id, { position: "Test Position" }, "HR");
    expect(after.assignments.length).toBe(before.assignments.length + 1);
    expect(after.assignments[1]).toEqual(before.assignments[0]);
  });

  it("deactivates without deleting status history, and only once", () => {
    const before = employeeStore.get().find((e) => e.status === "active")!;
    const after = employeeDb.setStatus(before.id, "inactive", "2026-12-21", "Resignation", "HR");
    expect(after.statusHistory.length).toBe(before.statusHistory.length + 1);
    expect(() => employeeDb.setStatus(before.id, "inactive", "2026-12-21", "Again", "HR")).toThrow(/already/);
  });
});
