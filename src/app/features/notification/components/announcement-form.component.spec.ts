import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DateAdapter, MAT_DATE_FORMATS, MATERIAL_ANIMATIONS } from '@angular/material/core';
import { HRMS_DATE_FORMATS, HrmsDateAdapter } from '../../../shared/utils/dates';
import { AnnouncementRequest } from '../models/notification.model';
import { AnnouncementFormComponent } from './announcement-form.component';

describe('AnnouncementFormComponent', () => {
  let fixture: ComponentFixture<AnnouncementFormComponent>;
  let saved: AnnouncementRequest[];

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        { provide: DateAdapter, useClass: HrmsDateAdapter },
        { provide: MAT_DATE_FORMATS, useValue: HRMS_DATE_FORMATS },
      ],
    });
    fixture = TestBed.createComponent(AnnouncementFormComponent);
    saved = [];
    fixture.componentInstance.save.subscribe((request) => saved.push(request));
    await fixture.whenStable();
  });

  const submit = async () => {
    (fixture.nativeElement as HTMLElement).querySelector('form')?.requestSubmit();
    await fixture.whenStable();
  };
  const text = () => (fixture.nativeElement as HTMLElement).textContent;
  const form = () => fixture.componentInstance.form;

  it('NOT-04 requires a title and a message', async () => {
    await submit();

    expect(saved).toEqual([]);
    expect(text()).toContain('Enter a title.');
    expect(text()).toContain('Enter a message.');
  });

  it.each([
    ['DEPARTMENTS', 'departmentIds', 'Choose at least one department.'],
    ['EMPLOYEES', 'employeeIds', 'Choose at least one employee.'],
  ] as const)('NOT-04 needs an audience for %s', async (audience, control, message) => {
    form().patchValue({ title: 'Title', body: 'Text', audience });
    await submit();

    expect(saved).toEqual([]);
    expect(text()).toContain(message);

    form().controls[control].setValue(['id-1']);
    await submit();

    expect(saved).toHaveLength(1);
    expect(saved[0][control]).toEqual(['id-1']);
  });

  it('NOT-04 sends only the chosen audience and keeps the picked day', async () => {
    form().patchValue({
      title: '  Title  ',
      body: 'Text',
      audience: 'ALL',
      departmentIds: ['left-over'],
      expiresOn: new Date(2027, 0, 31),
    });
    await submit();

    expect(saved[0]).toEqual({
      title: 'Title',
      body: 'Text',
      audience: 'ALL',
      departmentIds: [],
      employeeIds: [],
      expiresOn: '2027-01-31',
    });
  });
});
