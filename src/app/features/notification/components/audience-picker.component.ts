import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { Option } from '../../../core/services/lookup.service';
import { EmployeePickerComponent } from '../../../shared/components/employee-picker.component';
import { FormFieldErrorsComponent } from '../../../shared/components/form-field-errors.component';
import { EmployeeSummary } from '../../../shared/models/api.model';
import { AnnouncementAudience } from '../models/notification.model';

export interface AudienceControls {
  audience: FormControl<AnnouncementAudience>;
  departmentIds: FormControl<string[]>;
  employeeIds: FormControl<string[]>;
}

/** Everyone, departments or employees. */
@Component({
  selector: 'hrms-audience-picker',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatRadioModule,
    MatSelectModule,
    EmployeePickerComponent,
    FormFieldErrorsComponent,
  ],
  template: `
    <fieldset>
      <legend>Audience (required)</legend>
      <mat-radio-group [formControl]="controls().audience" aria-label="Audience">
        <mat-radio-button value="ALL">Everyone</mat-radio-button>
        <mat-radio-button value="DEPARTMENTS">Departments</mat-radio-button>
        <mat-radio-button value="EMPLOYEES">Employees</mat-radio-button>
      </mat-radio-group>

      @if (controls().audience.value === 'DEPARTMENTS') {
        <mat-form-field>
          <mat-label>Departments</mat-label>
          <mat-select [formControl]="controls().departmentIds" multiple required>
            @for (department of departments(); track department.id) {
              <mat-option [value]="department.id">{{ department.label }}</mat-option>
            }
          </mat-select>
          @if (departmentsFailed()) {
            <mat-hint>The list could not be loaded.</mat-hint>
          }
          <mat-error>
            <hrms-form-field-errors
              [control]="controls().departmentIds"
              [messages]="{ required: 'Choose at least one department.' }"
            />
          </mat-error>
        </mat-form-field>
      }

      @if (controls().audience.value === 'EMPLOYEES') {
        <hrms-employee-picker label="Add an employee" [formControl]="search" />
        <ul aria-label="Chosen employees">
          @for (id of controls().employeeIds.value; track id) {
            <li>
              <span>{{ name(id) }}</span>
              <button
                matIconButton
                type="button"
                [attr.aria-label]="'Remove ' + name(id)"
                (click)="remove(id)"
              >
                <mat-icon>close</mat-icon>
              </button>
            </li>
          }
        </ul>
        @if (controls().employeeIds.touched && controls().employeeIds.invalid) {
          <p class="failure" role="alert">
            <hrms-form-field-errors
              [control]="controls().employeeIds"
              [messages]="{ required: 'Choose at least one employee.' }"
            />
          </p>
        }
      }
    </fieldset>
  `,
  styles: `
    fieldset {
      display: grid;
      gap: var(--hrms-space-3);
      min-width: 0;
      margin: 0;
      padding: 0;
      border: 0;
    }
    legend {
      padding: 0;
      font: var(--mat-sys-title-small);
    }
    mat-radio-group {
      display: flex;
      flex-wrap: wrap;
      gap: var(--hrms-space-3);
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .failure {
      margin: 0;
      color: var(--mat-sys-error);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AudiencePickerComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);

  readonly controls = input.required<AudienceControls>();
  readonly departments = input<readonly Option[]>([]);
  readonly departmentsFailed = input(false);

  protected readonly search = new FormControl<EmployeeSummary | null>(null);
  private readonly names = signal(new Map<string, string>());

  ngOnInit(): void {
    this.search.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((employee) => {
      if (!employee) {
        return;
      }
      this.names.update((names) =>
        new Map(names).set(employee.id, `${employee.fullName} (${employee.staffNo})`),
      );
      const control = this.controls().employeeIds;
      if (!control.value.includes(employee.id)) {
        this.update([...control.value, employee.id]);
      }
      this.search.reset();
    });
  }

  /** A saved draft holds only IDs, and the contract has no way to read the names back. */
  protected name(id: string): string {
    const earlier = this.controls().employeeIds.value.indexOf(id) + 1;
    return this.names().get(id) ?? `Employee ${earlier} (chosen earlier)`;
  }

  protected remove(id: string): void {
    this.update(this.controls().employeeIds.value.filter((item) => item !== id));
  }

  private update(ids: string[]): void {
    const control = this.controls().employeeIds;
    control.setValue(ids);
    control.markAsDirty();
    control.markAsTouched();
  }
}
