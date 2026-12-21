/**
 * Fictional demonstration data for the KIT HRMS prototype.
 *
 * Aggregates follow 04-engineering/demo-fixtures.json (100 active staff:
 * 58 academic, 42 non-academic; attendance 80/3/7/10). Every person, phone
 * number and email below is generated and fictional. Emails use the reserved
 * `.invalid` domain. Do not replace with real staff data (NFR-08).
 *
 * Generation is seeded so the server render and browser render match.
 */
import type {
  AcademicProfile,
  Announcement,
  Certification,
  Contract,
  Department,
  Employee,
  EmploymentType,
  LecturerRank,
  Qualification,
  StaffCategory,
  StaffDocument,
  Subject,
} from "@/lib/types";

export const DEMO_TODAY = "2026-12-21";
export const CONTRACT_REMINDER_LEAD_DAYS = 60; // proposed; configurable per CON-05

export const departments: Department[] = [
  { id: "d1", name: "Computing & Technology", shortName: "Computing" },
  { id: "d2", name: "General Education", shortName: "Gen. Education" },
  { id: "d3", name: "Academic Affairs", shortName: "Academic Affairs" },
  { id: "d4", name: "Administration", shortName: "Administration" },
  { id: "d5", name: "Campus Operations", shortName: "Campus Ops" },
];

