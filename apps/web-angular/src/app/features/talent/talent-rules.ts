/**
 * Pure recruitment, lifecycle, performance and training rules (REC, LIFE,
 * PERF, TRN). The API must enforce the same rules; they run here so the
 * prototype behaves like the SRS.
 */
import type { Applicant, Checklist, Criterion, Participant, Stage, TrainingProgram } from "@/mocks/talent";

export type Errors = Record<string, string>;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ----- Recruitment ------------------------------------------------------------

/** REC-03: forward one step at a time, or reject from any open stage. Hired and rejected are final. */
export const NEXT_STAGE: Record<Stage, Stage | null> = { applied: "shortlisted", shortlisted: "interview", interview: "offer", offer: "hired", hired: null, rejected: null };

export function canMove(from: Stage, to: Stage): boolean {
  if (from === "hired" || from === "rejected") return false;
  return to === "rejected" || NEXT_STAGE[from] === to;
}

export interface JobDraft {
  title: string;
  departmentId: string;
  description: string;
  openedDate: string;
  closingDate: string | null;
}

export function validateJob(d: JobDraft): Errors {
  const e: Errors = {};
  if (d.title.trim().length < 3) e["title"] = "Enter a job title";
  if (!d.departmentId) e["departmentId"] = "Choose a department";
  if (d.description.trim().length < 20) e["description"] = "Describe the role (at least 20 characters)";
  if (d.closingDate && !ISO.test(d.closingDate)) e["closingDate"] = "Enter a valid closing date";
  else if (d.closingDate && d.closingDate < d.openedDate) e["closingDate"] = "The closing date can't be before the opening date";
  return e;
}

export interface ApplicantDraft {
  jobId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  cv: { name: string; type: string; size: number } | null;
}

/** REC-02: contact details and a PDF CV; one application per email per job. */
export function validateApplicant(d: ApplicantDraft, existing: Applicant[], maxMb: number): Errors {
  const e: Errors = {};
  if (!d.firstName.trim()) e["firstName"] = "Enter the first name";
  if (!d.lastName.trim()) e["lastName"] = "Enter the last name";
  if (!EMAIL.test(d.email.trim())) e["email"] = "Enter a valid email";
  else if (existing.some((a) => a.jobId === d.jobId && a.email.toLowerCase() === d.email.trim().toLowerCase())) e["email"] = "This person has already applied for this job";
  if (d.phone.trim().length < 6) e["phone"] = "Enter a phone number";
  if (!d.cv) e["cv"] = "Attach the CV";
  else if (d.cv.type !== "application/pdf") e["cv"] = "The CV must be a PDF";
  else if (d.cv.size > maxMb * 1024 * 1024) e["cv"] = `The CV must be ${maxMb} MB or smaller`;
  return e;
}

/** REC-05: conversion happens once, only for hired applicants. */
export function conversionBlocker(a: Pick<Applicant, "stage" | "convertedEmployeeId">): string | null {
  if (a.convertedEmployeeId) return "This applicant has already been converted to an employee.";
  if (a.stage !== "hired") return "Only hired applicants can be converted.";
  return null;
}

/** "Lecturer, Software Engineering" → "Lecturer". */
export const positionFromJobTitle = (title: string) => title.split(",")[0].trim();

// ----- Lifecycle --------------------------------------------------------------

export function checklistProgress(c: Pick<Checklist, "tasks">) {
  const closed = c.tasks.filter((t) => t.status !== "open").length;
  return { closed, total: c.tasks.length, percent: c.tasks.length ? Math.round((closed / c.tasks.length) * 100) : 100 };
}

/** LIFE-04: a checklist closes only when every task is completed or explicitly waived. */
export function closeBlocker(c: Pick<Checklist, "tasks" | "status">): string | null {
  if (c.status === "completed") return "This checklist is already closed.";
  const open = c.tasks.filter((t) => t.status === "open").length;
  return open ? `${open} ${open === 1 ? "task is" : "tasks are"} still open. Complete or waive ${open === 1 ? "it" : "them"} first.` : null;
}

// ----- Performance ------------------------------------------------------------

