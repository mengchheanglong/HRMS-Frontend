import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { errorInterceptor } from '../../../core/interceptors/error.interceptor';
import { MyProfileResponse } from '../models/selfservice.model';
import { MyProfilePage, weekOf } from './my-profile.page';

const profile: MyProfileResponse = {
  id: 'e-1',
  staffNo: 'DEMO-E-0001',
  fullName: 'Demo Employee',
  workEmail: null,
  status: 'ACTIVE',
  statusEffectiveFrom: '2025-02-03',
  department: { id: 'd-1', name: 'Demo Technology Unit' },
  position: null,
  supervisor: { id: 'e-9', name: 'Demo Supervisor' },
  privateContact: 'demo@example.test',
};

describe('MyProfilePage', () => {
  it('FR-HRMS-12-01 shows the work profile and private contact, with nothing to edit', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    const server = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(MyProfilePage);
    fixture.detectChanges();
    server.expectOne('/api/v1/me').flush({ data: profile });
    server.expectOne(({ url }) => url === '/api/v1/me/work-schedule').flush({ data: { days: [] } });
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Demo Supervisor');
    expect(element.textContent).toContain('demo@example.test');
    expect(element.querySelector('input, textarea, form')).toBeNull();
    expect(element.textContent).not.toContain('Contract');
    server.verify();
  });

  it('FR-HRMS-12-02 shows Monday to Sunday, also across a year end', () => {
    expect(weekOf('2027-01-01', 0)).toEqual({ from: '2026-12-28', to: '2027-01-03' });
    expect(weekOf('2027-01-03', 1)).toEqual({ from: '2027-01-04', to: '2027-01-10' });
  });
});