// ---------------------------------------------------------------------------
// Seeded random helpers
// ---------------------------------------------------------------------------
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261221);
const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
const chance = (p: number) => rand() < p;
const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
/** Fisher–Yates with the seeded generator (engine-independent, unlike sort-based shuffles). */
function shuffle<T>(list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const pad = (n: number, len = 2) => String(n).padStart(len, "0");
const isoDate = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

// Romanized → Khmer script name parts (fictional combinations).
const FAMILY: [string, string][] = [
  ["Sok", "សុខ"], ["Chan", "ចាន់"], ["Kim", "គីម"], ["Heng", "ហេង"],
  ["Lim", "លីម"], ["Meas", "មាស"], ["Keo", "កែវ"], ["Phan", "ផាន"],
  ["Ros", "រស់"], ["Seng", "សេង"], ["Touch", "ទូច"], ["Vann", "វ៉ាន់"],
  ["Yim", "យឹម"], ["Ly", "លី"], ["Chea", "ជា"], ["Oum", "អ៊ុំ"],
  ["Pich", "ពេជ្រ"], ["Nhem", "ញឹម"],
];
const GIVEN: [string, string][] = [
  ["Dara", "ដារ៉ា"], ["Sophea", "សុភា"], ["Vibol", "វិបុល"], ["Channary", "ចន្ទនារី"],
  ["Rithy", "រិទ្ធី"], ["Sreymom", "ស្រីមុំ"], ["Visal", "វិសាល"], ["Bopha", "បុប្ផា"],
  ["Piseth", "ពិសិដ្ឋ"], ["Malis", "ម្លិះ"], ["Sokha", "សុខា"], ["Kanha", "កញ្ញា"],
  ["Veasna", "វាសនា"], ["Navy", "ណាវី"], ["Rotha", "រដ្ឋា"], ["Sothea", "សុធា"],
  ["Leakena", "លក្ខិណា"], ["Chenda", "ចិន្តា"], ["Makara", "មករា"], ["Nimol", "និមល"],
  ["Panha", "បញ្ញា"], ["Seyha", "សីហា"], ["Thida", "ធីតា"], ["Vuthy", "វុទ្ធី"],
  ["Kosal", "កុសល"], ["Lina", "លីណា"], ["Sambath", "សម្បត្តិ"], ["Davin", "ដាវីន"],
  ["Raksmey", "រស្មី"],
];

const INSTITUTIONS = [
  "Mekong Institute of Technology",
  "Angkor University of Science",
  "Bassac Graduate School",
  "Tonle Sap University",
  "Southeast Asia Polytechnic",
];

const FIELDS: Record<string, string[]> = {
  d1: ["Computer Science", "Information Technology", "Software Engineering", "Data Science"],
  d2: ["Mathematics", "English Language Teaching", "Physics", "Khmer Literature"],
  d3: ["Education", "Educational Management", "Curriculum Studies"],
};

const SUBJECTS: Record<string, Subject[]> = {
  d1: [
    { code: "CS101", name: "Programming Fundamentals" },
    { code: "CS201", name: "Data Structures" },
    { code: "CS230", name: "Database Systems" },
    { code: "CS240", name: "Web Development" },
    { code: "CS310", name: "Software Engineering" },
    { code: "CS320", name: "Computer Networks" },
    { code: "CS350", name: "Mobile App Development" },
    { code: "CS410", name: "Machine Learning" },
  ],
  d2: [
    { code: "GE101", name: "Academic English" },
    { code: "GE110", name: "Khmer Studies" },
    { code: "GE120", name: "Calculus I" },
    { code: "GE130", name: "General Physics" },
    { code: "GE140", name: "Statistics" },
    { code: "GE150", name: "Critical Thinking" },
  ],
  d3: [
    { code: "ED201", name: "Research Methods" },
    { code: "ED210", name: "Teaching and Learning" },
    { code: "GE160", name: "Professional Communication" },
  ],
};

const CERTS: Record<string, [string, string][]> = {
  d1: [["CCNA", "Cisco"], ["Cloud Practitioner", "AWS"], ["Scrum Master (PSM I)", "Scrum.org"]],
  d2: [["IELTS Academic", "British Council"], ["TESOL Certificate", "Fictional TESOL Board"]],
  d3: [["Higher Education Teaching Certificate", "Internal programme"]],
};

// ---------------------------------------------------------------------------
// Staffing plan per department (matches demo-fixtures.json counts)
// ---------------------------------------------------------------------------
interface Slot {
  departmentId: string;
  category: StaffCategory;
  position: string;
  persona?: [string, string];
  partTime?: boolean;
}

function slots(departmentId: string, category: StaffCategory, position: string, count: number, partTime = 0): Slot[] {
  return Array.from({ length: count }, (_, i) => ({
    departmentId,
    category,
    position,
    partTime: i >= count - partTime,
  }));
}

const A: StaffCategory = "academic";
const N: StaffCategory = "non_academic";

const plan: Slot[] = [
  // Computing & Technology — 30 academic, 8 non-academic
  { departmentId: "d1", category: A, position: "Head of Department", persona: ["Dara", "Sok"] },
  ...slots("d1", A, "Program Coordinator", 1),
  ...slots("d1", A, "Senior Lecturer", 6),
  { departmentId: "d1", category: A, position: "Lecturer", persona: ["Visal", "Meas"] },
  ...slots("d1", A, "Lecturer", 21, 6),
  { departmentId: "d1", category: N, position: "Systems Administrator", persona: ["Rithy", "Heng"] },
  ...slots("d1", N, "IT Support Officer", 2),
  ...slots("d1", N, "Lab Technician", 3),
  ...slots("d1", N, "Network Engineer", 1),
  ...slots("d1", N, "Department Assistant", 1),
  // General Education — 18 academic, 4 non-academic
  ...slots("d2", A, "Head of Department", 1),
  ...slots("d2", A, "Program Coordinator", 1),
  ...slots("d2", A, "Senior Lecturer", 4),
  ...slots("d2", A, "Lecturer", 12, 4),
  ...slots("d2", N, "Program Assistant", 2),
  ...slots("d2", N, "Library Officer", 1),
  ...slots("d2", N, "Department Assistant", 1),
  // Academic Affairs — 10 academic, 5 non-academic
  ...slots("d3", A, "Head of Department", 1),
  ...slots("d3", A, "Quality Assurance Lead", 1),
  ...slots("d3", A, "Senior Lecturer", 2),
  ...slots("d3", A, "Lecturer", 6, 2),
  ...slots("d3", N, "Registrar Officer", 2),
  ...slots("d3", N, "Academic Affairs Officer", 2),
  ...slots("d3", N, "Student Records Officer", 1),
  // Administration — 15 non-academic
  { departmentId: "d4", category: N, position: "Director of Administration", persona: ["Sambath", "Ros"] },
  { departmentId: "d4", category: N, position: "HR Manager", persona: ["Sophea", "Chan"] },
  ...slots("d4", N, "HR Officer", 2),
  ...slots("d4", N, "Finance Manager", 1),
  { departmentId: "d4", category: N, position: "Finance Officer", persona: ["Channary", "Lim"] },
  ...slots("d4", N, "Finance Officer", 1),
  ...slots("d4", N, "Admissions Officer", 2),
  ...slots("d4", N, "Executive Assistant", 1),
  ...slots("d4", N, "Procurement Officer", 1),
  ...slots("d4", N, "Communications Officer", 1),
  ...slots("d4", N, "Compliance Officer", 1),
  ...slots("d4", N, "Accountant", 1),
  ...slots("d4", N, "Receptionist", 1, 1),
  // Campus Operations — 10 non-academic
  ...slots("d5", N, "Operations Manager", 1),
  ...slots("d5", N, "Facilities Officer", 2),
  ...slots("d5", N, "Maintenance Technician", 2),
  ...slots("d5", N, "Security Officer", 2),
  ...slots("d5", N, "Transport Coordinator", 1),
  ...slots("d5", N, "Dormitory Officer", 1),
  ...slots("d5", N, "Grounds Supervisor", 1, 1),
];

// Former staff — retained for history (EMP-05), not counted as active.
const formerPlan: (Slot & { leftOn: string; reason: string })[] = [
  { departmentId: "d1", category: A, position: "Lecturer", leftOn: "2025-08-31", reason: "Resignation" },
  { departmentId: "d2", category: A, position: "Senior Lecturer", leftOn: "2025-12-31", reason: "Retirement" },
  { departmentId: "d4", category: N, position: "Admissions Officer", leftOn: "2026-03-31", reason: "Fixed-term contract ended" },
  { departmentId: "d5", category: N, position: "Maintenance Technician", leftOn: "2026-06-15", reason: "Resignation" },
];

// ---------------------------------------------------------------------------
// Builders
// ---------------------------------------------------------------------------
const usedNames = new Set(plan.filter((s) => s.persona).map((s) => s.persona!.join(" ")));

function makeName(persona?: [string, string]) {
  if (persona) {
    const [first, last] = persona;
    const kh = `${FAMILY.find((f) => f[0] === last)![1]} ${GIVEN.find((g) => g[0] === first)![1]}`;
    return { firstName: first, lastName: last, nameKh: kh };
  }
  for (;;) {
    const [given, givenKh] = pick(GIVEN);
    const [family, familyKh] = pick(FAMILY);
    const key = `${given} ${family}`;
    if (usedNames.has(key)) continue;
    usedNames.add(key);
    return { firstName: given, lastName: family, nameKh: `${familyKh} ${givenKh}` };
  }
}

const phone = () => `+855 ${pick(["12", "15", "17", "70", "77", "89", "96"])} ${int(100, 999)} ${int(100, 999)}`;

function rankFor(position: string): LecturerRank {
  if (position === "Head of Department") return chance(0.6) ? "Associate Professor" : "Senior Lecturer";
  if (position === "Senior Lecturer") return "Senior Lecturer";
  if (position === "Program Coordinator" || position === "Quality Assurance Lead")
    return chance(0.5) ? "Senior Lecturer" : "Lecturer";
  return chance(0.25) ? "Assistant Lecturer" : "Lecturer";
}

function makeAcademic(departmentId: string, position: string, hireYear: number, persona?: boolean): AcademicProfile {
  const rank = persona ? "Lecturer" : rankFor(position);
  const fields = FIELDS[departmentId];
  const field = pick(fields);
  const bachelorYear = Math.min(hireYear - 2, int(2000, 2016));
  const qualifications: Qualification[] = [
    { degree: "Bachelor's degree", field, institution: pick(INSTITUTIONS), year: bachelorYear, highest: false },
  ];
  const senior = rank === "Associate Professor" || rank === "Senior Lecturer";
  if (persona || senior || chance(0.85)) {
    qualifications.push({
      degree: "Master's degree", field: pick(fields), institution: pick(INSTITUTIONS),
      year: bachelorYear + int(2, 4), highest: false,
    });
  }
  if (rank === "Associate Professor" || (senior && chance(0.35))) {
    qualifications.push({
      degree: "Doctorate (PhD)", field, institution: pick(INSTITUTIONS),
      year: qualifications[qualifications.length - 1].year + int(3, 5), highest: false,
    });
  }
  qualifications[qualifications.length - 1].highest = true;

  const pool = SUBJECTS[departmentId];
  const subjects: Subject[] = persona
    ? pool.filter((s) => s.name === "Web Development" || s.name === "Database Systems")
    : shuffle(pool).slice(0, int(2, 3));

  const certs: Certification[] = [];
  const certPool = CERTS[departmentId];
  const certCount = persona ? 2 : int(0, 2);
  for (let i = 0; i < Math.min(certCount, certPool.length); i++) {
    const [name, issuer] = certPool[i];
    const issuedYear = int(2021, 2025);
    certs.push({
      name, issuer,
      issuedDate: isoDate(issuedYear, int(1, 12), int(1, 28)),
      expiryDate: name.includes("Teaching") ? null : isoDate(issuedYear + 3, int(1, 12), int(1, 28)),
    });
  }

  return {
    rank,
    rankEffectiveDate: isoDate(Math.min(2026, Math.max(hireYear, 2019) + int(0, 2)), int(1, 9), 1),
    qualifications,
    subjects,
    certifications: certs,
  };
}

function makeDocuments(id: string, category: StaffCategory, hireDate: string): StaffDocument[] {
  const docs: StaffDocument[] = [
    { id: `${id}-doc1`, name: "Curriculum vitae.pdf", category: "CV", fileType: "PDF", sizeKb: int(120, 480), uploadedDate: hireDate },
    { id: `${id}-doc2`, name: "National ID (copy).jpg", category: "Identification", fileType: "Image", sizeKb: int(300, 900), uploadedDate: hireDate },
  ];
  if (category === "academic") {
    docs.push({ id: `${id}-doc3`, name: "Highest degree certificate.pdf", category: "Qualification", fileType: "PDF", sizeKb: int(200, 700), uploadedDate: hireDate });
  }
  return docs;
}

interface Draft extends Omit<Employee, "id" | "contracts" | "documents" | "statusHistory" | "assignments"> {
  slot: Slot;
  leftOn?: string;
  leftReason?: string;
}

function makeDraft(slot: Slot, former?: { leftOn: string; reason: string }): Draft {
  const name = makeName(slot.persona);
  const isLeader = /Head|Director|Manager/.test(slot.position);
  const hireYear = former ? int(2016, 2022) : isLeader ? int(2014, 2019) : int(2015, 2026);
  const hireMonth = hireYear === 2026 ? int(1, 10) : int(1, 12);
  const hireDate = isoDate(hireYear, hireMonth, 1);
  const employmentType: EmploymentType = slot.partTime ? "part_time" : "full_time";
  return {
    slot,
    ...name,
    email: `${name.firstName}.${name.lastName}`.toLowerCase() + "@kit-hrms-demo.invalid",
    phone: phone(),
    address: pick(["Kirirom, Kampong Speu", "Chbar Mon, Kampong Speu", "Phnom Penh", "Oudong, Kampong Speu"]),
    departmentId: slot.departmentId,
    position: slot.position,
    category: slot.category,
    employmentType,
    status: former ? "inactive" : "active",
    hireDate,
    emergencyContact: {
      name: `${pick(GIVEN)[0]} ${name.lastName}`,
      relationship: pick(["Spouse", "Parent", "Sibling"]),
      phone: phone(),
    },
    academic: slot.category === "academic" ? makeAcademic(slot.departmentId, slot.position, hireYear, Boolean(slot.persona)) : undefined,
    attendanceToday: "not_scheduled",
    leftOn: former?.leftOn,
    leftReason: former?.reason,
  };
}

const drafts: Draft[] = [
  ...plan.map((s) => makeDraft(s)),
  ...formerPlan.map((s) => makeDraft(s, s)),
];

// Staff IDs are assigned in hire-date order, as a system sequence would.
const ordered = [...drafts].sort((a, b) => (a.hireDate < b.hireDate ? -1 : a.hireDate > b.hireDate ? 1 : 0));

// Contracts expiring inside the reminder window (CON-05).
const EXPIRING_END_DATES = ["2027-01-04", "2027-01-11", "2027-01-20", "2027-02-05", "2027-02-15"];

export const employees: Employee[] = ordered.map((d, index) => {
  const id = `STF-${pad(index + 1, 4)}`;
  const { slot: _slot, leftOn, leftReason, ...rest } = d; // eslint-disable-line @typescript-eslint/no-unused-vars
  const hireYear = Number(d.hireDate.slice(0, 4));

  // Contracts: long-serving full-time staff moved from an initial fixed-term
  // contract to a permanent one (CON-03 history); others are fixed-term.
  const inactive = d.status === "inactive";
  const terms = d.employmentType === "full_time" ? "Full-time, 40 hours per week" : "Part-time, teaching hours as scheduled";
  const contracts: Contract[] = [];
  if (hireYear < 2024 && d.employmentType === "full_time" && !inactive) {
    const converted = `${hireYear + 2}${d.hireDate.slice(4)}`;
    contracts.push(
      { id: `${id}-c1`, type: "fixed_term", startDate: d.hireDate, endDate: converted, terms: "Initial fixed-term appointment", status: "ended" },
      { id: `${id}-c2`, type: "permanent", startDate: converted, endDate: null, terms, status: "active" },
    );
  } else {
    contracts.push({
      id: `${id}-c1`, type: "fixed_term", startDate: d.hireDate,
      endDate: inactive ? leftOn! : d.employmentType === "part_time" ? "2027-07-31" : "2027-12-31",
      terms, status: inactive ? "ended" : "active",
    });
  }

  const statusHistory: Employee["statusHistory"] = [
    { effectiveDate: d.hireDate, status: "active", reason: "Hired", recordedBy: "HR Office" },
  ];
  if (inactive) {
    statusHistory.push({ effectiveDate: leftOn!, status: "inactive", reason: leftReason!, recordedBy: "HR Office" });
  }

  const assignments: Employee["assignments"] = [
    { effectiveDate: d.hireDate, departmentId: d.departmentId, position: d.position, note: "Initial assignment" },
  ];
  if (d.position === "Senior Lecturer" && hireYear < 2022) {
    assignments.unshift({
      effectiveDate: isoDate(hireYear + 3, 9, 1), departmentId: d.departmentId, position: "Senior Lecturer", note: "Promotion",
    });
    assignments[1] = { ...assignments[1], position: "Lecturer" };
  }

  return {
    ...rest,
    id,
    contracts,
    statusHistory,
    assignments,
    documents: makeDocuments(id, d.category, d.hireDate),
  };
});

// Exactly five active contracts end inside the reminder window.
let expiringAssigned = 0;
for (const e of [...employees].reverse()) {
  if (expiringAssigned >= EXPIRING_END_DATES.length) break;
  const active = e.contracts.find((c) => c.status === "active");
  if (
    e.status === "active" && active?.type === "fixed_term" &&
    !EXPIRING_END_DATES.includes(active.endDate ?? "") &&
    !/Head|Director|Manager/.test(e.position) &&
    !["Dara Sok", "Visal Meas", "Rithy Heng", "Sambath Ros", "Sophea Chan", "Channary Lim"].includes(`${e.firstName} ${e.lastName}`)
  ) {
    active.endDate = EXPIRING_END_DATES[expiringAssigned++];
  }
}

// ---------------------------------------------------------------------------
// Today's attendance — mutually exclusive daily statuses (ATT-04)
// 10 part-time staff not scheduled; 90 scheduled = 80 present, 3 absent, 7 leave.
// ---------------------------------------------------------------------------
const byPosition = (dept: string, position: string) =>
  employees.find((e) => e.departmentId === dept && e.position === position && e.status === "active")!;

const opsManager = byPosition("d5", "Operations Manager");
{
  const active = employees.filter((e) => e.status === "active");
  const partTime = active.filter((e) => e.employmentType === "part_time");
  partTime.slice(0, 10).forEach((e) => (e.attendanceToday = "not_scheduled"));
  const scheduled = active.filter((e) => !partTime.slice(0, 10).includes(e));
  scheduled.forEach((e) => (e.attendanceToday = "present"));
  // Operations Manager is on approved leave today (explains HR fallback approvals below).
  const leave: Employee[] = [opsManager];
  const absent: Employee[] = [];
  const pool = scheduled.filter((e) => e !== opsManager && !/Head|Director|HR Manager/.test(e.position));
  for (let i = 0; leave.length < 7; i += 11) leave.push(pool[i % pool.length]);
  for (let i = 5; absent.length < 3; i += 17) {
    const e = pool[i % pool.length];
    if (!leave.includes(e) && !absent.includes(e)) absent.push(e);
  }
  leave.forEach((e) => (e.attendanceToday = "leave"));
  absent.forEach((e) => (e.attendanceToday = "absent"));
}

// Department managers (ORG-01)
departments[0].managerId = byPosition("d1", "Head of Department").id;
departments[1].managerId = byPosition("d2", "Head of Department").id;
departments[2].managerId = byPosition("d3", "Head of Department").id;
departments[3].managerId = byPosition("d4", "Director of Administration").id;
departments[4].managerId = opsManager.id;

const findByName = (first: string, last: string) =>
  employees.find((e) => e.firstName === first && e.lastName === last)!;

/** Demo personas used by the mock role selector. */
export const personas = {
  hr_admin: findByName("Sophea", "Chan"),
  manager: findByName("Dara", "Sok"),
  employee: findByName("Visal", "Meas"),
  payroll: findByName("Channary", "Lim"),
  system_admin: findByName("Rithy", "Heng"),
  management: findByName("Sambath", "Ros"),
} as const;

export const announcements: Announcement[] = [
  {
    id: "an-3", title: "2026 performance self-evaluations are open",
    body: "Self-evaluations for the 2026 review cycle are due by 15 January 2027.",
    publishedDate: "2026-12-18", audience: "All staff",
  },
  {
    id: "an-2", title: "Draft 2027 holiday calendar for review",
    body: "Department heads can review the proposed holiday calendar until 28 December.",
    publishedDate: "2026-12-16", audience: "Managers",
  },
  {
    id: "an-1", title: "Orientation for January new hires",
    body: "Orientation for staff joining in January is planned for 5 January 2027.",
    publishedDate: "2026-12-12", audience: "Managers & HR",
  },
];

export const unreadNotificationCount = 4;
