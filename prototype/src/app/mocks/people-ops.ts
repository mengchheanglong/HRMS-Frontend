/** Promotion/transfer requests (PROM) and HR document requests (SELF-05). Fictional. */
import type { Employee } from "@/lib/types";
import { employees, personas } from "./fixtures";
import { createStore } from "./store";
import type { Decision } from "./time";

const active = employees.filter((e) => e.status === "active");
const find = (dept: string, position: string, skip = 0) => active.filter((e) => e.departmentId === dept && e.position === position)[skip]!;

export interface MovementRequest {
  id: string;
  kind: "promotion" | "transfer";
  employeeId: string;
  from: { departmentId: string; position: string };
  to: { departmentId: string; position: string };
  effectiveDate: string;
  reason: string;
  requestedBy: string; // employee id
  requestedDate: string;
  status: "pending" | "approved" | "rejected" | "applied";
  decision?: Decision;
  appliedDate?: string;
  /** Salary changes are approved separately by payroll (PROM-04). */
  salaryAdjustment: "not_required" | "awaiting_payroll" | "recorded_by_payroll";
}

function move(
  id: string,
  e: Employee,
  kind: MovementRequest["kind"],
  to: { departmentId: string; position: string },
  effectiveDate: string,
  status: MovementRequest["status"],
  extra: Partial<MovementRequest> = {},
): MovementRequest {
  return {
    id,
    kind,
    employeeId: e.id,
    from: { departmentId: e.departmentId, position: e.position },
    to,
    effectiveDate,
    reason: "",
    requestedBy: personas.manager.id,
    requestedDate: "2026-12-01",
    status,
    salaryAdjustment: kind === "promotion" ? "awaiting_payroll" : "not_required",
    ...extra,
  };
}

const lecturerD1 = active.filter((e) => e.departmentId === "d1" && e.position === "Lecturer" && e.employmentType === "full_time" && e.id !== personas.employee.id)[3];
const labTech = find("d1", "Lab Technician", 1);
const registrar = find("d3", "Registrar Officer");
const itSupport = find("d1", "IT Support Officer");

export const movementStore = createStore<MovementRequest[]>([
  move("MV-2026-021", lecturerD1, "promotion", { departmentId: "d1", position: "Senior Lecturer" }, "2027-01-01", "pending", {
    reason: "Completed PhD and led two curriculum reviews in 2026.",
    requestedDate: "2026-12-14",
  }),
  move("MV-2026-019", labTech, "transfer", { departmentId: "d3", position: "Student Records Officer" }, "2026-12-15", "approved", {
    reason: "Internal application approved by both departments.",
    requestedBy: personas.manager.id,
    requestedDate: "2026-11-25",
    decision: { by: personas.hr_admin.id, date: "2026-11-28" },
  }),
  move("MV-2026-014", registrar, "transfer", { departmentId: "d4", position: "Admissions Officer" }, "2026-11-01", "rejected", {
    reason: "Staff request to support admissions.",
    requestedBy: departmentsManager("d3"),
    requestedDate: "2026-10-10",
    decision: { by: personas.hr_admin.id, date: "2026-10-15", reason: "Registrar team is under capacity until March." },
  }),
  {
    ...move("MV-2026-008", itSupport, "promotion", { departmentId: "d1", position: "IT Support Officer" }, "2026-09-01", "applied", {
      reason: "Promotion from IT Support Assistant after probation review.",
      requestedDate: "2026-08-05",
      decision: { by: personas.hr_admin.id, date: "2026-08-12" },
      appliedDate: "2026-09-01",
      salaryAdjustment: "recorded_by_payroll",
    }),
    from: { departmentId: "d1", position: "IT Support Assistant" },
  },
]);

function departmentsManager(dept: string) {
  return active.find((e) => e.departmentId === dept && /Head|Director|Manager/.test(e.position))?.id ?? personas.manager.id;
}

export interface DocumentRequest {
  id: string;
  employeeId: string;
  type: string;
  reason: string;
  submittedDate: string;
  status: "pending" | "approved" | "rejected" | "fulfilled";
  decision?: Decision;
  fulfilment?: { date: string; by: string; fileName: string };
}

export const DOCUMENT_TYPES = ["Employment verification letter", "Work experience certificate", "Copy of employment contract", "Visa support letter"];

const d2Lecturer = active.find((e) => e.departmentId === "d2" && e.position === "Lecturer" && e.employmentType === "full_time")!;
const pick = (i: number) => active[(i * 13 + 5) % active.length];

export const documentRequestStore = createStore<DocumentRequest[]>([
  { id: "DR-2026-0031", employeeId: d2Lecturer.id, type: "Employment verification letter", reason: "Bank loan application", submittedDate: "2026-12-17", status: "pending" },
  { id: "DR-2026-0029", employeeId: pick(1).id, type: "Visa support letter", reason: "Conference travel in February", submittedDate: "2026-12-10", status: "approved", decision: { by: personas.hr_admin.id, date: "2026-12-11" } },
  { id: "DR-2026-0027", employeeId: pick(2).id, type: "Work experience certificate", reason: "Scholarship application", submittedDate: "2026-12-02", status: "fulfilled", decision: { by: personas.hr_admin.id, date: "2026-12-03" }, fulfilment: { date: "2026-12-04", by: personas.hr_admin.id, fileName: "Work experience certificate.pdf" } },
  { id: "DR-2026-0024", employeeId: pick(3).id, type: "Copy of employment contract", reason: "Personal records", submittedDate: "2026-11-20", status: "fulfilled", decision: { by: personas.hr_admin.id, date: "2026-11-21" }, fulfilment: { date: "2026-11-21", by: personas.hr_admin.id, fileName: "Employment contract copy.pdf" } },
  { id: "DR-2026-0020", employeeId: pick(4).id, type: "Employment verification letter", reason: "Apartment rental", submittedDate: "2026-11-05", status: "rejected", decision: { by: personas.hr_admin.id, date: "2026-11-06", reason: "Duplicate of DR-2026-0019, already fulfilled." } },
]);
