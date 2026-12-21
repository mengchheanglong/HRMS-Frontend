/**
 * Recruitment (REC), onboarding/offboarding (LIFE), performance (PERF) and
 * training (TRN) demo data. All applicants and records are fictional.
 */
import type { Employee } from "@/lib/types";
import { addDays } from "@/lib/time";
import { DEMO_TODAY, employees, personas } from "./fixtures";
import { seeded } from "./random";
import { createStore } from "./store";
import type { Decision } from "./time";

const r = seeded(777);
const active = employees.filter((e) => e.status === "active");
/** Reviewer for an employee: their department head, or HR when they are the head. */
export const managerFor = (e: Employee) =>
  active.find((m) => m.departmentId === e.departmentId && /Head of Department|Director|Operations Manager/.test(m.position) && m.id !== e.id)?.id ?? "hr";

// ---------------------------------------------------------------------------
// Recruitment
// ---------------------------------------------------------------------------
export interface JobOpening {
  id: string;
  title: string;
  departmentId: string;
  employmentType: "full_time" | "part_time";
  category: "academic" | "non_academic";
  description: string;
  status: "draft" | "published" | "closed";
  openedDate: string;
  closingDate: string | null;
}

export const jobStore = createStore<JobOpening[]>([
  { id: "job-14", title: "Lecturer, Software Engineering", departmentId: "d1", employmentType: "full_time", category: "academic", status: "published", openedDate: "2026-11-15", closingDate: "2027-01-15", description: "Teach software engineering and web development courses; supervise student projects. Master's degree required." },
  { id: "job-15", title: "Lab Technician", departmentId: "d1", employmentType: "full_time", category: "non_academic", status: "published", openedDate: "2026-11-25", closingDate: "2027-01-10", description: "Maintain computer labs, install software and support practical classes." },
  { id: "job-16", title: "Admissions Officer", departmentId: "d4", employmentType: "full_time", category: "non_academic", status: "published", openedDate: "2026-12-01", closingDate: "2027-01-20", description: "Guide prospective students through applications and organise open days." },
  { id: "job-17", title: "Senior Lecturer, Mathematics", departmentId: "d2", employmentType: "full_time", category: "academic", status: "draft", openedDate: "2026-12-18", closingDate: null, description: "Lead calculus and statistics courses. PhD preferred." },
  { id: "job-13", title: "Finance Officer", departmentId: "d4", employmentType: "full_time", category: "non_academic", status: "closed", openedDate: "2026-05-02", closingDate: "2026-06-15", description: "Process payments and maintain finance records." },
]);

export const STAGES = ["applied", "shortlisted", "interview", "offer", "hired", "rejected"] as const;
export type Stage = (typeof STAGES)[number];
export const stageLabel: Record<Stage, string> = { applied: "Applied", shortlisted: "Shortlisted", interview: "Interview", offer: "Offer", hired: "Hired", rejected: "Rejected" };

export interface Interview {
  id?: string;
  date: string;
  time: string;
  panel: string;
  notes: string;
  outcome: "pending" | "passed" | "not_passed";
}

export interface Applicant {
  id: string;
  jobId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  appliedDate: string;
  source: "Careers page" | "Referral" | "Job fair";
  stage: Stage;
  history: { stage: Stage; date: string; by: string; note?: string }[];
  cvFileName: string;
  interviews: Interview[];
  convertedEmployeeId?: string;
}

const FIRST = ["Sovann", "Chantha", "Ratana", "Sreypov", "Bunthoeun", "Kolab", "Mony", "Sophal", "Vanna", "Pisey", "Dalin", "Sotheara", "Chamroeun", "Molika", "Rachana", "Sinat", "Tola", "Vicheka", "Narith", "Sreyleak"];
const LAST = ["Ouk", "Prak", "Sam", "Hun", "Mao", "Nget", "Sar", "Tep", "Uy", "Chhim", "Long", "Chhun", "Kong", "Nuon"];
const used = new Set<string>();

