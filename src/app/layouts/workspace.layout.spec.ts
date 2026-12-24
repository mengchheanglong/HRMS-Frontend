import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { WorkspaceLayout } from './workspace.layout';

const URL = '/api/v1/me/notifications/unread-count';

describe('WorkspaceLayout', () => {
  let visibility: DocumentVisibilityState;

  const show = (state: DocumentVisibilityState) => {
    visibility = state;
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(0);
  };

  beforeEach(() => {
    vi.useFakeTimers();
    visibility = 'visible';
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('NOT-03 asks for the unread count every 60 seconds, only while the page is visible', () => {
    const fixture = TestBed.createComponent(WorkspaceLayout);
    const server = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    vi.advanceTimersByTime(0);
    server.expectOne(URL).flush({ data: { count: 3 } });
    fixture.detectChanges();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector(
        '[aria-label="Notifications, 3 unread"]',
      ),
    ).not.toBeNull();

    vi.advanceTimersByTime(59_000);
    server.expectNone(URL);
    vi.advanceTimersByTime(1_000);
    server.expectOne(URL).flush({ data: { count: 3 } });

    show('hidden');
    vi.advanceTimersByTime(180_000);
    server.expectNone(URL);

    show('visible');
    server.expectOne(URL).flush({ data: { count: 4 } });

    fixture.destroy();
    vi.advanceTimersByTime(180_000);
    server.expectNone(URL);
  });
});
