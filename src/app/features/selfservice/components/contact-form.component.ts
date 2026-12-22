import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { FormFieldErrorsComponent } from '../../../shared/components/form-field-errors.component';
import { ApiError } from '../../../shared/models/api.model';
import { applyServerErrors, showErrors } from '../../../shared/utils/forms';
import { EmergencyContact, MyContact, UpdateMyContactRequest } from '../models/selfservice.model';

const PHONE = /^\+?\d{8,20}$/;
const MAX_CONTACTS = 3;

/** The only fields that employees may change themselves (SELF-02). */
@Component({
  selector: 'hrms-contact-form',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    FormFieldErrorsComponent,
  ],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <p class="note">Fields marked * are required.</p>
      @for (problem of problems(); track $index) {
        <p class="failure" role="alert">{{ problem }}</p>
      }
      <div class="hrms-form">
        <mat-form-field>
          <mat-label>Phone</mat-label>
          <input matInput type="tel" formControlName="phone" autocomplete="tel" />
          <mat-error>
            <hrms-form-field-errors [control]="form.controls.phone" [messages]="phoneMessages" />
          </mat-error>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Personal email</mat-label>
          <input matInput type="email" formControlName="personalEmail" autocomplete="email" />
          <mat-error>
            <hrms-form-field-errors [control]="form.controls.personalEmail" />
          </mat-error>
        </mat-form-field>
        <mat-form-field class="hrms-form-wide">
          <mat-label>Address</mat-label>
          <textarea
            matInput
            rows="2"
            formControlName="address"
            autocomplete="street-address"
          ></textarea>
          <mat-error>
            <hrms-form-field-errors [control]="form.controls.address" />
          </mat-error>
        </mat-form-field>
      </div>

      <h3>Emergency contacts</h3>
      @for (contact of contacts.controls; track contact; let index = $index) {
        <fieldset [formGroup]="contact">
          <legend>Emergency contact {{ index + 1 }}</legend>
          <div class="hrms-form">
            <mat-form-field>
              <mat-label>Name</mat-label>
              <input matInput formControlName="name" />
              <mat-error><hrms-form-field-errors [control]="contact.controls.name" /></mat-error>
            </mat-form-field>
            <mat-form-field>
              <mat-label>Relationship</mat-label>
              <input matInput formControlName="relationship" />
              <mat-error>
                <hrms-form-field-errors [control]="contact.controls.relationship" />
              </mat-error>
            </mat-form-field>
            <mat-form-field>
              <mat-label>Phone</mat-label>
              <input matInput type="tel" formControlName="phone" />
              <mat-error>
                <hrms-form-field-errors
                  [control]="contact.controls.phone"
                  [messages]="phoneMessages"
                />
              </mat-error>
            </mat-form-field>
          </div>
          <button
            matButton
            type="button"
            [attr.aria-label]="'Remove emergency contact ' + (index + 1)"
            (click)="remove(index)"
          >
            Remove
          </button>
        </fieldset>
      } @empty {
        <p class="note">No emergency contact yet.</p>
      }
      <div class="hrms-actions">
        @if (contacts.length < max) {
          <button matButton="outlined" type="button" (click)="add()">Add emergency contact</button>
        }
        <button matButton="filled" type="submit" [disabled]="saving()">
          {{ saving() ? 'Saving' : 'Save contact details' }}
        </button>
      </div>
    </form>
  `,
  styles: `
    h3 {
      margin: var(--hrms-space-4) 0 var(--hrms-space-2);
      font: var(--mat-sys-title-small);
    }
    fieldset {
      min-width: 0;
      margin: 0 0 var(--hrms-space-4);
      padding: 0;
      border: 0;
    }
    legend {
      margin-bottom: var(--hrms-space-3);
      padding: 0;
    }
    .note {
      color: var(--mat-sys-on-surface-variant);
    }
    .failure {
      color: var(--mat-sys-error);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactFormComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly builder = inject(NonNullableFormBuilder);

  readonly contact = input.required<MyContact>();
  readonly saving = input(false);
  /** The last failed save. */
  readonly error = input<ApiError | null>(null);
  readonly save = output<UpdateMyContactRequest>();

  readonly form = this.builder.group({
    phone: ['', [Validators.required, Validators.pattern(PHONE)]],
    personalEmail: ['', Validators.email],
    address: ['', Validators.maxLength(500)],
    emergencyContacts: this.builder.array([this.contactGroup()]),
  });
  protected readonly contacts = this.form.controls.emergencyContacts;
  protected readonly max = MAX_CONTACTS;
  protected readonly phoneMessages = {
    pattern: 'Enter 8 to 20 digits, with an optional + at the start.',
  };
  protected readonly problems = signal<string[]>([]);

  constructor() {
    effect(() => {
      const contact = this.contact();
      untracked(() => {
        this.contacts.clear();
        for (const item of contact.emergencyContacts) {
          this.contacts.push(this.contactGroup(item));
        }
        this.form.reset({
          phone: contact.phone,
          personalEmail: contact.personalEmail ?? '',
          address: contact.address ?? '',
          emergencyContacts: contact.emergencyContacts,
        });
      });
    });
    effect(() => {
      const error = this.error();
      untracked(() =>
        // A stale record is explained by the page, which offers Reload.
        this.problems.set(
          error && error.code !== 'STALE_VERSION' ? applyServerErrors(this.form, error) : [],
        ),
      );
    });
  }

  protected add(): void {
    this.contacts.push(this.contactGroup());
    this.contacts.markAsDirty();
    this.focusLast('fieldset:last-of-type input');
  }

  protected remove(index: number): void {
    this.contacts.removeAt(index);
    this.contacts.markAsDirty();
    this.focusLast('.hrms-actions button');
  }

  protected submit(): void {
    if (this.saving()) {
      return;
    }
    if (this.form.invalid) {
      showErrors(this.form, this.host.nativeElement);
      return;
    }
    const { phone, personalEmail, address, emergencyContacts } = this.form.getRawValue();
    this.save.emit({
      phone,
      personalEmail: personalEmail.trim() || null,
      address: address.trim() || null,
      emergencyContacts: emergencyContacts.map((item) => ({
        name: item.name.trim(),
        relationship: item.relationship.trim(),
        phone: item.phone,
      })),
      version: this.contact().version,
    });
  }

  private contactGroup(contact?: EmergencyContact) {
    const text = [Validators.required, Validators.pattern(/\S/)];
    return this.builder.group({
      name: [contact?.name ?? '', text],
      relationship: [contact?.relationship ?? '', text],
      phone: [contact?.phone ?? '', [Validators.required, Validators.pattern(PHONE)]],
    });
  }

  /** Keeps the keyboard position after a field appears or disappears. */
  private focusLast(selector: string): void {
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus());
  }
}