let appSeq = 100;
function applicant(jobId: string, stage: Stage, appliedDate: string): Applicant {
  let first: string;
  let last: string;
  do {
    first = r.pick(FIRST);
    last = r.pick(LAST);
  } while (used.has(first + last));
  used.add(first + last);
  const path = STAGES.slice(0, Math.max(1, STAGES.indexOf(stage === "rejected" ? "shortlisted" : stage) + 1));
  const history: Applicant["history"] = path.map((s, i) => ({ stage: s, date: addDays(appliedDate, i * 4), by: i === 0 ? "Careers page" : "HR Office" }));
  if (stage === "rejected") history.push({ stage: "rejected", date: addDays(appliedDate, 9), by: "HR Office", note: "Experience below the requirement" });
  return {
    id: `APP-${++appSeq}`,
    jobId,
    firstName: first,
    lastName: last,
    email: `${first}.${last}`.toLowerCase() + "@applicant-demo.invalid",
    phone: `+855 ${r.pick(["11", "16", "81", "93"])} ${r.int(100, 999)} ${r.int(100, 999)}`,
    appliedDate,
    source: r.pick(["Careers page", "Careers page", "Referral", "Job fair"] as const),
    stage,
    history,
    cvFileName: `${first}-${last}-CV.pdf`,
    interviews:
      stage === "interview" || stage === "offer" || stage === "hired"
        ? [{ date: addDays(appliedDate, 12), time: "10:00", panel: "Head of Department, HR Officer", notes: stage === "interview" ? "" : "Strong practical answers; clear communication.", outcome: stage === "interview" ? "pending" : "passed" }]
        : [],
  };
}

function batch(jobId: string, counts: Partial<Record<Stage, number>>, from: string) {
  return Object.entries(counts).flatMap(([stage, n]) => Array.from({ length: n }, (_, i) => applicant(jobId, stage as Stage, addDays(from, i * 2 + STAGES.indexOf(stage as Stage)))));
}

const formerFinance = active.find((e) => e.position === "Finance Officer" && e.id !== personas.payroll.id);

export const applicantStore = createStore<Applicant[]>([
  ...batch("job-14", { applied: 5, shortlisted: 3, interview: 3, offer: 1 }, "2026-11-18"),
  ...batch("job-15", { applied: 3, shortlisted: 2, interview: 2 }, "2026-11-28"),
  ...batch("job-16", { applied: 5, shortlisted: 2, interview: 1, rejected: 1 }, "2026-12-03"),
  ...batch("job-13", { rejected: 3 }, "2026-05-05"),
  { ...applicant("job-13", "hired", "2026-05-08"), convertedEmployeeId: formerFinance?.id },
]);

// ---------------------------------------------------------------------------
// Onboarding and offboarding (LIFE-01..05)
// ---------------------------------------------------------------------------
export type TaskCategory = "documents" | "orientation" | "equipment" | "access" | "clearance";

export interface TemplateTask {
  title: string;
  category: TaskCategory;
  assignee: string;
  dueOffsetDays: number;
}

export interface ChecklistTemplate {
  id: string;
  name: string;
  kind: "onboarding" | "offboarding";
  tasks: TemplateTask[];
}

