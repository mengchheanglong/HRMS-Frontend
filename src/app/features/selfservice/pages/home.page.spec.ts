import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SessionStore } from '../../../core/services/session.store';
import { HomePage } from './home.page';

type User = Parameters<SessionStore['setUser']>[0];

describe('HomePage', () => {
  let fixture: ComponentFixture<HomePage>;
  let server: HttpTestingController;

  const open = (isEmployee: boolean) => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    TestBed.inject(SessionStore).setUser({
      username: 'demo',
      displayName: 'Demo Employee',
      employmentActive: true,
      permissions: [],
      employee: isEmployee ? { id: 'e-1', fullName: 'Demo Employee' } : null,
    } as unknown as User);
    server = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(HomePage);
    fixture.detectChanges();
  };
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
  };
  const tile = (name: string) =>
    (fixture.nativeElement as HTMLElement).querySelector(`section[aria-label="${name}"]`);
  const one = (path: string) => server.expectOne((request) => request.url === `/api/v1${path}`);

  it('FR-HRMS-12-01 keeps the other tiles when one fails', async () => {
    open(true);
    one('/me/leave-balances').flush(null, { status: 500, statusText: 'Error' });
    const requests = one('/me/hr-requests');
    expect(requests.request.params.get('size')).toBe('3');
    requests.flush({
      data: [{ id: 'r-1', subject: 'Employment letter', state: 'IN_REVIEW' }],
      meta: { page: 0, size: 1, totalElements: 2, totalPages: 2 },
    });
    one('/me/checklist-tasks').flush({
      data: [
        { id: 't-2', title: 'Return the laptop', dueDate: '2027-02-01', overdue: false },
        { id: 't-1', title: 'Sign the handbook', dueDate: '2027-01-04', overdue: true },
      ],
      meta: { page: 0, size: 20, totalElements: 2, totalPages: 1 },
    });
    one('/me/announcements').flush({
      data: [{ id: 'a-1', title: 'Orientation', publishedAt: '2027-01-12T03:00:00Z' }],
      meta: { page: 0, size: 3, totalElements: 1, totalPages: 1 },
    });
    await settle();

    expect(tile('My tasks')?.textContent).toMatch(/Sign the handbook.*Overdue.*Return the laptop/s);
    expect(tile('Announcements')?.textContent).toContain('Orientation');
    expect(tile('Leave balance')?.textContent).toContain('This could not be loaded.');
    expect(tile('My requests')?.textContent).toContain('2 open');
    expect(tile('My requests')?.textContent).toMatch(/Employment letter.*In review/s);

    tile('Leave balance')?.querySelector('button')?.click();
    await settle();
    one('/me/leave-balances').flush({
      data: [{ id: 'b-1', leaveType: { id: 'l-1', name: 'Demo annual' }, availableDays: '7.50' }],
    });
    await settle();
    expect(tile('Leave balance')?.textContent).toContain('7.5 days');
  });

  it('FR-HRMS-12-01 hides the employee tiles from an account without an employee', async () => {
    open(false);
    await settle();

    expect(tile('Today')).toBeNull();
    expect(tile('Leave balance')).toBeNull();
    expect(tile('My requests')).toBeNull();
    expect(tile('My tasks')).not.toBeNull();
    expect(tile('Announcements')).not.toBeNull();
    expect(tile('Notifications')).not.toBeNull();
    server.expectNone((request) => request.url === '/api/v1/me/leave-balances');
    server.expectNone((request) => request.url === '/api/v1/me/work-schedule');
    server.expectNone((request) => request.url === '/api/v1/me/hr-requests');
  });
});
