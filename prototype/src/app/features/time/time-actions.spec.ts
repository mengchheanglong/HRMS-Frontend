import { TestBed } from "@angular/core/testing";
import { beforeEach, describe, expect, it } from "vitest";
import { DemoSession } from "@/lib/session";
import { personas } from "@/mocks/fixtures";
import { balanceStore, leaveStore, overtimeStore } from "@/mocks/time";
import { balanceFor, TimeActions } from "./time-actions";

const seedLeave = leaveStore.get();
const seedBalances = balanceStore.get();
const seedOvertime = overtimeStore.get();

describe("TimeActions (simulated API)", () => {
  let actions: TimeActions;
  let session: DemoSession;

  beforeEach(() => {
    leaveStore.set(seedLeave);
    balanceStore.set(seedBalances);
    overtimeStore.set(seedOvertime);
    TestBed.configureTestingModule({});
    session = TestBed.inject(DemoSession);
    session.setRole("hr_admin");
    actions = TestBed.inject(TimeActions);
  });

  const hrQueued = () => leaveStore.get().find((l) => l.id === "LV-2026-0415")!; // sick, routed to HR

  it("approves leave once and deducts the balance exactly once (LV-06)", () => {
    const req = hrQueued();
    const before = balanceFor(req.employeeId, req.typeId)!.used;
    actions.approveLeave(req.id);
    expect(balanceFor(req.employeeId, req.typeId)!.used).toBe(before + req.days);
    expect(() => actions.approveLeave(req.id)).toThrow(/already been decided/);
    expect(balanceFor(req.employeeId, req.typeId)!.used).toBe(before + req.days);
  });

  it("requires a reason to reject and leaves the balance unchanged", () => {
    const req = hrQueued();
    const before = balanceFor(req.employeeId, req.typeId)!.used;
    expect(() => actions.rejectLeave(req.id, "")).toThrow(/reason/);
    actions.rejectLeave(req.id, "Please attach the clinic note");
    expect(leaveStore.get().find((l) => l.id === req.id)!.status).toBe("rejected");
    expect(balanceFor(req.employeeId, req.typeId)!.used).toBe(before);
  });

  it("never lets HR decide their own request (LV-05)", () => {
    const own = leaveStore.get().find((l) => l.employeeId === personas.hr_admin.id && l.status === "pending")!;
    expect(() => actions.approveLeave(own.id)).toThrow(/own request/);
  });

  it("does not let HR decide a request assigned to a manager", () => {
    const managers = leaveStore.get().find((l) => l.status === "pending" && l.assignedTo === personas.manager.id)!;
    expect(() => actions.approveLeave(managers.id)).toThrow(/another approver/);
    session.setRole("manager");
    actions.approveLeave(managers.id);
    expect(leaveStore.get().find((l) => l.id === managers.id)!.status).toBe("approved");
  });

  it("HR cancels approved future leave with a reason and restores the balance once", () => {
    const future = leaveStore.get().find((l) => l.status === "approved" && l.start > "2026-12-21" && l.typeId === "annual")!;
    const before = balanceFor(future.employeeId, "annual")!.used;
    expect(() => actions.cancelLeave(future.id, "")).toThrow(/reason/);
    actions.cancelLeave(future.id, "Department event moved");
    expect(balanceFor(future.employeeId, "annual")!.used).toBe(before - future.days);
    expect(() => actions.cancelLeave(future.id, "Again")).toThrow();
    expect(balanceFor(future.employeeId, "annual")!.used).toBe(before - future.days);
  });

  it("submits leave with server-side validation and routes it to an approver", () => {
    const created = actions.submitLeave({ employeeId: personas.hr_admin.id, typeId: "sick", start: "2027-01-12", end: "2027-01-12", halfDay: null, reason: "Dentist" });
    expect(created.days).toBe(1);
    expect(created.assignedTo).not.toBe(personas.hr_admin.id);
    expect(() => actions.submitLeave({ employeeId: personas.hr_admin.id, typeId: "sick", start: "2027-01-12", end: "2027-01-12", halfDay: null, reason: "Again" })).toThrow();
  });

  it("approves overtime once (QA-06)", () => {
    const ot = overtimeStore.get().find((o) => o.status === "pending" && o.assignedTo === "hr")!;
    actions.approveOvertime(ot.id);
    expect(overtimeStore.get().find((o) => o.id === ot.id)!.status).toBe("approved");
    expect(() => actions.approveOvertime(ot.id)).toThrow(/already been decided/);
  });
});