/** PERF-02: weights are whole percentages that total exactly 100 when weighted scoring is used. */
export function validateCriteria(criteria: Pick<Criterion, "name" | "weight">[], weighted: boolean): string | null {
  if (criteria.length === 0) return "Add at least one criterion";
  if (criteria.some((c) => !c.name.trim())) return "Every criterion needs a name";
  const names = criteria.map((c) => c.name.trim().toLowerCase());
  if (new Set(names).size !== names.length) return "Criterion names must be unique";
  if (!weighted) return null;
  if (criteria.some((c) => !Number.isInteger(c.weight) || c.weight <= 0)) return "Weights must be whole percentages above 0";
  const total = criteria.reduce((n, c) => n + c.weight, 0);
  return total === 100 ? null : `Weights total ${total}%. They must total 100%.`;
}

export interface CycleDraft {
  name: string;
  startDate: string;
  selfDue: string;
  managerDue: string;
}

export function validateCycle(d: CycleDraft): Errors {
  const e: Errors = {};
  if (d.name.trim().length < 3) e["name"] = "Enter a cycle name";
  if (!ISO.test(d.startDate)) e["startDate"] = "Enter a start date";
  if (!ISO.test(d.selfDue)) e["selfDue"] = "Enter the self-evaluation due date";
  else if (ISO.test(d.startDate) && d.selfDue <= d.startDate) e["selfDue"] = "Must be after the start date";
  if (!ISO.test(d.managerDue)) e["managerDue"] = "Enter the manager review due date";
  else if (ISO.test(d.selfDue) && d.managerDue < d.selfDue) e["managerDue"] = "Must be on or after the self-evaluation due date";
  return e;
}

/** PERF-03: every criterion scored 1–5, with a comment. */
export function validateScores(criteria: Criterion[], scores: Record<string, number | null>, comment: string): Errors {
  const e: Errors = {};
  for (const c of criteria) {
    const s = scores[c.id];
    if (!s || !Number.isInteger(s) || s < 1 || s > 5) e[c.id] = "Score 1 to 5";
  }
  if (comment.trim().length < 10) e["comment"] = "Add a comment (at least 10 characters)";
  return e;
}

// ----- Training ---------------------------------------------------------------

export const seatsTaken = (p: TrainingProgram) => p.participants.filter((x) => x.status === "approved").length;

/** TRN-02: approving or assigning needs a free seat; nobody is enrolled twice. */
export function enrolBlocker(p: TrainingProgram, employeeId: string, opts: { approvingExisting?: boolean } = {}): string | null {
  if (p.status === "cancelled" || p.status === "completed") return "This program is no longer taking participants.";
  const existing = p.participants.find((x) => x.employeeId === employeeId);
  if (existing && !opts.approvingExisting && existing.status !== "rejected") return "Already applied or enrolled.";
  if (seatsTaken(p) >= p.capacity) return `The program is full (${p.capacity} seats).`;
  return null;
}

/** TRN-03: completion and certificates only for people who attended. */
export function completionBlocker(x: Participant): string | null {
  if (x.status !== "approved") return "Only enrolled participants can complete.";
  if (x.attendance !== "attended") return "Record attendance first.";
  return null;
}

export interface ProgramDraft {
  title: string;
  description: string;
  provider: string;
  startDate: string;
  endDate: string;
  capacity: number;
}

export function validateProgram(d: ProgramDraft, minCapacity = 1): Errors {
  const e: Errors = {};
  if (d.title.trim().length < 3) e["title"] = "Enter a program title";
  if (d.description.trim().length < 10) e["description"] = "Describe the program";
  if (!d.provider.trim()) e["provider"] = "Enter the provider";
  if (!ISO.test(d.startDate)) e["startDate"] = "Enter a start date";
  if (!ISO.test(d.endDate)) e["endDate"] = "Enter an end date";
  else if (ISO.test(d.startDate) && d.endDate < d.startDate) e["endDate"] = "The end date can't be before the start date";
  if (!Number.isInteger(d.capacity) || d.capacity < Math.max(1, minCapacity))
    e["capacity"] = minCapacity > 1 ? `At least ${minCapacity}, the number already enrolled` : "Enter at least 1 seat";
  return e;
}
