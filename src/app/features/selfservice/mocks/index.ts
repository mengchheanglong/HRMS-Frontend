import { MockEndpoint } from '../../../core/interceptors/mock.interceptor';
import { HrRequestResponse, MyProfileResponse } from '../models/selfservice.model';

/** Development answers for endpoints that are not ready. Remove each one when its endpoint is merged. */

export const employee = {
  id: 'e-1',
  staffNo: 'DEMO-E-0001',
  fullName: 'Demo Employee',
  departmentName: 'Demo Technology Unit',
  positionTitle: 'Lecturer',
};

const profile: MyProfileResponse = {
  id: employee.id,
  staffNo: employee.staffNo,
  fullName: employee.fullName,
  workEmail: 'demo.employee@example.test',
  status: 'ACTIVE',
  statusEffectiveFrom: '2025-02-03',
  department: { id: 'd-1', name: 'Demo Technology Unit' },
  position: { id: 'p-1', name: 'Lecturer' },
  supervisor: { id: 'e-9', name: 'Demo Supervisor' },
  privateContact: null,
};

const submitted: HrRequestResponse = {
  id: 'r-1',
  employee,
  category: 'CONFIRMATION_LETTER',
  subject: 'Letter for a visit',
  details: 'Please confirm that I work here.',
  state: 'SUBMITTED',
  assignedTo: null,
  responseText: null,
  file: null,
  decisionReason: null,
  createdAt: '2027-01-14T02:00:00Z',
  reviewStartedAt: null,
  closedAt: null,
};

const inReview: HrRequestResponse = {
  ...submitted,
  id: 'r-2',
  category: 'PROFILE_CORRECTION',
  subject: 'My work email is wrong',
  details: 'Please correct the spelling.',
  state: 'IN_REVIEW',
  assignedTo: { id: 'u-1', name: 'Demo HR' },
  reviewStartedAt: '2027-01-15T02:00:00Z',
};

const completed: HrRequestResponse = {
  ...inReview,
  id: 'r-3',
  category: 'CONFIRMATION_LETTER',
  subject: 'Letter for a conference',
  details: 'Please confirm my position.',
  state: 'COMPLETED',
  responseText: 'The confirmation is attached.',
  file: {
    id: 'f-1',
    fileName: 'confirmation.pdf',
    contentType: 'application/pdf',
    sizeBytes: 48000,
    uploadedAt: '2027-01-16T04:00:00Z',
  },
  closedAt: '2027-01-16T04:00:00Z',
};

/** The requester sees the state, not who reviews it. */
const own = (request: HrRequestResponse): HrRequestResponse => ({ ...request, assignedTo: null });

const page = <T>(data: T[]) => ({
  data,
  meta: { page: 0, size: 20, totalElements: data.length, totalPages: 1 },
});

export const demoRequests = [submitted, inReview].map(own);

export const SELFSERVICE_MOCKS: MockEndpoint[] = [
  { method: 'GET', path: /\/me/, body: { data: profile } },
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
  {
    method: 'GET',
    path: /\/me\/hr-requests/,
    body: page([submitted, inReview, completed].map(own)),
  },
  { method: 'POST', path: /\/me\/hr-requests/, body: { data: submitted } },
  {
    method: 'POST',
    path: /\/me\/hr-requests\/[^/]+\/withdraw/,
    body: { data: { ...submitted, state: 'WITHDRAWN', closedAt: '2027-01-15T02:00:00Z' } },
  },
  { method: 'GET', path: /\/hr-requests/, body: page([submitted, inReview]) },
  { method: 'GET', path: /\/hr-requests\/r-2/, body: { data: inReview } },
  { method: 'GET', path: /\/hr-requests\/r-3/, body: { data: completed } },
  { method: 'GET', path: /\/hr-requests\/[^/]+/, body: { data: submitted } },
  { method: 'POST', path: /\/hr-requests\/[^/]+\/take/, body: { data: inReview } },
  { method: 'POST', path: /\/hr-requests\/[^/]+\/complete/, body: { data: completed } },
  {
    method: 'POST',
    path: /\/hr-requests\/[^/]+\/reject/,
    body: {
      data: {
        ...inReview,
        state: 'REJECTED',
        decisionReason: 'Please add the correct spelling.',
        closedAt: '2027-01-16T04:00:00Z',
      },
    },
  },
];
