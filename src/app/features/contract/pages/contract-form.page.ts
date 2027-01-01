import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { LookupService } from '../../../core/services/lookup.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ApiError, EmployeeSummary } from '../../../shared/models/api.model';
import { AppointmentResponse } from '../../employment/models/employment.model';
import { EmploymentApi } from '../../employment/services/employment.api';
import { ContractApi } from '../services/contract.api';

@Component({
  selector: 'hrms-contract-form-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSnackBarModule,
    PageHeaderComponent,
  ],
  template: `
    <hrms-page-header
      [title]="previousContractId() ? 'New successor contract' : 'New contract'"
      backLink="/contracts"
      backLabel="Back to contracts"
    />

    <mat-card class="form-card">
      <form [formGroup]="form" (ngSubmit)="submit()" class="form-grid">
        <mat-form-field>
          <mat-label>Employee</mat-label>
          <mat-select formControlName="employeeId" (selectionChange)="loadAppointments($event.value)">
            @for (e of employees(); track e.id) {
              <mat-option [value]="e.id">{{ e.fullName }} ({{ e.staffNo }})</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field>
          <mat-label>Appointment</mat-label>
          <mat-select formControlName="appointmentId">
            @for (a of appointments(); track a.id) {
              <mat-option [value]="a.id">
                {{ a.position.name }} ({{ a.startDate }} — {{ a.endDate ?? 'Open' }}) [{{ a.state }}]
              </mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field>
          <mat-label>Contract type</mat-label>
          <input matInput formControlName="contractType" maxlength="40" placeholder="e.g. Fixed-term 1 year" />
        </mat-form-field>

        <mat-form-field>
          <mat-label>Start date (YYYY-MM-DD)</mat-label>
          <input matInput type="date" formControlName="startDate" />
        </mat-form-field>

        <mat-form-field>
          <mat-label>End date (leave empty for open-ended)</mat-label>
          <input matInput type="date" formControlName="endDate" />
        </mat-form-field>

        <div class="actions">
          <button mat-flat-button color="primary" type="submit" [disabled]="saving()">
            {{ saving() ? 'Saving...' : 'Create draft' }}
          </button>
        </div>
      </form>
    </mat-card>
  `,
  styles: `
    .form-card {
      padding: 1.5rem;
      max-width: 720px;
    }
    .form-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 1rem;
    }
    .actions {
      grid-column: 1 / -1;
      display: flex;
      justify-content: flex-end;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContractFormPage implements OnInit {
  private readonly api = inject(ContractApi);
  private readonly lookup = inject(LookupService);
  private readonly employmentApi = inject(EmploymentApi);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly snack = inject(MatSnackBar);

  readonly employees = signal<EmployeeSummary[]>([]);
  readonly appointments = signal<AppointmentResponse[]>([]);
  readonly previousContractId = signal<string | null>(null);
  readonly saving = signal(false);

  readonly form = this.fb.group({
    employeeId: ['', Validators.required],
    appointmentId: ['', Validators.required],
    contractType: ['', [Validators.required, Validators.maxLength(40)]],
    startDate: ['', Validators.required],
    endDate: [''],
  });

  ngOnInit(): void {
    this.lookup.employees('').subscribe((list) => this.employees.set(list));
    const prevId = this.route.snapshot.queryParamMap.get('previousContractId');
    const empId = this.route.snapshot.queryParamMap.get('employeeId');
    if (prevId) {
      this.previousContractId.set(prevId);
    }
    if (empId) {
      this.form.controls.employeeId.setValue(empId);
      this.loadAppointments(empId);
    }
  }

  loadAppointments(employeeId: string): void {
    if (!employeeId) {
      this.appointments.set([]);
      return;
    }
    this.employmentApi.list({ employeeId, page: 0, size: 50 }).subscribe((res) => {
      this.appointments.set(res.data);
      const current = res.data.find((a) => a.state === 'CURRENT');
      if (current && !this.form.controls.appointmentId.value) {
        this.form.controls.appointmentId.setValue(current.id);
      }
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const v = this.form.getRawValue();
    this.api
      .create({
        employeeId: v.employeeId,
        appointmentId: v.appointmentId,
        contractType: v.contractType,
        startDate: v.startDate,
        endDate: v.endDate || null,
        previousContractId: this.previousContractId(),
        correctionReason: null,
        version: null,
      })
      .subscribe({
        next: (created) => {
          this.saving.set(false);
          this.snack.open('Draft contract created.', 'Dismiss', { duration: 3000 });
          void this.router.navigate(['/contracts', created.id]);
        },
        error: (err: ApiError) => {
          this.saving.set(false);
          this.snack.open(err.message, 'Dismiss', { duration: 5000 });
        },
      });
  }
}