export const templateStore = createStore<ChecklistTemplate[]>([
  {
    id: "tpl-on-acad",
    name: "Onboarding — academic staff",
    kind: "onboarding",
    tasks: [
      { title: "Verify identity documents", category: "documents", assignee: "HR Office", dueOffsetDays: 0 },
      { title: "Verify degree certificates", category: "documents", assignee: "HR Office", dueOffsetDays: 3 },
      { title: "Sign employment contract", category: "documents", assignee: "HR Office", dueOffsetDays: 0 },
      { title: "Create HRMS account", category: "access", assignee: "System administrator", dueOffsetDays: 1 },
      { title: "Issue laptop", category: "equipment", assignee: "IT Support", dueOffsetDays: 1 },
      { title: "Issue staff ID card", category: "equipment", assignee: "HR Office", dueOffsetDays: 2 },
      { title: "Campus orientation", category: "orientation", assignee: "HR Office", dueOffsetDays: 5 },
      { title: "Department introduction and course handover", category: "orientation", assignee: "Head of Department", dueOffsetDays: 7 },
    ],
  },
  {
    id: "tpl-on-staff",
    name: "Onboarding — non-academic staff",
    kind: "onboarding",
    tasks: [
      { title: "Verify identity documents", category: "documents", assignee: "HR Office", dueOffsetDays: 0 },
      { title: "Sign employment contract", category: "documents", assignee: "HR Office", dueOffsetDays: 0 },
      { title: "Create HRMS account", category: "access", assignee: "System administrator", dueOffsetDays: 1 },
      { title: "Issue staff ID card", category: "equipment", assignee: "HR Office", dueOffsetDays: 2 },
      { title: "Campus orientation", category: "orientation", assignee: "HR Office", dueOffsetDays: 5 },
      { title: "Role training with supervisor", category: "orientation", assignee: "Line manager", dueOffsetDays: 10 },
    ],
  },
  {
    id: "tpl-off",
    name: "Offboarding — all staff",
    kind: "offboarding",
    tasks: [
      { title: "Record resignation or termination details", category: "documents", assignee: "HR Office", dueOffsetDays: -20 },
      { title: "Knowledge handover", category: "clearance", assignee: "Line manager", dueOffsetDays: -5 },
      { title: "Return laptop", category: "equipment", assignee: "IT Support", dueOffsetDays: -1 },
      { title: "Return staff ID card", category: "equipment", assignee: "HR Office", dueOffsetDays: 0 },
      { title: "Library clearance", category: "clearance", assignee: "Library", dueOffsetDays: -2 },
      { title: "Finance clearance", category: "clearance", assignee: "Finance Office", dueOffsetDays: -1 },
      { title: "Exit interview", category: "clearance", assignee: "HR Office", dueOffsetDays: -3 },
      { title: "Deactivate HRMS access on departure date", category: "access", assignee: "System administrator", dueOffsetDays: 0 },
    ],
  },
]);

export interface ChecklistTask extends TemplateTask {
  id: string;
  dueDate: string;
  status: "open" | "done" | "waived";
  completedDate?: string;
  completedBy?: string;
  waiveReason?: string;
}

export interface Checklist {
  id: string;
  /** Offboarding: set when the checklist closes before the departure date (LIFE-04). */
  deactivation?: "scheduled" | "done";
  kind: "onboarding" | "offboarding";
  employeeId: string;
  templateId: string;
  startDate: string;
  /** Offboarding only (LIFE-04). */
  departure?: { date: string; reason: string; type: "resignation" | "termination" | "contract_end" | "retirement" };
  status: "in_progress" | "completed";
  completedDate?: string;
  tasks: ChecklistTask[];
}

export function tasksFromTemplate(template: ChecklistTemplate, anchorDate: string, prefix: string): ChecklistTask[] {
  return template.tasks.map((t, i) => ({ ...t, id: `${prefix}-t${i + 1}`, dueDate: addDays(anchorDate, t.dueOffsetDays), status: "open" }));
}

const recentHires = [...active].sort((a, b) => b.hireDate.localeCompare(a.hireDate)).slice(0, 2);
const leaver = active.find((e) => e.departmentId === "d2" && e.position === "Program Assistant")!;

function seedChecklist(id: string, e: Employee, kind: Checklist["kind"], anchor: string, doneCount: number, departure?: Checklist["departure"]): Checklist {
  const template = templateStore.get().find((t) => (kind === "offboarding" ? t.kind === "offboarding" : t.id === (e.category === "academic" ? "tpl-on-acad" : "tpl-on-staff")))!;
  const tasks = tasksFromTemplate(template, anchor, id).map((t, i) =>
    i < doneCount ? { ...t, status: "done" as const, completedDate: t.dueDate, completedBy: t.assignee } : t,
  );
  return { id, kind, employeeId: e.id, templateId: template.id, startDate: kind === "onboarding" ? anchor : addDays(anchor, -21), departure, status: "in_progress", tasks };
}

export const checklistStore = createStore<Checklist[]>([
  seedChecklist("CL-031", recentHires[0], "onboarding", recentHires[0].hireDate, 5),
  seedChecklist("CL-030", recentHires[1], "onboarding", recentHires[1].hireDate, 6),
  seedChecklist("CL-032", leaver, "offboarding", "2027-01-15", 2, { date: "2027-01-15", reason: "Relocating to Battambang", type: "resignation" }),
]);

// ---------------------------------------------------------------------------
// Performance (PERF-01..06)
// ---------------------------------------------------------------------------
export interface Criterion {
  id: string;
  name: string;
  weight: number;
}

