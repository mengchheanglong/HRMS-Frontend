import { MockEndpoint } from '../../../core/interceptors/mock.interceptor';
import { DocumentRequestResponse, MyProfileResponse } from '../models/selfservice.model';

/** Development answers for endpoints that are not ready. Remove each one when its endpoint is merged. */

const employee = {
  id: 'e-1',
  staffNo: 'KIT-0001',
  fullName: 'Demo Employee',
  departmentName: 'Computer Science',
  positionTitle: 'Lecturer',
};

const profile: MyProfileResponse = {
  id: employee.id,
  staffNo: employee.staffNo,
  fullName: employee.fullName,
  khmerName: null,
  workEmail: 'demo.employee@example.invalid',
  hireDate: '2025-02-03',
  employmentType: 'FULL_TIME',
  status: 'ACTIVE',
  department: { id: 'd-1', name: 'Computer Science' },
  position: { id: 'p-1', name: 'Lecturer' },
  approver: { id: 'e-9', name: 'Demo Manager' },
  contact: {
    personalEmail: null,
    phone: '+85500000000',
    address: null,
    emergencyContacts: [{ name: 'Demo Contact', relationship: 'Sister', phone: '+85500000001' }],
    version: 1,
  },
};

const pending: DocumentRequestResponse = {
  id: 'r-1',
  employee,
  type: 'EMPLOYMENT_CERTIFICATE',
  otherTypeText: null,
  reason: 'For a bank application.',
  status: 'PENDING',
  decision: null,
  fulfilledAt: null,
  file: null,
  createdAt: '2027-01-14T02:00:00Z',
};

const approved: DocumentRequestResponse = {
  ...pending,
  id: 'r-2',
  type: 'SALARY_CERTIFICATE',
  status: 'APPROVED',
  decision: {
    decidedBy: { id: 'u-1', name: 'Demo HR' },
    decidedAt: '2027-01-12T03:00:00Z',
    reason: null,
  },
  createdAt: '2027-01-11T02:00:00Z',
};

const fulfilled: DocumentRequestResponse = {
  ...approved,
  id: 'r-3',
  type: 'OTHER',
  otherTypeText: 'Visa support letter',
  status: 'FULFILLED',
  fulfilledAt: '2027-01-13T04:00:00Z',
  file: {
    id: 'f-1',
    fileName: 'visa-support-letter.pdf',
    contentType: 'application/pdf',
    sizeBytes: 48000,
    uploadedAt: '2027-01-13T04:00:00Z',
  },
};

const page = <T>(data: T[]) => ({
  data,
  meta: { page: 0, size: 20, totalElements: data.length, totalPages: 1 },
});

export const SELFSERVICE_MOCKS: MockEndpoint[] = [
  { method: 'GET', path: /\/me/, body: { data: profile } },
  { method: 'PUT', path: /\/me\/contact/, body: { data: profile } },
  {
    method: 'GET',
    path: /\/me\/contract/,
    body: {
      data: {
        contractNo: 'C-2025-0001',
        type: 'FIXED_TERM',
        startDate: '2025-02-03',
        endDate: '2027-02-02',
        status: 'ACTIVE',
      },
    },
  },
  {
    method: 'GET',
    path: /\/me\/work-schedule/,
    body: {
      data: {
        days: [
          { date: '2027-01-11', kind: 'WORKDAY', start: '08:00', end: '17:00' },
          { date: '2027-01-12', kind: 'HOLIDAY', start: null, end: null },
          { date: '2027-01-13', kind: 'WORKDAY', start: '08:00', end: '17:00' },
          { date: '2027-01-14', kind: 'WORKDAY', start: '08:00', end: '17:00' },
          { date: '2027-01-15', kind: 'WORKDAY', start: '08:00', end: '12:00' },
          { date: '2027-01-16', kind: 'OFF', start: null, end: null },
          { date: '2027-01-17', kind: 'OFF', start: null, end: null },
        ],
      },
    },
  },
  { method: 'GET', path: /\/me\/document-requests/, body: page([pending, approved, fulfilled]) },
  { method: 'POST', path: /\/me\/document-requests/, body: { data: pending } },
  {
    method: 'POST',
    path: /\/me\/document-requests\/[^/]+\/cancel/,
    body: { data: { ...pending, status: 'CANCELLED' } },
  },
  { method: 'GET', path: /\/document-requests/, body: page([pending, approved]) },
  { method: 'GET', path: /\/document-requests\/r-2/, body: { data: approved } },
  { method: 'GET', path: /\/document-requests\/r-3/, body: { data: fulfilled } },
  { method: 'GET', path: /\/document-requests\/[^/]+/, body: { data: pending } },
  {
    method: 'POST',
    path: /\/document-requests\/[^/]+\/approve/,
    body: { data: { ...approved, id: pending.id, type: pending.type } },
  },
  {
    method: 'POST',
    path: /\/document-requests\/[^/]+\/reject/,
    body: { data: { ...pending, status: 'REJECTED', decision: approved.decision } },
  },
  {
    method: 'POST',
    path: /\/document-requests\/[^/]+\/fulfill/,
    body: { data: { ...fulfilled, id: approved.id, type: approved.type, otherTypeText: null } },
  },
];
