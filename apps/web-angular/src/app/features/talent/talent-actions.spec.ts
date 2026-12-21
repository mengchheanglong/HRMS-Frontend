import { TestBed } from "@angular/core/testing";
import { beforeEach, describe, expect, it } from "vitest";
import { DemoSession } from "@/lib/session";
import { employeeStore } from "@/mocks/db";
import { personas } from "@/mocks/fixtures";
import { applicantStore, checklistStore, cycleStore, reviewStore, trainingStore } from "@/mocks/talent";
import { TalentActions } from "./talent-actions";

const seeds = { a: applicantStore.get(), c: checklistStore.get(), e: employeeStore.get(), cy: cycleStore.get(), r: reviewStore.get(), t: trainingStore.get() };

describe("TalentActions (simulated API)", () => {
  let actions: TalentActions;
  let session: DemoSession;
  beforeEach(() => {
    applicantStore.set(seeds.a);
    checklistStore.set(seeds.c);
    employeeStore.set(seeds.e);
    cycleStore.set(seeds.cy);
    reviewStore.set(seeds.r);
    trainingStore.set(seeds.t);
    TestBed.configureTestingModule({});
    session = TestBed.inject(DemoSession);
    session.setRole("hr_admin");
    actions = TestBed.inject(TalentActions);
  });

  it("requires a passed interview before an offer, then converts a hire into one employee and one checklist (QA-11)", () => {
    const a = applicantStore.get().find((x) => x.stage === "interview" && x.interviews.every((i) => i.outcome === "pending"))!;
    expect(() => actions.moveApplicant(a.id, "offer", "")).toThrow(/passed interview/);
    actions.recordInterview(a.id, 0, "passed", "Clear, well-prepared answers.");
    actions.moveApplicant(a.id, "offer", "");
    actions.moveApplicant(a.id, "hired", "");
    const before = { employees: employeeStore.get().length, checklists: checklistStore.get().length };
    const { employee, checklist } = actions.convertApplicant(a.id, "2027-01-11");
    expect(employeeStore.get().length).toBe(before.employees + 1);
    expect(checklistStore.get().length).toBe(before.checklists + 1);
    expect(checklist.employeeId).toBe(employee.id);
    expect(employee.email).toMatch(/@kit-hrms-demo\.invalid$/);
    expect(() => actions.convertApplicant(a.id, "2027-01-11")).toThrow(/already/);
    expect(employeeStore.get().length).toBe(before.employees + 1);
  });

  it("closes an exit only after tasks are done or waived with a reason, and deactivates on the departure date (QA-12)", () => {
    const target = employeeStore.get().find((e) => e.status === "active" && e.id !== personas.hr_admin.id && !checklistStore.get().some((c) => c.employeeId === e.id))!;
    const c = actions.startOffboarding(target.id, { date: "2026-12-21", type: "resignation", reason: "Moving abroad" });
    expect(() => actions.closeChecklist(c.id)).toThrow(/still open/);
    const [first, ...rest] = c.tasks;
    actions.completeTask(c.id, first.id);
    expect(() => actions.waiveTask(c.id, rest[0].id, "")).toThrow(/reason/);
    rest.forEach((t) => actions.waiveTask(c.id, t.id, "Not applicable for this role"));
    expect(actions.closeChecklist(c.id)).toBe("deactivated");
    const after = employeeStore.get().find((e) => e.id === target.id)!;
    expect(after.status).toBe("inactive");
    expect(after.statusHistory.length).toBe(target.statusHistory.length + 1);
  });

  it("schedules deactivation when the departure date is in the future", () => {
    const target = employeeStore.get().find((e) => e.status === "active" && e.id !== personas.hr_admin.id && !checklistStore.get().some((c) => c.employeeId === e.id))!;
    const c = actions.startOffboarding(target.id, { date: "2027-02-01", type: "contract_end", reason: "Fixed-term contract ends" });
    c.tasks.forEach((t) => actions.completeTask(c.id, t.id));
    expect(actions.closeChecklist(c.id)).toBe("scheduled");
    expect(employeeStore.get().find((e) => e.id === target.id)!.status).toBe("active");
  });

  it("lets only the assigned reviewer score, and HR finalize once (QA-13)", () => {
    const review = reviewStore.get().find((r) => r.cycleId === "cy-2026" && !r.manager && r.reviewerId === personas.manager.id)!;
    const cycle = cycleStore.get().find((c) => c.id === "cy-2026")!;
    const scores = Object.fromEntries(cycle.criteria.map((c) => [c.id, 4]));
    expect(() => actions.submitManagerReview(review.id, scores, "Strong year with good teaching feedback.")).toThrow(/assigned reviewer/);
    expect(() => actions.finalizeReview(review.id)).toThrow(/manager review first/);
    session.setRole("manager");
    actions.submitManagerReview(review.id, scores, "Strong year with good teaching feedback.");
    session.setRole("hr_admin");
    actions.finalizeReview(review.id);
    expect(() => actions.finalizeReview(review.id)).toThrow(/already finalized/);
  });

  it("never lets HR review or finalize their own review", () => {
    const own = reviewStore.get().find((r) => r.employeeId === personas.hr_admin.id && !r.finalized);
    if (own) expect(actions.reviewRight(own).allowed).toBe(false);
  });

  it("applies, approves within capacity, records attendance and completion (QA-14)", () => {
    const program = trainingStore.get().find((p) => p.id === "tr-21")!;
    const applicant = program.participants.find((x) => x.status === "applied")!;
    actions.decideApplication(program.id, applicant.employeeId, true);
    expect(() => actions.decideApplication(program.id, applicant.employeeId, true)).toThrow(/already been decided/);
    const done = trainingStore.get().find((p) => p.id === "tr-19")!;
    const attended = done.participants.find((x) => x.attendance === "absent") ?? done.participants[0];
    actions.recordAttendance(done.id, attended.employeeId, "absent");
    expect(() => actions.complete(done.id, attended.employeeId, "")).toThrow(/attendance/);
    actions.recordAttendance(done.id, attended.employeeId, "attended");
    actions.complete(done.id, attended.employeeId, "FA-2026-019");
    expect(trainingStore.get().find((p) => p.id === done.id)!.participants.find((x) => x.employeeId === attended.employeeId)!.certificate).toBe("FA-2026-019");
  });

  it("can't record attendance before a program starts", () => {
    const future = trainingStore.get().find((p) => p.id === "tr-22")!;
    const enrolled = future.participants.find((x) => x.status === "approved")!;
    expect(() => actions.recordAttendance(future.id, enrolled.employeeId, "attended")).toThrow(/started/);
  });
});
