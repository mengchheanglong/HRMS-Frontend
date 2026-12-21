/** Departments and positions (ORG-01..04). Fictional demo structure. */
import type { Department, StaffCategory } from "@/lib/types";
import { departments as seedDepartments, employees } from "./fixtures";
import { createStore } from "./store";

export interface Position {
  id: string;
  title: string;
  departmentId: string;
  category: StaffCategory;
  description: string;
  status: "active" | "archived";
}

export const departmentStore = createStore<Department[]>(seedDepartments.map((d) => ({ ...d })));

function describe(title: string) {
  if (/Head of Department/.test(title)) return "Leads the department's academic programs, staff and quality.";
  if (/Lecturer/.test(title)) return "Teaches assigned subjects, supervises students and contributes to curriculum work.";
  if (/Coordinator|Lead/.test(title)) return "Coordinates programs, schedules and quality processes for the department.";
  if (/Director|Manager/.test(title)) return "Manages the unit's staff, budget priorities and daily operations.";
  if (/Technician|Engineer|Administrator|IT/.test(title)) return "Maintains systems, labs and technical services for staff and students.";
  if (/HR|Finance|Accountant|Procurement|Compliance/.test(title)) return "Handles administrative records and processes for the institute.";
  return "Supports the department's daily operations and services.";
}

const seen = new Map<string, Position>();
for (const e of employees) {
  const key = `${e.departmentId}|${e.position}`;
  if (!seen.has(key)) {
    seen.set(key, {
      id: `pos-${seen.size + 1}`,
      title: e.position,
      departmentId: e.departmentId,
      category: e.category,
      description: describe(e.position),
      status: "active",
    });
  }
}

export const positionStore = createStore<Position[]>([
  ...seen.values(),
  { id: "pos-r1", title: "Research Assistant", departmentId: "d1", category: "academic", description: "Supports funded research projects. Currently unfilled.", status: "active" },
  { id: "pos-r2", title: "Data Entry Clerk", departmentId: "d4", category: "non_academic", description: "Retired role; duties moved to Registrar Officers.", status: "archived" },
]);
