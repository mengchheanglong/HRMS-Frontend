import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { AttendanceDayResponse, CorrectionResponse, TodayResponse } from '../models/attendance.model';
import { AttendanceApi } from '../services/attendance.api';

@Component({
  selector: 'hrms-my-attendance-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatTableModule,
    PageHeaderComponent,
    StatusChipComponent,
    ErrorStateComponent,
    HrmsDateTimePipe,
  ],
  template: `
    <hrms-page-header title="My attendance" subtitle="Daily check-in, work history, and correction requests." />

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load attendance.'" (retry)="load()" />
    } @else {
      @if (today(); as t) {
        <mat-card class="today-card">
          <div>
            <h3>Today ({{ t.day.workDate }})</h3>
            <p>
              Status: <hrms-status-chip [status]="t.day.status" />
              · In: <strong>{{ t.day.effectiveIn | hrmsDateTime }}</strong>
              · Out: <strong>{{ t.day.effectiveOut | hrmsDateTime }}</strong>
              @if (t.day.workMinutes !== null) {
                · Work: <strong>{{ t.day.workMinutes }} min</strong>
              }
            </p>
          </div>
          <div class="today-actions">
            <button mat-flat-button color="primary" type="button" [disabled]="!t.canCheckIn || busy()" (click)="checkIn()">
              <mat-icon>login</mat-icon>
              Check in
            </button>
            <button mat-stroked-button color="primary" type="button" [disabled]="!t.canCheckOut || busy()" (click)="checkOut()">
              <mat-icon>logout</mat-icon>
              Check out
            </button>
          </div>
        </mat-card>
      }

      <div class="grid">
        <mat-card class="card">
          <h3>Recent attendance (last 14 days)</h3>
          <table mat-table [dataSource]="days()" class="full-width">
            <ng-container matColumnDef="date">
              <th mat-header-cell *matHeaderCellDef>Date</th>
              <td mat-cell *matCellDef="let d">{{ d.workDate }}</td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let d"><hrms-status-chip [status]="d.status" /></td>
            </ng-container>
            <ng-container matColumnDef="in">
              <th mat-header-cell *matHeaderCellDef>In</th>
              <td mat-cell *matCellDef="let d">{{ d.effectiveIn | hrmsDateTime }}</td>
            </ng-container>
            <ng-container matColumnDef="out">
              <th mat-header-cell *matHeaderCellDef>Out</th>
              <td mat-cell *matCellDef="let d">{{ d.effectiveOut | hrmsDateTime }}</td>
            </ng-container>
            <ng-container matColumnDef="work">
              <th mat-header-cell *matHeaderCellDef>Work min</th>
              <td mat-cell *matCellDef="let d">{{ d.workMinutes ?? '—' }}</td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="dayCols"></tr>
            <tr mat-row *matRowDef="let row; columns: dayCols"></tr>
          </table>
        </mat-card>

        <mat-card class="card">
          <h3>Request attendance correction</h3>
          <form [formGroup]="corrForm" (ngSubmit)="submitCorrection()" class="stack">
            <mat-form-field>
              <mat-label>Work date</mat-label>
              <input matInput type="date" formControlName="workDate" />
            </mat-form-field>
            <div class="row">
              <mat-form-field>
                <mat-label>Check-in (HH:mm)</mat-label>
                <input matInput type="time" formControlName="checkIn" />
              </mat-form-field>
              <mat-form-field>
                <mat-label>Check-out (HH:mm)</mat-label>
                <input matInput type="time" formControlName="checkOut" />
              </mat-form-field>
            </div>
            <mat-form-field>
              <mat-label>Reason</mat-label>
              <input matInput formControlName="reason" maxlength="500" />
            </mat-form-field>
            <button mat-flat-button color="primary" type="submit" [disabled]="busy()">Submit correction</button>
          </form>

          @if (corrections().length > 0) {
            <h4 class="sub-title">My correction requests</h4>
            <table mat-table [dataSource]="corrections()" class="full-width">
              <ng-container matColumnDef="date">
                <th mat-header-cell *matHeaderCellDef>Date</th>
                <td mat-cell *matCellDef="let c">{{ c.workDate }}</td>
              </ng-container>
              <ng-container matColumnDef="state">
                <th mat-header-cell *matHeaderCellDef>State</th>
                <td mat-cell *matCellDef="let c"><hrms-status-chip [status]="c.state" /></td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef></th>
                <td mat-cell *matCellDef="let c">
                  @if (c.state === 'PENDING') {
                    <button mat-button color="warn" type="button" (click)="withdraw(c.id)">Withdraw</button>
                  }
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="corrCols"></tr>
              <tr mat-row *matRowDef="let row; columns: corrCols"></tr>
            </table>
          }
        </mat-card>
      </div>
    }
  `,
  styles: `
    .loading { display: flex; justify-content: center; padding: 2rem; }
    .today-card { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; padding: 1.25rem; margin-bottom: 1.5rem; }
    .today-actions { display: flex; gap: 0.75rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 1.5rem; }
    .card { padding: 1.25rem; }
    .stack { display: flex; flex-direction: column; gap: 0.75rem; }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
    .sub-title { margin-top: 1.5rem; }
    .full-width { width: 100%; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyAttendancePage implements OnInit {
  private readonly api = inject(AttendanceApi);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly snack = inject(MatSnackBar);

  readonly dayCols = ['date', 'status', 'in', 'out', 'work'];
  readonly corrCols = ['date', 'state', 'actions'];

  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly today = signal<TodayResponse | null>(null);
  readonly days = signal<AttendanceDayResponse[]>([]);
  readonly corrections = signal<CorrectionResponse[]>([]);

  readonly corrForm = this.fb.group({
    workDate: ['', Validators.required],
    checkIn: ['08:00', Validators.required],
    checkOut: ['17:00'],
    reason: ['', [Validators.required, Validators.maxLength(500)]],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.today().subscribe({
      next: (t) => {
        this.today.set(t);
        const end = t.day.workDate;
        const [y, m, d] = end.split('-').map(Number);
        const startDate = new Date(Date.UTC(y, m - 1, d - 13));
        const from = startDate.toISOString().slice(0, 10);
        this.api.myDays(from, end).subscribe((list) => {
          this.days.set([...list].reverse());
          this.loading.set(false);
        });
        this.api.myCorrections().subscribe((list) => this.corrections.set(list));
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  checkIn(): void {
    this.busy.set(true);
    this.api.checkIn().subscribe({
      next: (t) => {
        this.today.set(t);
        this.busy.set(false);
        this.snack.open('Checked in.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => {
        this.busy.set(false);
        this.snack.open(err.message, 'Dismiss', { duration: 5000 });
      },
    });
  }

  checkOut(): void {
    this.busy.set(true);
    this.api.checkOut().subscribe({
      next: (t) => {
        this.today.set(t);
        this.busy.set(false);
        this.snack.open('Checked out.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => {
        this.busy.set(false);
        this.snack.open(err.message, 'Dismiss', { duration: 5000 });
      },
    });
  }

  submitCorrection(): void {
    if (this.corrForm.invalid) {
      this.corrForm.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    const v = this.corrForm.getRawValue();
    this.api
      .requestCorrection({
        workDate: v.workDate,
        checkIn: v.checkIn,
        checkOut: v.checkOut || null,
        reason: v.reason,
      })
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.corrForm.patchValue({ reason: '' });
          this.snack.open('Correction requested.', 'Dismiss', { duration: 3000 });
          this.load();
        },
        error: (err: ApiError) => {
          this.busy.set(false);
          this.snack.open(err.message, 'Dismiss', { duration: 5000 });
        },
      });
  }

  withdraw(id: string): void {
    this.api.withdrawCorrection(id).subscribe({
      next: () => {
        this.snack.open('Correction withdrawn.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }
}
