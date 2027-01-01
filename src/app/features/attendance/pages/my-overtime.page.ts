import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { OvertimeResponse } from '../models/attendance.model';
import { AttendanceApi } from '../services/attendance.api';

@Component({
  selector: 'hrms-my-overtime-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatTableModule,
    PageHeaderComponent,
    StatusChipComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  template: `
    <hrms-page-header title="My overtime" subtitle="Submit and track overtime requests outside scheduled hours." />

    <div class="grid">
      <mat-card class="card">
        <h3>Request overtime</h3>
        <form [formGroup]="form" (ngSubmit)="submit()" class="stack">
          <mat-form-field>
            <mat-label>Work date</mat-label>
            <input matInput type="date" formControlName="workDate" />
          </mat-form-field>
          <div class="row">
            <mat-form-field>
              <mat-label>Start time</mat-label>
              <input matInput type="time" formControlName="startTime" />
            </mat-form-field>
            <mat-form-field>
              <mat-label>End time</mat-label>
              <input matInput type="time" formControlName="endTime" />
            </mat-form-field>
          </div>
          <mat-form-field>
            <mat-label>Reason</mat-label>
            <input matInput formControlName="reason" maxlength="500" />
          </mat-form-field>
          <button mat-flat-button color="primary" type="submit" [disabled]="saving()">Submit request</button>
        </form>
      </mat-card>

      <mat-card class="card">
        <h3>My requests</h3>
        @if (loading()) {
          <div class="loading"><mat-spinner diameter="32" /></div>
        } @else if (error()) {
          <hrms-error-state [message]="error() ?? 'Failed to load overtime requests.'" (retry)="load()" />
        } @else if (items().length === 0) {
          <hrms-empty-state icon="more_time" title="No overtime requests" message="You have not submitted any overtime requests." />
        } @else {
          <table mat-table [dataSource]="items()" class="full-width">
            <ng-container matColumnDef="date">
              <th mat-header-cell *matHeaderCellDef>Date</th>
              <td mat-cell *matCellDef="let o">{{ o.workDate }}</td>
            </ng-container>
            <ng-container matColumnDef="time">
              <th mat-header-cell *matHeaderCellDef>Time</th>
              <td mat-cell *matCellDef="let o">{{ o.startTime }} — {{ o.endTime }} ({{ o.hours }}h)</td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let o"><hrms-status-chip [status]="o.status" /></td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let o">
                @if (o.status === 'PENDING') {
                  <button mat-button color="warn" type="button" (click)="cancel(o.id)">Cancel</button>
                }
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="cols"></tr>
            <tr mat-row *matRowDef="let row; columns: cols"></tr>
          </table>
        }
      </mat-card>
    </div>
  `,
  styles: `
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 1.5rem; }
    .card { padding: 1.25rem; }
    .stack { display: flex; flex-direction: column; gap: 0.75rem; }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
    .loading { display: flex; justify-content: center; padding: 1.5rem; }
    .full-width { width: 100%; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyOvertimePage implements OnInit {
  private readonly api = inject(AttendanceApi);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly snack = inject(MatSnackBar);

  readonly cols = ['date', 'time', 'status', 'actions'];
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly items = signal<OvertimeResponse[]>([]);

  readonly form = this.fb.group({
    workDate: ['', Validators.required],
    startTime: ['18:00', Validators.required],
    endTime: ['20:00', Validators.required],
    reason: ['', [Validators.required, Validators.maxLength(500)]],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.myOvertime().subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.api.createOvertime(this.form.getRawValue()).subscribe({
      next: () => {
        this.saving.set(false);
        this.form.patchValue({ reason: '' });
        this.snack.open('Overtime requested.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.snack.open(err.message, 'Dismiss', { duration: 5000 });
      },
    });
  }

  cancel(id: string): void {
    this.api.cancelOvertime(id).subscribe({
      next: () => {
        this.snack.open('Overtime cancelled.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }
}