export interface ReviewCycle {
  id: string;
  name: string;
  startDate: string;
  selfDue: string;
  managerDue: string;
  status: "open" | "closed";
  weighted: boolean;
  criteria: Criterion[];
}

export const cycleStore = createStore<ReviewCycle[]>([
  {
    id: "cy-2026", name: "2026 annual review", startDate: "2026-12-01", selfDue: "2027-01-15", managerDue: "2027-01-31", status: "open", weighted: true,
    criteria: [
      { id: "c1", name: "Quality of work / teaching", weight: 40 },
      { id: "c2", name: "Goals and KPIs achieved", weight: 30 },
      { id: "c3", name: "Collaboration and service", weight: 20 },
      { id: "c4", name: "Professional development", weight: 10 },
    ],
  },
  {
    id: "cy-2025", name: "2025 annual review", startDate: "2025-12-01", selfDue: "2026-01-15", managerDue: "2026-01-31", status: "closed", weighted: true,
    criteria: [
      { id: "c1", name: "Quality of work / teaching", weight: 50 },
      { id: "c2", name: "Goals and KPIs achieved", weight: 30 },
      { id: "c3", name: "Collaboration and service", weight: 20 },
    ],
  },
]);

export interface Evaluation {
  submittedDate: string;
  scores: Record<string, number>; // criterion id → 1..5
  comment: string;
}

export interface Review {
  id: string;
  cycleId: string;
  employeeId: string;
  reviewerId: string; // employee id or "hr"
  self: Evaluation | null;
  manager: Evaluation | null;
  finalized?: { date: string; by: string };
}

function scores(criteria: Criterion[], bias: number) {
  return Object.fromEntries(criteria.map((c) => [c.id, Math.min(5, Math.max(1, Math.round(3 + bias + (r.rand() - 0.5) * 1.6)))]));
}

const [cy2026, cy2025] = cycleStore.get();
const reviews: Review[] = [];
for (const e of active) {
  const reviewerId = managerFor(e);
  const bias = (r.rand() - 0.4) * 1.4;
  if (e.hireDate < "2025-07-01") {
    reviews.push({
      id: `RV-25-${e.id}`, cycleId: cy2025.id, employeeId: e.id, reviewerId,
      self: { submittedDate: "2026-01-10", scores: scores(cy2025.criteria, bias + 0.3), comment: "Met most goals for the year." },
      manager: { submittedDate: "2026-01-25", scores: scores(cy2025.criteria, bias), comment: "Solid contribution to the department." },
      finalized: { date: "2026-02-05", by: personas.hr_admin.id },
    });
  }
  if (e.hireDate < "2026-07-01") {
    const selfDone = r.chance(0.42);
    const mgrDone = selfDone && r.chance(0.45);
    reviews.push({
      id: `RV-26-${e.id}`, cycleId: cy2026.id, employeeId: e.id, reviewerId,
      self: selfDone ? { submittedDate: addDays("2026-12-05", r.int(0, 14)), scores: scores(cy2026.criteria, bias + 0.3), comment: "Summary of 2026 achievements and goals for 2027." } : null,
      manager: mgrDone ? { submittedDate: addDays("2026-12-12", r.int(0, 8)), scores: scores(cy2026.criteria, bias), comment: "Reliable and engaged; continue developing leadership." } : null,
    });
  }
}
// A few 2026 reviews already finalized to show the full flow.
reviews.filter((rv) => rv.cycleId === "cy-2026" && rv.manager).slice(0, 3).forEach((rv) => (rv.finalized = { date: "2026-12-20", by: personas.hr_admin.id }));
export const reviewStore = createStore<Review[]>(reviews);

export function weightedScore(review: Review, cycle: ReviewCycle, source: "self" | "manager" = "manager") {
  const evaluation = review[source];
  if (!evaluation) return null;
  const total = cycle.criteria.reduce((sum, c) => sum + (evaluation.scores[c.id] ?? 0) * c.weight, 0);
  return Math.round((total / 100) * 100) / 100;
}

export interface ImprovementPlan {
  id: string;
  employeeId: string;
  reviewId: string;
  objective: string;
  dueDate: string;
  progress: number;
  status: "open" | "completed";
  owner: string;
}

