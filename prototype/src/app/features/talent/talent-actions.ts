/**
 * Mutations for the Talent screens. Each re-checks state and the demo role
 * before changing anything. Simulated only: the API must enforce the same
 * rules, keep the audit log and handle files.
 */
import { inject, Injectable } from "@angular/core";
import { DemoSession } from "@/lib/session";
import { fullName } from "@/lib/format";
import type { Employee } from "@/lib/types";
import { employeeDb, employeeStore } from "@/mocks/db";
import { DEMO_TODAY } from "@/mocks/fixtures";
import { MockApiError, updateById } from "@/mocks/store";
import {
  applicantStore,
  checklistStore,
  cycleStore,
  jobStore,
  managerFor,
  planStore,
  reviewStore,
  tasksFromTemplate,
  templateStore,
  trainingStore,
  type Applicant,
  type Checklist,
  type ChecklistTask,
  type Criterion,
  type ImprovementPlan,
  type Interview,
  type JobOpening,
  type Participant,
  type Stage,
  type TemplateTask,
  type TrainingProgram,
} from "@/mocks/talent";
import {
  canMove,
  closeBlocker,
  completionBlocker,
  conversionBlocker,
  enrolBlocker,
  positionFromJobTitle,
  validateApplicant,
  validateCriteria,
  validateCycle,
  validateJob,
  validateProgram,
  validateScores,
  type ApplicantDraft,
  type CycleDraft,
  type Errors,
  type JobDraft,
  type ProgramDraft,
} from "./talent-rules";

export class ValidationFailed extends Error {
  constructor(readonly errors: Errors) {
    super("Validation failed");
  }
}
const fail = (errors: Errors) => {
  if (Object.keys(errors).length) throw new ValidationFailed(errors);
};
const nextNumber = (ids: string[], prefix: string) => Math.max(0, ...ids.filter((i) => i.startsWith(prefix)).map((i) => Number(i.slice(prefix.length)) || 0)) + 1;

@Injectable({ providedIn: "root" })
export class TalentActions {
  private readonly session = inject(DemoSession);
  private get me() {
    return this.session.person();
  }
  private requireHr(what: string) {
    if (!this.session.isHr()) throw new MockApiError("FORBIDDEN", `Only HR can ${what}.`);
  }

  // ===== Recruitment (REC-01..05) ============================================

  saveJob(id: string | null, draft: JobDraft & Pick<JobOpening, "employmentType" | "category">): JobOpening {
    this.requireHr("manage job openings");
    fail(validateJob(draft));
    const clean = { ...draft, title: draft.title.trim(), description: draft.description.trim() };
    if (id) {
      updateById(jobStore, id, clean);
      return jobStore.get().find((j) => j.id === id)!;
    }
    const job: JobOpening = { id: `job-${nextNumber(jobStore.get().map((j) => j.id), "job-")}`, ...clean, status: "draft" };
    jobStore.set((list) => [job, ...list]);
    return job;
  }

  setJobStatus(id: string, status: JobOpening["status"]) {
    this.requireHr("publish or close jobs");
    const job = jobStore.get().find((j) => j.id === id);
    if (!job) throw new MockApiError("NOT_FOUND", "Job not found.");
    const allowed = (job.status === "draft" && status === "published") || (job.status === "published" && status === "closed") || (job.status === "closed" && status === "published");
    if (!allowed) throw new MockApiError("CONFLICT", `A ${job.status} job can't be ${status}.`);
    if (status === "published" && job.closingDate && job.closingDate < DEMO_TODAY) throw new MockApiError("VALIDATION", "Set a closing date in the future before publishing.");
    updateById(jobStore, id, { status, ...(status === "published" && job.status === "draft" ? { openedDate: DEMO_TODAY } : {}) });
  }

