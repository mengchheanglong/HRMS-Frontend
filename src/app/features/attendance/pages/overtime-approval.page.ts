import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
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
  selector: 'hrms-overtime-approval-page',
  standalone: true,
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSnackBarModule,
    MatTableModule,
    PageHeaderComponent,
    StatusChipComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  template: `
    <hrms-page-header title="Overtime approvals" subtitle="Review team and staff overtime requests." />

    <div class="filters">
      <mat-form-field>
        <mat-label>Status</mat-label>
        <mat-select [value]="status()" (selectionChange)="setStatus($event.value)">
          <mat-option [value]="null">All statuses</mat-option>
          <mat-option value="PENDING">PENDING</mat-option>
          <mat-option value="APPROVED">APPROVED</mat-option>
          <mat-option value="REJECTED">REJECTED</mat-option>
        </mat-select>
      </mat-form-field>
    </div>

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load overtime requests.'" (retry)="load()" />
    } @else if (items().length === 0) {
      <hrms-empty-state icon="more_time" title="No overtime requests" message="No overtime requests match this filter." />
    } @else {
      <table mat-table [dataSource]="items()" class="full-width">
        <ng-container matColumnDef="employee">
          <th mat-header-cell *matHeaderCellDef>Employee</th>
          <td mat-cell *matCellDef="let o">{{ o.employee.fullName }}</td>
        </ng-container>
        <ng-container matColumnDef="date">
          <th mat-header-cell *matHeaderCellDef>Date</th>
          <td mat-cell *matCellDef="let o">{{ o.workDate }}</td>
        </ng-container>
        <ng-container matColumnDef="time">
          <th mat-header-cell *matHeaderCellDef>Hours</th>
          <td mat-cell *matCellDef="let o">{{ o.startTime }} — {{ o.endTime }} ({{ o.hours }}h)</td>
        </ng-container>
        <ng-container matColumnDef="reason">
          <th mat-header-cell *matHeaderCellDef>Reason</th>
          <td mat-cell *matCellDef="let o">{{ o.reason }}</td>
        </ng-container>
        <ng-container matColumnDef="status">
          <th mat-header-cell *matHeaderCellDef>Status</th>
          <td mat-cell *matCellDef="let o"><hrms-status-chip [status]="o.status" /></td>
        </ng-container>
        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let o">
            @if (o.canDecide) {
              <button mat-button color="primary" type="button" (click)="approve(o.id)">Approve</button>
              <button mat-button color="warn" type="button" (click)="reject(o.id)">Reject</button>
            }
          </td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="cols"></tr>
        <tr mat-row *matRowDef="let row; columns: cols"></tr>
      </table>
    }
  `,
  styles: `
    .filters { margin-bottom: 1rem; }
    .loading { display: flex; justify-content: center; padding: 2rem; }
    .full-width { width: 100%; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OvertimeApprovalPage implements OnInit {
  private readonly api = inject(AttendanceApi);
  private readonly snack = inject(MatSnackBar);

  readonly cols = ['employee', 'date', 'time', 'reason', 'status', 'actions'];
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly items = signal<OvertimeResponse[]>([]);
  readonly status = signal<string | null>('PENDING');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listOvertime({ status: this.status(), page: 0, size: 50 }).subscribe({
      next: (res) => {
        this.items.set(res.data);
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  setStatus(val: string | null): void {
    this.status.set(val);
    this.load();
  }

  approve(id: string): void {
    this.api.approveOvertime(id).subscribe({
      next: () => {
        this.snack.open('Overtime approved.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }

  reject(id: string): void {
    const reason = window.prompt('Reason for rejecting overtime:')?.trim();
    if (!reason) return;
    this.api.rejectOvertime(id, reason).subscribe({
      next: () => {
        this.snack.open('Overtime rejected.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }
}
