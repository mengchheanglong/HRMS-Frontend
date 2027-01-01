import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Permissions } from '../../../core/config/permissions';
import { SessionStore } from '../../../core/services/session.store';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { AttendanceDayResponse } from '../models/attendance.model';
import { AttendanceApi } from '../services/attendance.api';

@Component({
  selector: 'hrms-attendance-detail-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    PageHeaderComponent,
    StatusChipComponent,
    ErrorStateComponent,
    HrmsDateTimePipe,
  ],
  template: `
    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load day detail.'" (retry)="load()" />
    } @else if (day(); as d) {
      <hrms-page-header
        [title]="d.employee.fullName + ' — ' + d.workDate"
        backLink="/attendance"
        backLabel="Back to attendance"
      >
        <hrms-status-chip [status]="d.status" />
      </hrms-page-header>

      <div class="grid">
        <mat-card class="card">
          <h3>Summary</h3>
          <p>Effective in: <strong>{{ d.effectiveIn | hrmsDateTime }}</strong></p>
          <p>Effective out: <strong>{{ d.effectiveOut | hrmsDateTime }}</strong></p>
          <p>Work minutes: <strong>{{ d.workMinutes ?? '—' }}</strong> (elapsed: {{ d.elapsedMinutes ?? '—' }}, deducted: {{ d.deductedMinutes ?? '—' }})</p>
          <p>Flags: {{ d.flags.length ? d.flags.join(', ') : 'None' }}</p>

          <h4>Original events</h4>
          @for (ev of d.events ?? []; track ev.id) {
            <p>{{ ev.type }} — {{ ev.occurredAt | hrmsDateTime }}</p>
          } @empty {
            <p>No check-in/out events recorded.</p>
          }
        </mat-card>

        @if (canDirectCorrect()) {
          <mat-card class="card">
            <h3>Direct HR correction</h3>
            <form [formGroup]="form" (ngSubmit)="saveDirect()" class="stack">
              <mat-checkbox formControlName="noAttendance">Mark as no attendance</mat-checkbox>
              @if (!form.controls.noAttendance.value) {
                <div class="row">
                  <mat-form-field>
                    <mat-label>Check-in</mat-label>
                    <input matInput type="time" formControlName="checkIn" />
                  </mat-form-field>
                  <mat-form-field>
                    <mat-label>Check-out</mat-label>
                    <input matInput type="time" formControlName="checkOut" />
                  </mat-form-field>
                </div>
              }
              <mat-form-field>
                <mat-label>Reason</mat-label>
                <input matInput formControlName="reason" maxlength="500" />
              </mat-form-field>
              <button mat-flat-button color="primary" type="submit" [disabled]="saving()">Apply correction</button>
            </form>
          </mat-card>
        }
      </div>
    }
  `,
  styles: `
    .loading { display: flex; justify-content: center; padding: 2rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 1.5rem; }
    .card { padding: 1.25rem; }
    .stack { display: flex; flex-direction: column; gap: 0.75rem; }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttendanceDetailPage implements OnInit {
  readonly employeeId = input.required<string>();
  readonly date = input.required<string>();

  private readonly api = inject(AttendanceApi);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly session = inject(SessionStore);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly day = signal<AttendanceDayResponse | null>(null);
  readonly canDirectCorrect = () => this.session.hasAny([Permissions.ATTENDANCE_CORRECT]);

  readonly form = this.fb.group({
    noAttendance: [false],
    checkIn: ['08:00'],
    checkOut: ['17:00'],
    reason: ['', [Validators.required, Validators.maxLength(500)]],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.dayDetail(this.employeeId(), this.date()).subscribe({
      next: (d) => {
        this.day.set(d);
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  saveDirect(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const v = this.form.getRawValue();
    this.api
      .directCorrection({
        employeeId: this.employeeId(),
        workDate: this.date(),
        checkIn: v.noAttendance ? null : v.checkIn || null,
        checkOut: v.noAttendance ? null : v.checkOut || null,
        noAttendance: v.noAttendance,
        reason: v.reason,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.form.patchValue({ reason: '' });
          this.snack.open('Direct correction applied.', 'Dismiss', { duration: 3000 });
          this.load();
        },
        error: (err: ApiError) => {
          this.saving.set(false);
          this.snack.open(err.message, 'Dismiss', { duration: 5000 });
        },
      });
  }
}