  addApplicant(draft: ApplicantDraft & { source: Applicant["source"] }, maxMb: number): Applicant {
    this.requireHr("record applicants");
    fail(validateApplicant(draft, applicantStore.get(), maxMb));
    const applicant: Applicant = {
      id: `APP-${nextNumber(applicantStore.get().map((a) => a.id), "APP-")}`,
      jobId: draft.jobId,
      firstName: draft.firstName.trim(),
      lastName: draft.lastName.trim(),
      email: draft.email.trim().toLowerCase(),
      phone: draft.phone.trim(),
      appliedDate: DEMO_TODAY,
      source: draft.source,
      stage: "applied",
      history: [{ stage: "applied", date: DEMO_TODAY, by: fullName(this.me), note: "Recorded by HR" }],
      cvFileName: draft.cv!.name,
      interviews: [],
    };
    applicantStore.set((list) => [applicant, ...list]);
    return applicant;
  }

  /** Why an applicant can't move to a stage, or null. */
  stageBlocker(a: Applicant, to: Stage): string | null {
    if (!canMove(a.stage, to)) return `Can't move from ${a.stage} to ${to}.`;
    // An offer follows a passed interview.
    if (to === "offer" && !a.interviews.some((i) => i.outcome === "passed")) return "Record a passed interview before making an offer.";
    return null;
  }

  moveApplicant(id: string, to: Stage, note: string) {
    this.requireHr("move applicants");
    const a = applicantStore.get().find((x) => x.id === id);
    if (!a) throw new MockApiError("NOT_FOUND", "Applicant not found.");
    const blocker = this.stageBlocker(a, to);
    if (blocker) throw new MockApiError("CONFLICT", blocker);
    if (to === "rejected" && note.trim().length < 3) throw new MockApiError("VALIDATION", "A reason is required to reject an applicant.");
    updateById(applicantStore, id, { stage: to, history: [...a.history, { stage: to, date: DEMO_TODAY, by: fullName(this.me), note: note.trim() || undefined }] });
  }

  /** REC-04: schedule an interview while the applicant is at the interview stage. */
  scheduleInterview(id: string, interview: Pick<Interview, "date" | "time" | "panel">): Errors | void {
    this.requireHr("schedule interviews");
    const a = applicantStore.get().find((x) => x.id === id);
    if (!a) throw new MockApiError("NOT_FOUND", "Applicant not found.");
    if (a.stage !== "interview") throw new MockApiError("CONFLICT", "Move the applicant to the interview stage first.");
    const e: Errors = {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(interview.date)) e["date"] = "Enter the interview date";
    if (!/^\d{2}:\d{2}$/.test(interview.time)) e["time"] = "Enter a time";
    if (interview.panel.trim().length < 3) e["panel"] = "Name the interview panel";
    fail(e);
    const item: Interview = { id: `${id}-i${a.interviews.length + 1}`, ...interview, panel: interview.panel.trim(), notes: "", outcome: "pending" };
    updateById(applicantStore, id, { interviews: [...a.interviews, item] });
  }

  recordInterview(id: string, index: number, outcome: Interview["outcome"], notes: string) {
    this.requireHr("record interview notes");
    const a = applicantStore.get().find((x) => x.id === id);
    if (!a?.interviews[index]) throw new MockApiError("NOT_FOUND", "Interview not found.");
    if (outcome === "pending") throw new MockApiError("VALIDATION", "Choose an outcome.");
    if (notes.trim().length < 10) throw new MockApiError("VALIDATION", "Add interview notes (at least 10 characters).");
    updateById(applicantStore, id, { interviews: a.interviews.map((i, n) => (n === index ? { ...i, outcome, notes: notes.trim() } : i)) });
  }

