import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SelfserviceApi } from './selfservice.api';

describe('SelfserviceApi', () => {
  let api: SelfserviceApi;
  let server: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(SelfserviceApi);
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => server.verify());

  it('FR-HRMS-14-02 repeats the state parameter for several states', () => {
    api.requests({ page: 0, size: 20, state: ['SUBMITTED', 'IN_REVIEW'] }).subscribe();

    server.expectOne('/api/v1/hr-requests?page=0&size=20&state=SUBMITTED&state=IN_REVIEW');
  });

  it('FR-HRMS-14-03 sends the response text and the file as form data', async () => {
    const file = new File(['x'], 'letter.pdf', { type: 'application/pdf' });
    api.complete('r-1', 'Ready.', file).subscribe();

    const { request } = server.expectOne('/api/v1/hr-requests/r-1/complete');
    const form = request.body as FormData;
    expect(form.get('file')).toBeInstanceOf(File);
    expect((form.get('data') as Blob).type).toBe('application/json');
    expect(request.headers.has('Content-Type')).toBe(false);
  });

  it('normalizes the backend schedule array into ScheduleDay entries', () => {
    let result: unknown;
    api.schedule('2027-01-01', '2027-01-04').subscribe((value) => (result = value));

    server.expectOne('/api/v1/me/work-schedule?from=2027-01-01&to=2027-01-04').flush({
      data: [
        {
          date: '2027-01-01',
          kind: 'NON_WORKING',
          intervals: [],
          source: 'CALENDAR',
          calendarName: 'New Year',
        },
        {
          date: '2027-01-02',
          kind: 'WORKDAY',
          intervals: [{ start: '08:00:00', end: '17:00:00' }],
          source: 'PATTERN',
          calendarName: null,
        },
        {
          date: '2027-01-03',
          kind: 'NON_WORKING',
          intervals: [],
          source: 'PATTERN',
          calendarName: null,
        },
        {
          date: '2027-01-04',
          kind: 'NOT_SCHEDULED',
          intervals: [],
          source: null,
          calendarName: null,
        },
      ],
    });

    expect(result).toEqual({
      days: [
        { date: '2027-01-01', kind: 'HOLIDAY', start: null, end: null },
        { date: '2027-01-02', kind: 'WORKDAY', start: '08:00', end: '17:00' },
        { date: '2027-01-03', kind: 'OFF', start: null, end: null },
      ],
    });
  });
});