const lowScorers = reviews
  .filter((rv) => rv.cycleId === "cy-2025" && (weightedScore(rv, cy2025) ?? 5) < 2.9)
  .slice(0, 3);
export const planStore = createStore<ImprovementPlan[]>(
  lowScorers.map((rv, i) => ({
    id: `IP-${i + 1}`,
    employeeId: rv.employeeId,
    reviewId: rv.id,
    objective: ["Improve course feedback scores above 3.5", "Submit lesson plans before each term", "Complete project management training"][i % 3],
    dueDate: ["2026-06-30", "2027-02-28", "2027-03-31"][i % 3],
    progress: [100, 60, 25][i % 3],
    status: i === 0 ? "completed" : "open",
    owner: rv.reviewerId,
  })),
);

// ---------------------------------------------------------------------------
// Training (TRN-01..04)
// ---------------------------------------------------------------------------
export interface Participant {
  employeeId: string;
  appliedDate?: string;
  status: "applied" | "approved" | "rejected";
  assignedByHr: boolean;
  attendance: "attended" | "absent" | null;
  completed: boolean;
  certificate: string | null;
  decision?: Decision;
}

export interface TrainingProgram {
  id: string;
  title: string;
  description: string;
  provider: string;
  startDate: string;
  endDate: string;
  capacity: number;
  audience: "all" | "academic" | "non_academic";
  status: "open" | "in_progress" | "completed" | "cancelled";
  participants: Participant[];
}

function participants(count: number, opts: { pool?: Employee[]; completed?: boolean; applied?: number }) {
  const pool = opts.pool ?? active;
  const out: Participant[] = [];
  const start = r.int(0, pool.length - 1);
  for (let i = 0; i < count; i++) {
    const e = pool[(start + i * 7) % pool.length];
    if (out.some((p) => p.employeeId === e.id)) continue;
    const pending = i < (opts.applied ?? 0);
    out.push({
      employeeId: e.id,
      status: pending ? "applied" : "approved",
      assignedByHr: !pending && i % 5 === 0,
      attendance: opts.completed ? (r.chance(0.9) ? "attended" : "absent") : null,
      completed: false,
      certificate: null,
    });
  }
  if (opts.completed) out.forEach((p) => p.attendance === "attended" && ((p.completed = true), (p.certificate = "Certificate issued")));
  return out;
}

const academics = active.filter((e) => e.category === "academic");
const staff = active.filter((e) => e.category === "non_academic");

export const trainingStore = createStore<TrainingProgram[]>([
  { id: "tr-21", title: "Leadership and communication", description: "Two-day workshop on feedback, meetings and team communication.", provider: "Internal — HR Office", startDate: "2027-01-07", endDate: "2027-01-08", capacity: 24, audience: "all", status: "open", participants: participants(21, { applied: 3 }) },
  { id: "tr-22", title: "IT security awareness", description: "Phishing, passwords and safe handling of student data.", provider: "Internal — IT Services", startDate: "2027-01-12", endDate: "2027-01-12", capacity: 40, audience: "all", status: "open", participants: participants(18, { applied: 2 }) },
  { id: "tr-23", title: "Outcome-based teaching workshop", description: "Designing assessments aligned with course learning outcomes.", provider: "Academic Affairs", startDate: "2027-02-03", endDate: "2027-02-05", capacity: 20, audience: "academic", status: "open", participants: participants(9, { pool: academics, applied: 4 }) },
  { id: "tr-19", title: "First aid certification", description: "Practical first aid with certificate valid for two years.", provider: "Fictional Safety Training Center", startDate: "2026-11-12", endDate: "2026-11-13", capacity: 16, audience: "all", status: "completed", participants: participants(16, { completed: true }) },
  { id: "tr-18", title: "Spreadsheets for administration", description: "Formulas, pivot tables and data validation for office staff.", provider: "Internal — Finance Office", startDate: "2026-10-20", endDate: "2026-10-21", capacity: 15, audience: "non_academic", status: "completed", participants: participants(12, { pool: staff, completed: true }) },
]);

export const isFutureOrToday = (iso: string) => iso >= DEMO_TODAY;