  /** REC-05: creates exactly one employee and one onboarding checklist. */
  convertApplicant(id: string, hireDate: string): { employee: Employee; checklist: Checklist } {
    this.requireHr("convert applicants");
    const a = applicantStore.get().find((x) => x.id === id);
    if (!a) throw new MockApiError("NOT_FOUND", "Applicant not found.");
    const blocker = conversionBlocker(a);
    if (blocker) throw new MockApiError("CONFLICT", blocker);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(hireDate)) throw new MockApiError("VALIDATION", "Enter the start date.");
    const job = jobStore.get().find((j) => j.id === a.jobId);
    if (!job) throw new MockApiError("NOT_FOUND", "Job not found.");
    const position = positionFromJobTitle(job.title);
    // Work email on the staff domain; the applicant's personal email is not reused.
    const base = `${a.firstName}.${a.lastName}`.toLowerCase().replace(/[^a-z.]/g, "");
    let email = `${base}@kit-hrms-demo.invalid`;
    for (let n = 2; employeeDb.emailInUse(email); n++) email = `${base}${n}@kit-hrms-demo.invalid`;
    const employee = employeeDb.create({
      firstName: a.firstName,
      lastName: a.lastName,
      email,
      phone: a.phone,
      address: "",
      departmentId: job.departmentId,
      position,
      category: job.category,
      employmentType: job.employmentType,
      status: "active",
      hireDate,
      emergencyContact: { name: "", relationship: "", phone: "" },
      statusHistory: [{ effectiveDate: hireDate, status: "active", reason: `Hired from ${a.id}`, recordedBy: fullName(this.me) }],
      assignments: [{ effectiveDate: hireDate, departmentId: job.departmentId, position, note: `Hired from ${a.id}` }],
      contracts: [],
      documents: [],
      attendanceToday: "not_scheduled",
      academic: job.category === "academic" ? { rank: "Lecturer", rankEffectiveDate: hireDate, qualifications: [], subjects: [], certifications: [] } : undefined,
    });
    updateById(applicantStore, id, { convertedEmployeeId: employee.id, history: [...a.history, { stage: "hired", date: DEMO_TODAY, by: fullName(this.me), note: `Converted to ${employee.id}` }] });
    const checklist = this.startOnboarding(employee.id, job.category === "academic" ? "tpl-on-acad" : "tpl-on-staff", hireDate);
    return { employee, checklist };
  }

  // ===== Lifecycle (LIFE-01..05) ==============================================

  private newChecklistId() {
    return `CL-${String(nextNumber(checklistStore.get().map((c) => c.id), "CL-")).padStart(3, "0")}`;
  }

  private openChecklist(employeeId: string, kind: Checklist["kind"]) {
    return checklistStore.get().find((c) => c.employeeId === employeeId && c.kind === kind && c.status === "in_progress");
  }

  startOnboarding(employeeId: string, templateId: string, startDate: string): Checklist {
    this.requireHr("start onboarding");
    if (this.openChecklist(employeeId, "onboarding")) throw new MockApiError("CONFLICT", "This employee already has an onboarding checklist in progress.");
    const template = templateStore.get().find((t) => t.id === templateId && t.kind === "onboarding");
    if (!template) throw new MockApiError("NOT_FOUND", "Choose an onboarding template.");
    const id = this.newChecklistId();
    const checklist: Checklist = { id, kind: "onboarding", employeeId, templateId, startDate, status: "in_progress", tasks: tasksFromTemplate(template, startDate, id) };
    checklistStore.set((list) => [checklist, ...list]);
    return checklist;
  }

  startOffboarding(employeeId: string, departure: NonNullable<Checklist["departure"]>): Checklist {
    this.requireHr("start offboarding");
    const employee = employeeStore.get().find((e) => e.id === employeeId);
    if (!employee || employee.status !== "active") throw new MockApiError("CONFLICT", "Choose an active employee.");
    if (this.openChecklist(employeeId, "offboarding")) throw new MockApiError("CONFLICT", "An exit checklist is already in progress for this employee.");
    const e: Errors = {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(departure.date)) e["date"] = "Enter the departure date";
    else if (departure.date < employee.hireDate) e["date"] = "The departure date can't be before the hire date";
    if (departure.reason.trim().length < 5) e["reason"] = "Record the reason (at least 5 characters)";
    fail(e);
    const template = templateStore.get().find((t) => t.kind === "offboarding")!;
    const id = this.newChecklistId();
    const checklist: Checklist = {
      id,
      kind: "offboarding",
      employeeId,
      templateId: template.id,
      startDate: DEMO_TODAY,
      departure: { ...departure, reason: departure.reason.trim() },
      status: "in_progress",
      // Exit tasks are due relative to the departure date, never before today.
      tasks: tasksFromTemplate(template, departure.date, id).map((t) => ({ ...t, dueDate: t.dueDate < DEMO_TODAY ? DEMO_TODAY : t.dueDate })),
    };
    checklistStore.set((list) => [checklist, ...list]);
    return checklist;
  }

  private updateTask(checklistId: string, taskId: string, patch: (t: ChecklistTask) => ChecklistTask) {
    const c = checklistStore.get().find((x) => x.id === checklistId);
    if (!c) throw new MockApiError("NOT_FOUND", "Checklist not found.");
    if (c.status === "completed") throw new MockApiError("CONFLICT", "This checklist is closed.");
    if (!c.tasks.some((t) => t.id === taskId)) throw new MockApiError("NOT_FOUND", "Task not found.");
    updateById(checklistStore, checklistId, { tasks: c.tasks.map((t) => (t.id === taskId ? patch(t) : t)) });
  }

  completeTask(checklistId: string, taskId: string) {
    this.requireHr("update checklist tasks");
    this.updateTask(checklistId, taskId, (t) => ({ ...t, status: "done", completedDate: DEMO_TODAY, completedBy: fullName(this.me), waiveReason: undefined }));
  }

  reopenTask(checklistId: string, taskId: string) {
    this.requireHr("update checklist tasks");
    this.updateTask(checklistId, taskId, (t) => ({ ...t, status: "open", completedDate: undefined, completedBy: undefined, waiveReason: undefined }));
  }

  /** LIFE-04: outstanding tasks are waived explicitly, with a reason. */
  waiveTask(checklistId: string, taskId: string, reason: string) {
    this.requireHr("waive tasks");
    if (reason.trim().length < 3) throw new MockApiError("VALIDATION", "A reason is required to waive a task.");
    this.updateTask(checklistId, taskId, (t) => ({ ...t, status: "waived", completedDate: DEMO_TODAY, completedBy: fullName(this.me), waiveReason: reason.trim() }));
  }

  /** LIFE-02: assign a task and set its due date. */
  assignTask(checklistId: string, taskId: string, assignee: string, dueDate: string) {
    this.requireHr("assign tasks");
    if (assignee.trim().length < 2 || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) throw new MockApiError("VALIDATION", "Enter an assignee and a due date.");
    this.updateTask(checklistId, taskId, (t) => ({ ...t, assignee: assignee.trim(), dueDate }));
  }

  /**
   * Closes a checklist. Offboarding deactivates the employee on the departure
   * date: now if it has passed, otherwise it is scheduled (server job).
   */
  closeChecklist(id: string): "closed" | "deactivated" | "scheduled" {
    this.requireHr("close checklists");
    const c = checklistStore.get().find((x) => x.id === id);
    if (!c) throw new MockApiError("NOT_FOUND", "Checklist not found.");
    const blocker = closeBlocker(c);
    if (blocker) throw new MockApiError("CONFLICT", blocker);
    let outcome: "closed" | "deactivated" | "scheduled" = "closed";
    if (c.kind === "offboarding" && c.departure) {
      if (c.departure.date <= DEMO_TODAY) {
        employeeDb.setStatus(c.employeeId, "inactive", c.departure.date, `${c.departure.type.replace("_", " ")}: ${c.departure.reason}`, fullName(this.me));
        outcome = "deactivated";
      } else outcome = "scheduled";
    }
    updateById(checklistStore, id, { status: "completed", completedDate: DEMO_TODAY, deactivation: outcome === "closed" ? undefined : outcome === "deactivated" ? "done" : "scheduled" });
    return outcome;
  }

  /** LIFE-01: template edits affect new checklists only. */
  addTemplateTask(templateId: string, task: TemplateTask) {
    this.requireHr("edit templates");
    if (task.title.trim().length < 3 || task.assignee.trim().length < 2) throw new MockApiError("VALIDATION", "Enter a task title and who does it.");
    if (!Number.isInteger(task.dueOffsetDays)) throw new MockApiError("VALIDATION", "Due offset must be a whole number of days.");
    updateById(templateStore, templateId, (t) => ({ ...t, tasks: [...t.tasks, { ...task, title: task.title.trim(), assignee: task.assignee.trim() }] }));
  }

  removeTemplateTask(templateId: string, index: number) {
    this.requireHr("edit templates");
    const t = templateStore.get().find((x) => x.id === templateId);
    if (!t || t.tasks.length <= 1) throw new MockApiError("CONFLICT", "A template needs at least one task.");
    updateById(templateStore, templateId, { tasks: t.tasks.filter((_, i) => i !== index) });
  }

  // ===== Performance (PERF-01..06) ============================================

  createCycle(draft: CycleDraft, criteria: Pick<Criterion, "name" | "weight">[], weighted: boolean) {
    this.requireHr("create review cycles");
    const errors = validateCycle(draft);
    const criteriaError = validateCriteria(criteria, weighted);
    if (criteriaError) errors["criteria"] = criteriaError;
    if (!errors["name"] && cycleStore.get().some((c) => c.name.toLowerCase() === draft.name.trim().toLowerCase())) errors["name"] = "A cycle with this name exists";
    fail(errors);
    const id = `cy-${nextNumber(cycleStore.get().map((c) => c.id), "cy-")}`;
    const cycle = { id, ...draft, name: draft.name.trim(), status: "open" as const, weighted, criteria: criteria.map((c, i) => ({ id: `c${i + 1}`, name: c.name.trim(), weight: weighted ? c.weight : 0 })) };
    const staff = employeeStore.get().filter((e) => e.status === "active" && e.hireDate <= draft.startDate);
    cycleStore.set((list) => [cycle, ...list]);
    reviewStore.set((list) => [...list, ...staff.map((e) => ({ id: `RV-${id}-${e.id}`, cycleId: id, employeeId: e.id, reviewerId: managerFor(e), self: null, manager: null }))]);
    return { cycle, participants: staff.length };
  }

  closeCycle(id: string) {
    this.requireHr("close cycles");
    updateById(cycleStore, id, { status: "closed" });
  }

  /** Whether the signed-in user may score or finalize this review. */
  reviewRight(review: { employeeId: string; reviewerId: string; cycleId: string; finalized?: unknown }): { allowed: boolean; reason?: string } {
    if (review.employeeId === this.me.id) return { allowed: false, reason: "You can't review yourself." };
    if (review.finalized) return { allowed: false, reason: "This review is finalized." };
    if (cycleStore.get().find((c) => c.id === review.cycleId)?.status !== "open") return { allowed: false, reason: "The cycle is closed." };
    const isReviewer = review.reviewerId === this.me.id || (review.reviewerId === "hr" && this.session.isHr());
    if (isReviewer) return { allowed: true };
    return { allowed: false, reason: "Only the assigned reviewer can score this review." };
  }

  submitManagerReview(reviewId: string, scores: Record<string, number | null>, comment: string) {
    const review = reviewStore.get().find((r) => r.id === reviewId);
    if (!review) throw new MockApiError("NOT_FOUND", "Review not found.");
    const right = this.reviewRight(review);
    if (!right.allowed) throw new MockApiError("FORBIDDEN", right.reason!);
    const cycle = cycleStore.get().find((c) => c.id === review.cycleId)!;
    fail(validateScores(cycle.criteria, scores, comment));
    updateById(reviewStore, reviewId, { manager: { submittedDate: DEMO_TODAY, scores: scores as Record<string, number>, comment: comment.trim() } });
  }

  /** PERF-04: HR or the assigned reviewer finalizes once, after the manager review. */
  finalizeReview(reviewId: string) {
    const review = reviewStore.get().find((r) => r.id === reviewId);
    if (!review) throw new MockApiError("NOT_FOUND", "Review not found.");
    if (review.finalized) throw new MockApiError("CONFLICT", "This review is already finalized.");
    if (review.employeeId === this.me.id) throw new MockApiError("FORBIDDEN", "You can't finalize your own review.");
    if (!this.session.isHr() && review.reviewerId !== this.me.id) throw new MockApiError("FORBIDDEN", "Only HR or the assigned reviewer can finalize.");
    if (!review.manager) throw new MockApiError("CONFLICT", "Submit the manager review first.");
    updateById(reviewStore, reviewId, { finalized: { date: DEMO_TODAY, by: this.me.id } });
  }

  /** PERF-06: HR, or the reviewer for their own reviewees. */
  planRight(employeeId: string): boolean {
    if (employeeId === this.me.id) return false;
    if (this.session.isHr()) return true;
    const e = employeeStore.get().find((x) => x.id === employeeId);
    return Boolean(e && managerFor(e) === this.me.id);
  }

  addPlan(draft: { employeeId: string; objective: string; dueDate: string }): ImprovementPlan {
    if (!this.planRight(draft.employeeId)) throw new MockApiError("FORBIDDEN", "Only HR or the employee's reviewer can add a plan.");
    const e: Errors = {};
    if (!draft.employeeId) e["employeeId"] = "Choose an employee";
    if (draft.objective.trim().length < 10) e["objective"] = "Describe the objective (at least 10 characters)";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.dueDate)) e["dueDate"] = "Enter a due date";
    else if (draft.dueDate <= DEMO_TODAY) e["dueDate"] = "The due date must be in the future";
    fail(e);
    const latest = reviewStore.get().filter((r) => r.employeeId === draft.employeeId && r.finalized).sort((a, b) => b.finalized!.date.localeCompare(a.finalized!.date))[0];
    const employee = employeeStore.get().find((x) => x.id === draft.employeeId)!;
    const plan: ImprovementPlan = { id: `IP-${nextNumber(planStore.get().map((p) => p.id), "IP-")}`, employeeId: draft.employeeId, reviewId: latest?.id ?? "", objective: draft.objective.trim(), dueDate: draft.dueDate, progress: 0, status: "open", owner: managerFor(employee) };
    planStore.set((list) => [plan, ...list]);
    return plan;
  }

  updatePlan(id: string, progress: number) {
    const plan = planStore.get().find((p) => p.id === id);
    if (!plan) throw new MockApiError("NOT_FOUND", "Plan not found.");
    if (!this.planRight(plan.employeeId)) throw new MockApiError("FORBIDDEN", "You can't update this plan.");
    if (plan.status === "completed") throw new MockApiError("CONFLICT", "This plan is completed.");
    const value = Math.max(0, Math.min(100, Math.round(progress)));
    updateById(planStore, id, { progress: value, status: value === 100 ? "completed" : "open" });
  }

  // ===== Training (TRN-01..04) ================================================

  saveProgram(id: string | null, draft: ProgramDraft & Pick<TrainingProgram, "audience">): TrainingProgram {
    this.requireHr("manage training programs");
    const existing = id ? trainingStore.get().find((p) => p.id === id) : undefined;
    fail(validateProgram(draft, existing ? existing.participants.filter((x) => x.status === "approved").length : 1));
    const clean = { ...draft, title: draft.title.trim(), description: draft.description.trim(), provider: draft.provider.trim() };
    if (existing) {
      updateById(trainingStore, existing.id, clean);
      return trainingStore.get().find((p) => p.id === existing.id)!;
    }
    const program: TrainingProgram = { id: `tr-${nextNumber(trainingStore.get().map((p) => p.id), "tr-")}`, ...clean, status: "open", participants: [] };
    trainingStore.set((list) => [program, ...list]);
    return program;
  }

  setProgramStatus(id: string, status: TrainingProgram["status"]) {
    this.requireHr("change program status");
    const p = trainingStore.get().find((x) => x.id === id);
    if (!p) throw new MockApiError("NOT_FOUND", "Program not found.");
    const allowed: Record<TrainingProgram["status"], TrainingProgram["status"][]> = { open: ["in_progress", "cancelled"], in_progress: ["completed"], completed: [], cancelled: [] };
    if (!allowed[p.status].includes(status)) throw new MockApiError("CONFLICT", `A ${p.status.replace("_", " ")} program can't become ${status.replace("_", " ")}.`);
    updateById(trainingStore, id, { status });
  }

  private updateParticipant(programId: string, employeeId: string, patch: (x: Participant) => Participant) {
    updateById(trainingStore, programId, (p) => ({ ...p, participants: p.participants.map((x) => (x.employeeId === employeeId ? patch(x) : x)) }));
  }
  private program(id: string) {
    const p = trainingStore.get().find((x) => x.id === id);
    if (!p) throw new MockApiError("NOT_FOUND", "Program not found.");
    return p;
  }

  /** TRN-02: the signed-in person applies for an open program in their audience. */
  apply(programId: string) {
    const p = this.program(programId);
    if (p.status !== "open") throw new MockApiError("CONFLICT", "Applications are closed for this program.");
    if (p.audience !== "all" && p.audience !== this.me.category) throw new MockApiError("FORBIDDEN", "This program is for other staff.");
    if (p.participants.some((x) => x.employeeId === this.me.id && x.status !== "rejected")) throw new MockApiError("CONFLICT", "You have already applied.");
    const entry: Participant = { employeeId: this.me.id, appliedDate: DEMO_TODAY, status: "applied", assignedByHr: false, attendance: null, completed: false, certificate: null };
    updateById(trainingStore, programId, { participants: [...p.participants.filter((x) => x.employeeId !== this.me.id), entry] });
  }

  decideApplication(programId: string, employeeId: string, approve: boolean, reason = "") {
    this.requireHr("decide training applications");
    if (employeeId === this.me.id) throw new MockApiError("FORBIDDEN", "You can't decide your own application.");
    const p = this.program(programId);
    const x = p.participants.find((y) => y.employeeId === employeeId);
    if (!x || x.status !== "applied") throw new MockApiError("CONFLICT", "This application has already been decided.");
    if (approve) {
      const blocker = enrolBlocker(p, employeeId, { approvingExisting: true });
      if (blocker) throw new MockApiError("CONFLICT", blocker);
    } else if (reason.trim().length < 3) throw new MockApiError("VALIDATION", "A reason is required to reject an application.");
    this.updateParticipant(programId, employeeId, (y) => ({ ...y, status: approve ? "approved" : "rejected", decision: { by: this.me.id, date: DEMO_TODAY, reason: reason.trim() || undefined } }));
  }

  /** TRN-04: HR assigns a professional development activity. */
  assign(programId: string, employeeId: string) {
    this.requireHr("assign training");
    const p = this.program(programId);
    const blocker = enrolBlocker(p, employeeId);
    if (blocker) throw new MockApiError("CONFLICT", blocker);
    const entry: Participant = { employeeId, appliedDate: DEMO_TODAY, status: "approved", assignedByHr: true, attendance: null, completed: false, certificate: null, decision: { by: this.me.id, date: DEMO_TODAY } };
    updateById(trainingStore, programId, { participants: [...p.participants.filter((x) => x.employeeId !== employeeId), entry] });
  }

  recordAttendance(programId: string, employeeId: string, attendance: "attended" | "absent") {
    this.requireHr("record attendance");
    const p = this.program(programId);
    if (p.startDate > DEMO_TODAY) throw new MockApiError("CONFLICT", "Attendance can be recorded once the program has started.");
    const x = p.participants.find((y) => y.employeeId === employeeId);
    if (x?.status !== "approved") throw new MockApiError("CONFLICT", "Only enrolled participants have attendance.");
    this.updateParticipant(programId, employeeId, (y) => ({ ...y, attendance, ...(attendance === "absent" ? { completed: false, certificate: null } : {}) }));
  }

  /** TRN-03: completion and an optional certificate reference, once attended. */
  complete(programId: string, employeeId: string, certificate: string) {
    this.requireHr("record completion");
    const x = this.program(programId).participants.find((y) => y.employeeId === employeeId);
    if (!x) throw new MockApiError("NOT_FOUND", "Participant not found.");
    const blocker = completionBlocker(x);
    if (blocker) throw new MockApiError("CONFLICT", blocker);
    this.updateParticipant(programId, employeeId, (y) => ({ ...y, completed: true, certificate: certificate.trim() || null }));
  }
}
