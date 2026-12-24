import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { provideRouter } from '@angular/router';
import { errorInterceptor } from '../../../core/interceptors/error.interceptor';
import { fromIsoDate, todayInPhnomPenh, toIsoDate } from '../../../shared/utils/dates';
import { MyContractResponse, MyProfileResponse } from '../models/selfservice.model';
import { MyProfilePage, weekOf } from './my-profile.page';

const profile: MyProfileResponse = {
  id: 'e-1',
  staffNo: 'KIT-0001',
  fullName: 'Demo Employee',
  khmerName: null,
  workEmail: null,
  hireDate: '2025-02-03',
  employmentType: 'FULL_TIME',
  status: 'ACTIVE',
  department: { id: 'd-1', name: 'Computer Science' },
  position: null,
  approver: null,
  contact: {
    personalEmail: null,
    phone: '+85500000000',
    address: null,
    emergencyContacts: [{ name: 'Demo Contact', relationship: 'Sister', phone: '+85500000001' }],
    version: 4,
  },
};

describe('MyProfilePage', () => {
  let fixture: ComponentFixture<MyProfilePage>;
  let server: HttpTestingController;

  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
  };
  const open = async (contract: MyContractResponse | null) => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
      ],
    });
    server = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(MyProfilePage);
    fixture.detectChanges();
    server.expectOne('/api/v1/me').flush({ data: profile });
    server.expectOne('/api/v1/me/contract').flush({ data: contract });
    await settle();
  };
  const element = () => fixture.nativeElement as HTMLElement;
  const type = (name: string, value: string) => {
    const field = element().querySelector<HTMLInputElement>(`[formcontrolname="${name}"]`);
    if (field) {
      field.value = value;
      field.dispatchEvent(new Event('input'));
    }
  };
  const submit = async () => {
    element().querySelector('form')?.requestSubmit();
    await settle();
  };

  it('SELF-01 shows the contract summary', async () => {
    await open({
      contractNo: 'C-1',
      type: 'FIXED_TERM',
      startDate: '2025-02-03',
      endDate: '2027-02-02',
      status: 'ACTIVE',
    });
    expect(element().textContent).toContain('Fixed term');
    expect(element().textContent).toContain('2 Feb 2027');
  });

  it.each([
    [0, 'Your contract ends today'],
    [1, 'Your contract ends in 1 day,'],
    [60, 'Your contract ends in 60 days'],
    [61, null],
  ])('SELF-01 with %i days left on the contract shows "%s"', async (days, expected) => {
    const end = fromIsoDate(todayInPhnomPenh()) as Date;
    end.setDate(end.getDate() + days);
    await open({
      contractNo: 'C-1',
      type: 'FIXED_TERM',
      startDate: '2025-02-03',
      endDate: toIsoDate(end),
      status: 'ACTIVE',
    });
    const notice = element().querySelector('.notice')?.textContent ?? null;
    expect(expected === null ? notice : notice?.includes(expected)).toBe(
      expected === null ? null : true,
    );
  });

  it('SELF-01 says so when there is no active contract', async () => {
    await open(null);
    expect(element().textContent).toContain('You have no active contract on record.');
  });

  it('SELF-02 edits and sends only the permitted fields', async () => {
    await open(null);
    expect(
      [...element().querySelectorAll('[formcontrolname]')].map((field) =>
        field.getAttribute('formcontrolname'),
      ),
    ).toEqual(['phone', 'personalEmail', 'address', 'name', 'relationship', 'phone']);

    type('address', 'Phnom Penh');
    await submit();

    const save = server.expectOne('/api/v1/me/contact');
    expect(save.request.body).toEqual({ ...profile.contact, address: 'Phnom Penh' });
    save.flush({ data: null });
    await settle();
    expect(fixture.componentInstance.hasUnsavedChanges()).toBe(false);
    server.expectOne('/api/v1/me');
  });

  it('SELF-02 refuses a wrong phone number', async () => {
    await open(null);
    type('phone', '12');
    await submit();

    server.expectNone('/api/v1/me/contact');
    expect(element().textContent).toContain('Enter 8 to 20 digits');
  });

  it('SELF-02 keeps what was typed when the record changed elsewhere', async () => {
    await open(null);
    type('address', 'Phnom Penh');
    await submit();
    server
      .expectOne('/api/v1/me/contact')
      .flush(
        { error: { code: 'STALE_VERSION', message: 'stale' } },
        { status: 409, statusText: 'Conflict' },
      );
    await settle();

    expect(element().textContent).toContain('Someone else changed this record.');
    expect(element().querySelector('textarea')?.value).toBe('Phnom Penh');
  });

  it('SELF-01 shows Monday to Sunday, also across a year end', () => {
    expect(weekOf('2027-01-01', 0)).toEqual({ from: '2026-12-28', to: '2027-01-03' });
    expect(weekOf('2027-01-03', 1)).toEqual({ from: '2027-01-04', to: '2027-01-10' });
  });
});
