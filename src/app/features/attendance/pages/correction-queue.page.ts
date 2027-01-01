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
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { CorrectionResponse } from '../models/attendance.model';
import { AttendanceApi } from '../services/attendance.api';

@Component({
  selector: 'hrms-correction-queue-page',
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
    HrmsDateTimePipe,
  ],
  template: `
    <hrms-page-header title="Attendance corrections" backLink="/attendance" backLabel="Back to attendance" />

    <div class="filters">
      <mat-form-field>
        <mat-label>State</mat-label>
        <mat-select [value]="state()" (selectionChange)="setState($event.value)">
          <mat-option [value]="null">All states</mat-option>
          <mat-option value="PENDING">PENDING</mat-option>
          <mat-option value="APPROVED">APPROVED</mat-option>
          <mat-option value="REJECTED">REJECTED</mat-option>
        </mat-select>
      </mat-form-field>
    </div>

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load corrections.'" (retry)="load()" />
    } @else if (items().length === 0) {
      <hrms-empty-state icon="fact_check" title="No corrections" message="No attendance corrections match this filter." />
    } @else {
      <table mat-table [dataSource]="items()" class="full-width">
        <ng-container matColumnDef="employee">
          <th mat-header-cell *matHeaderCellDef>Employee</th>
          <td mat-cell *matCellDef="let c">{{ c.employee.fullName }}</td>
        </ng-container>
        <ng-container matColumnDef="date">
          <th mat-header-cell *matHeaderCellDef>Date</th>
          <td mat-cell *matCellDef="let c">{{ c.workDate }}</td>
        </ng-container>
        <ng-container matColumnDef="proposed">
          <th mat-header-cell *matHeaderCellDef>Proposed times</th>
          <td mat-cell *matCellDef="let c">{{ c.newIn | hrmsDateTime }} — {{ c.newOut | hrmsDateTime }}</td>
        </ng-container>
        <ng-container matColumnDef="reason">
          <th mat-header-cell *matHeaderCellDef>Reason</th>
          <td mat-cell *matCellDef="let c">{{ c.reason }}</td>
        </ng-container>
        <ng-container matColumnDef="state">
          <th mat-header-cell *matHeaderCellDef>State</th>
          <td mat-cell *matCellDef="let c"><hrms-status-chip [status]="c.state" /></td>
        </ng-container>
        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let c">
            @if (c.canDecide) {
              <button mat-button color="primary" type="button" (click)="approve(c.id)">Approve</button>
              <button mat-button color="warn" type="button" (click)="reject(c.id)">Reject</button>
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
export class CorrectionQueuePage implements OnInit {
  private readonly api = inject(AttendanceApi);
  private readonly snack = inject(MatSnackBar);

  readonly cols = ['employee', 'date', 'proposed', 'reason', 'state', 'actions'];
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly items = signal<CorrectionResponse[]>([]);
  readonly state = signal<string | null>('PENDING');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listCorrections({ state: this.state() }).subscribe({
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

  setState(val: string | null): void {
    this.state.set(val);
    this.load();
  }

  approve(id: string): void {
    this.api.approveCorrection(id).subscribe({
      next: () => {
        this.snack.open('Correction approved.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }

  reject(id: string): void {
    const reason = window.prompt('Reason for rejecting this correction:')?.trim();
    if (!reason) return;
    this.api.rejectCorrection(id, reason).subscribe({
      next: () => {
        this.snack.open('Correction rejected.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }
}
