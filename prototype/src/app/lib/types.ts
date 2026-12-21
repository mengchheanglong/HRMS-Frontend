// Shared domain types for the KIT HRMS frontend prototype.
// These mirror the logical data groups in SRS §4.2 and will be aligned
// with the agreed OpenAPI contracts before backend integration.

export type RoleId =
  | "hr_admin"
  | "manager"
  | "employee"
  | "payroll"
  | "system_admin"
  | "management";

export type StaffCategory = "academic" | "non_academic";
export type EmploymentType = "full_time" | "part_time";
export type EmploymentStatus = "active" | "inactive";
export type ContractType = "permanent" | "fixed_term" | "probation";
export type AttendanceToday = "present" | "absent" | "leave" | "not_scheduled";

export interface Department {
  id: string;
  name: string;
  shortName: string;
  /** Employee id of the department manager (ORG-01). */
  managerId?: string;
  archived?: boolean;
}

export interface EmergencyContact {
  name: string;
  relationship: string;
  phone: string;
}

export interface StatusChange {
  effectiveDate: string; // ISO date
  status: EmploymentStatus;
  reason: string;
  recordedBy: string;
}

export interface Assignment {
  effectiveDate: string;
  departmentId: string;
  position: string;
  note: string;
}

export interface Contract {
  id: string;
  type: ContractType;
  startDate: string;
  endDate: string | null;
  /** Non-compensation employment terms only. Compensation terms are payroll-restricted (CON-02). */
  terms: string;
  status: "active" | "ended";
}

export interface Qualification {
  degree: string;
  field: string;
  institution: string;
  year: number;
  highest: boolean;
}

export interface Subject {
  code: string;
  name: string;
}

export interface Certification {
  name: string;
  issuer: string;
  issuedDate: string;
  expiryDate: string | null;
}

export interface AcademicProfile {
  rank: LecturerRank;
  rankEffectiveDate: string;
  qualifications: Qualification[];
  subjects: Subject[];
  certifications: Certification[];
}

export type LecturerRank =
  | "Assistant Lecturer"
  | "Lecturer"
  | "Senior Lecturer"
  | "Associate Professor";

export interface StaffDocument {
  id: string;
  name: string;
  category: string;
  fileType: "PDF" | "Image";
  sizeKb: number;
  uploadedDate: string;
}

export interface Employee {
  id: string; // system-generated staff ID (EMP-01)
  firstName: string;
  lastName: string;
  /** Khmer-script name, demonstrating Unicode support (SRS §4.1). */
  nameKh?: string;
  email: string;
  phone: string;
  address: string;
  departmentId: string;
  position: string;
  category: StaffCategory;
  employmentType: EmploymentType;
  status: EmploymentStatus;
  hireDate: string;
  emergencyContact: EmergencyContact;
  statusHistory: StatusChange[];
  assignments: Assignment[];
  contracts: Contract[];
  academic?: AcademicProfile;
  documents: StaffDocument[];
  attendanceToday: AttendanceToday;
}

export type RequestKind = "leave" | "overtime" | "document";

export interface PendingRequest {
  id: string;
  kind: RequestKind;
  employeeId: string;
  summary: string;
  submittedDate: string;
  /** Why this request is in the HR queue (assigned or fallback approver). */
  assignment: string;
  href: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  publishedDate: string;
  audience: string;
}

export interface Vacancy {
  id: string;
  title: string;
  departmentId: string;
  status: "published" | "draft" | "closed";
  applicants: number;
  inInterview: number;
}
