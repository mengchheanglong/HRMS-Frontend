import { describe, expect, it } from "vitest";
import type { Applicant, Participant, TrainingProgram } from "@/mocks/talent";
import { canMove, checklistProgress, closeBlocker, completionBlocker, conversionBlocker, enrolBlocker, positionFromJobTitle, validateApplicant, validateCriteria, validateCycle, validateJob, validateProgram, validateScores } from "./talent-rules";

describe("recruitment rules (REC)", () => {
  it("moves forward one stage at a time or rejects; hired and rejected are final", () => {
    expect(canMove("applied", "shortlisted")).toBe(true);
    expect(canMove("applied", "interview")).toBe(false);
    expect(canMove("interview", "rejected")).toBe(true);
    expect(canMove("hired", "rejected")).toBe(false);
    expect(canMove("rejected", "applied")).toBe(false);
  });
  it("validates jobs", () => {
    expect(validateJob({ title: "", departmentId: "", description: "short", openedDate: "2026-12-21", closingDate: "2026-12-01" })).toMatchObject({ title: expect.any(String), departmentId: expect.any(String), description: expect.any(String), closingDate: expect.any(String) });
    expect(validateJob({ title: "Lab Technician", departmentId: "d1", description: "Maintain the computer labs and software.", openedDate: "2026-12-21", closingDate: null })).toEqual({});
  });
  it("requires a PDF CV within the size limit and rejects duplicate applications (REC-07 file validation)", () => {
    const base = { jobId: "job-14", firstName: "Sovann", lastName: "Ouk", email: "sovann.ouk@applicant-demo.invalid", phone: "+855 11 222 333" };
    const existing = [{ jobId: "job-14", email: "sovann.ouk@applicant-demo.invalid" }] as Applicant[];
    expect(validateApplicant({ ...base, cv: { name: "cv.docx", type: "application/msword", size: 100 } }, [], 5)["cv"]).toMatch(/PDF/);
    expect(validateApplicant({ ...base, cv: { name: "cv.pdf", type: "application/pdf", size: 6 * 1024 * 1024 } }, [], 5)["cv"]).toMatch(/5 MB/);
    expect(validateApplicant({ ...base, cv: { name: "cv.pdf", type: "application/pdf", size: 100 } }, existing, 5)["email"]).toMatch(/already applied/);
    expect(validateApplicant({ ...base, jobId: "job-15", cv: { name: "cv.pdf", type: "application/pdf", size: 100 } }, existing, 5)).toEqual({});
  });
  it("converts hired applicants only, and only once (REC-05)", () => {
    expect(conversionBlocker({ stage: "offer" })).toMatch(/Only hired/);
    expect(conversionBlocker({ stage: "hired", convertedEmployeeId: "STF-0200" })).toMatch(/already/);
    expect(conversionBlocker({ stage: "hired" })).toBeNull();
    expect(positionFromJobTitle("Lecturer, Software Engineering")).toBe("Lecturer");
  });
});

describe("lifecycle rules (LIFE-03/04)", () => {
  const task = (status: "open" | "done" | "waived") => ({ status }) as never;
  it("reports progress and blocks closing while tasks are open", () => {
    const c = { status: "in_progress" as const, tasks: [task("done"), task("waived"), task("open")] };
    expect(checklistProgress(c)).toEqual({ closed: 2, total: 3, percent: 67 });
    expect(closeBlocker(c)).toMatch(/1 task is still open/);
    expect(closeBlocker({ ...c, tasks: [task("done"), task("waived")] })).toBeNull();
  });
});

describe("performance rules (PERF-02/03, QA-13)", () => {
  it("rejects weights that don't total 100", () => {
    expect(validateCriteria([{ name: "Teaching", weight: 60 }, { name: "Service", weight: 30 }], true)).toMatch(/total 90%/);
    expect(validateCriteria([{ name: "Teaching", weight: 60.5 }, { name: "Service", weight: 39.5 }], true)).toMatch(/whole/);
    expect(validateCriteria([{ name: "Teaching", weight: 60 }, { name: "teaching", weight: 40 }], true)).toMatch(/unique/);
    expect(validateCriteria([{ name: "Teaching", weight: 70 }, { name: "Service", weight: 30 }], true)).toBeNull();
    expect(validateCriteria([{ name: "Teaching", weight: 0 }], false)).toBeNull();
  });
  it("orders cycle dates", () => {
    expect(validateCycle({ name: "2027 review", startDate: "2027-12-01", selfDue: "2027-11-01", managerDue: "2027-10-01" })).toMatchObject({ selfDue: expect.any(String), managerDue: expect.any(String) });
    expect(validateCycle({ name: "2027 review", startDate: "2027-12-01", selfDue: "2028-01-15", managerDue: "2028-01-31" })).toEqual({});
  });
  it("needs every criterion scored 1–5 and a comment", () => {
    const criteria = [{ id: "c1", name: "A", weight: 50 }, { id: "c2", name: "B", weight: 50 }];
    expect(validateScores(criteria, { c1: 4, c2: null }, "Good year overall")).toEqual({ c2: expect.any(String) });
    expect(validateScores(criteria, { c1: 6, c2: 3 }, "ok")).toMatchObject({ c1: expect.any(String), comment: expect.any(String) });
  });
});

describe("training rules (TRN-02/03)", () => {
  const p = (status: Participant["status"], id: string): Participant => ({ employeeId: id, status, assignedByHr: false, attendance: null, completed: false, certificate: null });
  const program = (participants: Participant[], capacity = 2): TrainingProgram => ({ id: "tr", title: "", description: "", provider: "", startDate: "2027-01-07", endDate: "2027-01-07", capacity, audience: "all", status: "open", participants });
  it("blocks when full or already enrolled", () => {
    expect(enrolBlocker(program([p("approved", "A"), p("approved", "B")]), "C")).toMatch(/full/);
    expect(enrolBlocker(program([p("applied", "A")]), "A")).toMatch(/Already/);
    expect(enrolBlocker(program([p("applied", "A")]), "A", { approvingExisting: true })).toBeNull();
    expect(enrolBlocker(program([p("rejected", "A")]), "A")).toBeNull();
  });
  it("completes only enrolled people who attended", () => {
    expect(completionBlocker(p("approved", "A"))).toMatch(/attendance/);
    expect(completionBlocker({ ...p("approved", "A"), attendance: "attended" })).toBeNull();
  });
  it("keeps capacity at or above the seats already taken", () => {
    const d = { title: "Workshop", description: "A useful workshop", provider: "HR", startDate: "2027-01-07", endDate: "2027-01-06", capacity: 3 };
    expect(validateProgram(d)["endDate"]).toBeDefined();
    expect(validateProgram({ ...d, endDate: "2027-01-07" }, 5)["capacity"]).toMatch(/At least 5/);
  });
});
