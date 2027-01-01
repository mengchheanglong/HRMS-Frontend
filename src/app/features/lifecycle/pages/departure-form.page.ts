import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { LookupService } from '../../../core/services/lookup.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ApiError, EmployeeSummary } from '../../../shared/models/api.model';
import { DepartureType } from '../models/lifecycle.model';
import { LifecycleApi } from '../services/lifecycle.api';

@Component({
  selector: 'hrms-departure-form-page',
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
    <hrms-page-header title="Record departure" backLink="/lifecycle/departures" backLabel="Back to departures" />

    <mat-card class="card">
      <form [formGroup]="form" (ngSubmit)="submit()" class="stack">
        <mat-form-field>
          <mat-label>Employee</mat-label>
          <mat-select formControlName="employeeId">
            @for (e of employees(); track e.id) {
              <mat-option [value]="e.id">{{ e.fullName }} ({{ e.staffNo }})</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Last day of work</mat-label>
          <input matInput type="date" formControlName="departureDate" />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Departure type</mat-label>
          <mat-select formControlName="type">
            <mat-option value="RESIGNATION">Resignation</mat-option>
            <mat-option value="TERMINATION">Termination</mat-option>
            <mat-option value="CONTRACT_END">Contract end</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Reason</mat-label>
          <input matInput formControlName="reason" maxlength="500" />
        </mat-form-field>
        <button mat-flat-button color="primary" type="submit" [disabled]="saving()">Record departure & start offboarding</button>
      </form>
    </mat-card>
  `,
  styles: `
    .card { padding: 1.5rem; max-width: 640px; }
    .stack { display: flex; flex-direction: column; gap: 0.75rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DepartureFormPage implements OnInit {
  private readonly api = inject(LifecycleApi);
  private readonly lookup = inject(LookupService);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly router = inject(Router);
  private readonly snack = inject(MatSnackBar);

  readonly employees = signal<EmployeeSummary[]>([]);
  readonly saving = signal(false);

  readonly form = this.fb.group({
    employeeId: ['', Validators.required],
    departureDate: ['', Validators.required],
    type: ['RESIGNATION' as DepartureType, Validators.required],
    reason: ['', [Validators.required, Validators.maxLength(500)]],
  });

  ngOnInit(): void {
    this.lookup.employees('').subscribe((list) => this.employees.set(list));
  }

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.getRawValue();
    this.api.createDeparture({ ...v, templateId: null }).subscribe({
      next: (created) => {
        this.saving.set(false);
        this.snack.open('Departure recorded.', 'Dismiss', { duration: 3000 });
        void this.router.navigate(['/lifecycle/departures', created.id]);
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.snack.open(err.message, 'Dismiss', { duration: 5000 });
      },
    });
  }
}
