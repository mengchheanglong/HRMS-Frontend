import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { LookupService } from '../../../core/services/lookup.service';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError, EmployeeSummary } from '../../../shared/models/api.model';
import { WorkPatternResponse } from '../models/attendance.model';
import { AttendanceApi } from '../services/attendance.api';

@Component({
  selector: 'hrms-work-schedule-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSnackBarModule,
    MatTableModule,
    PageHeaderComponent,
    StatusChipComponent,
    ErrorStateComponent,
  ],
  template: `
    <hrms-page-header title="Work schedules" subtitle="Manage work patterns and employee schedule assignments." />

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load work patterns.'" (retry)="load()" />
    } @else {
      <div class="grid">
        <mat-card class="card">
          <h3>Create standard Mon–Fri pattern</h3>
          <form [formGroup]="patternForm" (ngSubmit)="createPattern()" class="stack">
            <mat-form-field>
              <mat-label>Pattern name</mat-label>
              <input matInput formControlName="name" maxlength="120" />
            </mat-form-field>
            <div class="row">
              <mat-form-field><mat-label>Morning start</mat-label><input matInput type="time" formControlName="mStart" /></mat-form-field>
              <mat-form-field><mat-label>Morning end</mat-label><input matInput type="time" formControlName="mEnd" /></mat-form-field>
            </div>
            <div class="row">
              <mat-form-field><mat-label>Afternoon start</mat-label><input matInput type="time" formControlName="aStart" /></mat-form-field>
              <mat-form-field><mat-label>Afternoon end</mat-label><input matInput type="time" formControlName="aEnd" /></mat-form-field>
            </div>
            <button mat-flat-button color="primary" type="submit" [disabled]="saving()">Create pattern</button>
          </form>
        </mat-card>

        <mat-card class="card">
          <h3>Assign pattern to employee</h3>
          <form [formGroup]="assignForm" (ngSubmit)="assign()" class="stack">
            <mat-form-field>
              <mat-label>Employee</mat-label>
              <mat-select formControlName="employeeId">
                @for (e of employees(); track e.id) {
                  <mat-option [value]="e.id">{{ e.fullName }} ({{ e.staffNo }})</mat-option>
                }
              </mat-select>
            </mat-form-field>
            <mat-form-field>
              <mat-label>Work pattern</mat-label>
              <mat-select formControlName="workPatternId">
                @for (p of patterns(); track p.id) {
                  @if (p.status === 'ACTIVE') {
                    <mat-option [value]="p.id">{{ p.name }} ({{ p.weeklyMinutes }} min/wk)</mat-option>
                  }
                }
              </mat-select>
            </mat-form-field>
            <mat-form-field>
              <mat-label>Valid from</mat-label>
              <input matInput type="date" formControlName="validFrom" />
            </mat-form-field>
            <button mat-flat-button color="primary" type="submit" [disabled]="saving()">Assign schedule</button>
          </form>
        </mat-card>
      </div>

      <mat-card class="table-card">
        <h3>Work patterns</h3>
        <table mat-table [dataSource]="patterns()" class="full-width">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Name</th>
            <td mat-cell *matCellDef="let p">{{ p.name }}</td>
          </ng-container>
          <ng-container matColumnDef="weekly">
            <th mat-header-cell *matHeaderCellDef>Weekly minutes</th>
            <td mat-cell *matCellDef="let p">{{ p.weeklyMinutes }}</td>
          </ng-container>
          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Status</th>
            <td mat-cell *matCellDef="let p"><hrms-status-chip [status]="p.status" /></td>
          </ng-container>
          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let p">
              @if (p.status === 'ACTIVE') {
                <button mat-button color="warn" type="button" (click)="deactivate(p.id)">Deactivate</button>
              }
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="cols"></tr>
          <tr mat-row *matRowDef="let row; columns: cols"></tr>
        </table>
      </mat-card>
    }
  `,
  styles: `
    .loading { display: flex; justify-content: center; padding: 2rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 1.5rem; margin-bottom: 1.5rem; }
    .card, .table-card { padding: 1.25rem; }
    .stack { display: flex; flex-direction: column; gap: 0.75rem; }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
    .full-width { width: 100%; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorkSchedulePage implements OnInit {
  private readonly api = inject(AttendanceApi);
  private readonly lookup = inject(LookupService);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly snack = inject(MatSnackBar);

  readonly cols = ['name', 'weekly', 'status', 'actions'];
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly patterns = signal<WorkPatternResponse[]>([]);
  readonly employees = signal<EmployeeSummary[]>([]);

  readonly patternForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    mStart: ['08:00', Validators.required],
    mEnd: ['12:00', Validators.required],
    aStart: ['13:00', Validators.required],
    aEnd: ['17:00', Validators.required],
  });

  readonly assignForm = this.fb.group({
    employeeId: ['', Validators.required],
    workPatternId: ['', Validators.required],
    validFrom: ['', Validators.required],
  });

  ngOnInit(): void {
    this.lookup.employees('').subscribe((list) => this.employees.set(list));
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listPatterns().subscribe({
      next: (list) => {
        this.patterns.set(list);
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  createPattern(): void {
    if (this.patternForm.invalid) return;
    this.saving.set(true);
    const v = this.patternForm.getRawValue();
    const days = [1, 2, 3, 4, 5].map((dayOfWeek) => ({
      dayOfWeek,
      intervals: [
        { start: v.mStart, end: v.mEnd },
        { start: v.aStart, end: v.aEnd },
      ],
    }));
    this.api.createPattern({ name: v.name, days }).subscribe({
      next: () => {
        this.saving.set(false);
        this.patternForm.patchValue({ name: '' });
        this.snack.open('Work pattern created.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.snack.open(err.message, 'Dismiss', { duration: 5000 });
      },
    });
  }

  assign(): void {
    if (this.assignForm.invalid) return;
    this.saving.set(true);
    const v = this.assignForm.getRawValue();
    this.api
      .assignSchedule({
        employeeId: v.employeeId,
        workPatternId: v.workPatternId,
        validFrom: v.validFrom,
        validTo: null,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.snack.open('Schedule assigned.', 'Dismiss', { duration: 3000 });
          this.load();
        },
        error: (err: ApiError) => {
          this.saving.set(false);
          this.snack.open(err.message, 'Dismiss', { duration: 5000 });
        },
      });
  }

  deactivate(id: string): void {
    this.api.deactivatePattern(id).subscribe({
      next: () => {
        this.snack.open('Pattern deactivated.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }
}
