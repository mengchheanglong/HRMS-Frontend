import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { of, throwError } from 'rxjs';
import { API_URL } from '../app/core/config/api';
import { SessionStore } from '../app/core/services/session.store';
import { notifications } from '../app/features/notification/mocks';
import { demoRequests, employee } from '../app/features/selfservice/mocks';
import { CreateHrRequest } from '../app/features/selfservice/models/selfservice.model';
import { ApiError } from '../app/shared/models/api.model';
import { CurrentUserResponse } from '../app/shared/models/session.model';
import { todayInPhnomPenh } from '../app/shared/utils/dates';
import { FEATURE_MOCKS } from './mocks';

const user: CurrentUserResponse = {
  id: 'demo-staff',
  username: 'demo',
  displayName: employee.fullName,
  employee,
  roles: [],
  permissions: [],
  employmentActive: true,
  mustChangePassword: false,
};

const reply = (data: unknown) => of(new HttpResponse({ body: { data } }));
const page = (data: unknown[]) =>
  of(
    new HttpResponse({
      body: {
        data,
        meta: { page: 0, size: 20, totalElements: data.length, totalPages: data.length ? 1 : 0 },
      },
    }),
  );

function sampleData() {
  const date = todayInPhnomPenh();
  const schedule = {
    date,
    kind: 'WORKDAY',
    intervals: [{ start: '08:00', end: '17:00' }],
    source: 'PATTERN',
    calendarName: null,
    exceptionReason: null,
  };
  const day = {
    employee,
    workDate: date,
    schedule,
    effectiveIn: null as string | null,
    effectiveOut: null as string | null,
    elapsedMinutes: null,
    deductedMinutes: null,
    workMinutes: null,
    status: 'NOT_CHECKED_IN',
    flags: [],
    pendingCorrection: false,
    events: [],
    corrections: [],
  };
  const tasks = ['Review the staff handbook', 'Collect your staff card'].map((title, i) => ({
    id: 'task-' + i,
    checklistId: 'list-1',
    employee,
    title,
    category: 'ONBOARDING',
    assignee: { id: user.id, name: user.displayName },
    dueDate: date,
    status: 'PENDING',
    overdue: false,
    completedBy: null,
    completedAt: null as string | null,
    waiveReason: null,
    note: null,
    version: 1,
  }));
  const balances = ['Annual leave', 'Sick leave'].map((name, i) => ({
    id: 'balance-' + i,
    employee,
    leaveType: { id: 'type-' + i, name },
    year: Number(date.slice(0, 4)),
    availableDays: i ? '5' : '14',
    requested: '0',
    used: i ? '0' : '4',
    opening: i ? '5' : '18',
    adjusted: '0',
  }));
  return {
    day,
    tasks,
    balances,
    requests: structuredClone(demoRequests),
    notices: structuredClone(notifications),
  };
}

// Object identity keeps normal accounts on the normal HTTP path, even with a matching username.
let samples: ReturnType<typeof sampleData> | undefined;
const intercept: HttpInterceptorFn = (request, next) => {
  if (inject(SessionStore).user() !== user) return next(request);
  const path = request.url.slice(API_URL.length);
  const method = request.method;
  if (method === 'POST' && path === '/auth/logout') {
    samples = undefined;
    return reply(null);
  }
  const { day, tasks, balances, requests, notices } = (samples ??= sampleData());
  const now = new Date().toISOString();
  if (method === 'GET') {
    switch (path) {
      case '/me/work-schedule':
        return reply([day.schedule]);
      case '/me/attendance':
        return reply([day]);
      case '/me/leave-balances':
        return reply(balances);
      case '/me/checklist-tasks': {
        const status = request.params.get('status');
        return page(tasks.filter((t) => !status || t.status === status));
      }
      case '/me/hr-requests': {
        const states = request.params.getAll('state');
        return page(requests.filter((r) => !states || states.includes(r.state)));
      }
      case '/me/notifications':
        return page(notices);
      case '/me/notifications/unread-count':
        return reply({ count: notices.filter((n) => !n.read).length });
      case '/me/leave-requests':
      case '/me/attendance/corrections':
      case '/me/overtime-requests':
      case '/me/documents':
      case '/leave-cancellations':
        return reply([]);
      case '/leave-requests':
      case '/overtime-requests':
        return page([]);
    }
    const fixture = FEATURE_MOCKS.find(
      (m) => m.method === method && m.path.exec(path)?.[0] === path,
    );
    if (fixture) return of(new HttpResponse({ body: structuredClone(fixture.body) }));
  }
  if (method === 'POST') {
    if (path === '/me/hr-requests') {
      const { category, subject, details } = request.body as CreateHrRequest;
      const created = {
        ...demoRequests[0],
        id: crypto.randomUUID(),
        category,
        subject,
        details,
        createdAt: now,
      };
      requests.unshift(created);
      return reply(created);
    }
    const withdrawn = requests.find((r) => path === '/me/hr-requests/' + r.id + '/withdraw');
    if (withdrawn) {
      withdrawn.state = 'WITHDRAWN';
      withdrawn.closedAt = now;
      return reply(withdrawn);
    }
    const task = tasks.find((t) => path === '/checklist-tasks/' + t.id + '/complete');
    if (task) {
      task.status = 'COMPLETED';
      task.completedAt = now;
      return reply(task);
    }
    if (path.startsWith('/me/notifications/')) {
      for (const n of notices) {
        if (path === '/me/notifications/read-all' || path === '/me/notifications/' + n.id + '/read')
          n.read = true;
      }
      return reply(null);
    }
  }
  if (
    (method === 'GET' && path === '/me/attendance/today') ||
    (method === 'POST' && ['/me/attendance/check-in', '/me/attendance/check-out'].includes(path))
  ) {
    if (path.endsWith('/check-in')) {
      day.effectiveIn = now;
      day.status = 'CHECKED_IN';
    }
    if (path.endsWith('/check-out')) {
      day.effectiveOut = now;
      day.status = 'PRESENT';
    }
    return reply({
      day,
      canCheckIn: !day.effectiveIn,
      canCheckOut: !!day.effectiveIn && !day.effectiveOut,
      serverTime: now,
    });
  }
  // Never forward an unsupported demo action to a live API.
  return throwError(
    () =>
      new ApiError(400, {
        code: 'DEMO_ONLY',
        message: 'This action is unavailable in the demo.',
        fieldErrors: [],
        requestId: null,
        timestamp: null,
      }),
  );
};

export const demo = { user, intercept };
