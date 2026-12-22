import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { CreateDocumentRequest } from '../models/selfservice.model';
import { DocumentRequestFormComponent } from './document-request-form.component';

describe('DocumentRequestFormComponent', () => {
  let fixture: ComponentFixture<DocumentRequestFormComponent>;
  let sent: CreateDocumentRequest[];

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } }],
    });
    fixture = TestBed.createComponent(DocumentRequestFormComponent);
    sent = [];
    fixture.componentInstance.send.subscribe((request) => sent.push(request));
    await fixture.whenStable();
  });

  const submit = async () => {
    (fixture.nativeElement as HTMLElement).querySelector('form')?.requestSubmit();
    await fixture.whenStable();
  };
  const text = () => (fixture.nativeElement as HTMLElement).textContent;

  it('SELF-05 requires a document and a reason', async () => {
    await submit();

    expect(sent).toEqual([]);
    expect(text()).toContain('Choose a document.');
    expect(text()).toContain('Enter a reason.');
  });

  it('SELF-05 asks which document only for Other', async () => {
    const { form } = fixture.componentInstance;
    form.patchValue({ type: 'OTHER', reason: 'For a visa.' });
    await submit();
    expect(sent).toEqual([]);
    expect(text()).toContain('Name the document you need.');

    form.patchValue({ otherTypeText: 'Visa letter' });
    await submit();
    expect(sent[0].otherTypeText).toBe('Visa letter');

    form.patchValue({ type: 'CONTRACT_COPY' });
    await submit();
    expect(sent[1]).toEqual({
      type: 'CONTRACT_COPY',
      otherTypeText: null,
      reason: 'For a visa.',
    });
  });
});
