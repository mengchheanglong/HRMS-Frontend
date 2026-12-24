import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { CreateHrRequest } from '../models/selfservice.model';
import { HrRequestFormComponent } from './hr-request-form.component';

describe('HrRequestFormComponent', () => {
  let fixture: ComponentFixture<HrRequestFormComponent>;
  let sent: CreateHrRequest[];

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } }],
    });
    fixture = TestBed.createComponent(HrRequestFormComponent);
    sent = [];
    fixture.componentInstance.send.subscribe((request) => sent.push(request));
    await fixture.whenStable();
  });

  const submit = async () => {
    (fixture.nativeElement as HTMLElement).querySelector('form')?.requestSubmit();
    await fixture.whenStable();
  };
  const text = () => (fixture.nativeElement as HTMLElement).textContent;

  it('FR-HRMS-14-01 requires a category, a subject and details', async () => {
    await submit();

    expect(sent).toEqual([]);
    expect(text()).toContain('Choose a category.');
    expect(text()).toContain('Enter a subject.');
    expect(text()).toContain('Enter the details.');
  });

  it('FR-HRMS-14-01 refuses details over 4,000 characters', async () => {
    fixture.componentInstance.form.setValue({
      category: 'OTHER_HR',
      subject: 'Subject',
      details: 'x'.repeat(4001),
    });
    await submit();

    expect(sent).toEqual([]);
  });

  it('FR-HRMS-14-01 sends the same key again, so a repeat creates no second request', async () => {
    fixture.componentInstance.form.setValue({
      category: 'PROFILE_CORRECTION',
      subject: ' Wrong name ',
      details: 'Please correct it.',
    });
    await submit();
    await submit();

    expect(sent).toHaveLength(2);
    expect(sent[0]).toMatchObject({ category: 'PROFILE_CORRECTION', subject: 'Wrong name' });
    expect(sent[0].requestKey).toBeTruthy();
    expect(sent[1].requestKey).toBe(sent[0].requestKey);
  });
});
