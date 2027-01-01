import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { CancellationResponse, LeaveRequestResponse } from '../models/leave.model';
import { LeaveApi } from '../services/leave.api';

@Component({
  selector: 'hrms-leave-approval-page',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatTableModule,
    PageHeaderComponent,
    StatusChipComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  template: `
    <hrms-page-header title="Leave approvals" subtitle="Pending leave requests and cancellation requests." />

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load approvals.'" (retry)="load()" />
    } @else {
      <mat-card class="card">
        <h3>Pending leave requests</h3>
        @if (requests().length === 0) {
          <hrms-empty-state icon="done_all" title="No pending leave" message="No leave requests are waiting for decision." />
        } @else {
          <table mat-table [dataSource]="requests()" class="full-width">
            <ng-container matColumnDef="employee">
              <th mat-header-cell *matHeaderCellDef>Employee</th>
              <td mat-cell *matCellDef="let r">
                <a [routerLink]="['/leave/requests', r.id]">{{ r.employee.fullName }}</a>
              </td>
            </ng-container>
            <ng-container matColumnDef="type">
              <th mat-header-cell *matHeaderCellDef>Type</th>
              <td mat-cell *matCellDef="let r">{{ r.leaveType?.name ?? 'Confidential' }}</td>
            </ng-container>
            <ng-container matColumnDef="dates">
              <th mat-header-cell *matHeaderCellDef>Dates</th>
              <td mat-cell *matCellDef="let r">{{ r.startDate }} — {{ r.endDate }} ({{ r.quantity }}d)</td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let r">
                @if (r.canDecide) {
                  <button mat-button color="primary" type="button" (click)="approve(r)">Approve</button>
                  <button mat-button color="warn" type="button" (click)="reject(r)">Reject</button>
                }
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="reqCols"></tr>
            <tr mat-row *matRowDef="let row; columns: reqCols"></tr>
          </table>
        }
      </mat-card>

      <mat-card class="card">
        <h3>Pending cancellations</h3>
        @if (cancellations().length === 0) {
          <hrms-empty-state icon="event_busy" title="No pending cancellations" message="No leave cancellations are waiting." />
        } @else {
          <table mat-table [dataSource]="cancellations()" class="full-width">
            <ng-container matColumnDef="employee">
              <th mat-header-cell *matHeaderCellDef>Employee</th>
              <td mat-cell *matCellDef="let c">{{ c.employee.fullName }}</td>
            </ng-container>
            <ng-container matColumnDef="dates">
              <th mat-header-cell *matHeaderCellDef>Dates</th>
              <td mat-cell *matCellDef="let c">{{ c.startDate }} — {{ c.endDate }} ({{ c.quantity }}d)</td>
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
                  <button mat-button color="primary" type="button" (click)="acceptCancel(c.id)">Accept</button>
                  <button mat-button color="warn" type="button" (click)="declineCancel(c.id)">Decline</button>
                }
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="cancelCols"></tr>
            <tr mat-row *matRowDef="let row; columns: cancelCols"></tr>
          </table>
        }
      </mat-card>
    }
  `,
  styles: `
    .loading { display: flex; justify-content: center; padding: 2rem; }
    .card { padding: 1.25rem; margin-bottom: 1.5rem; }
    .full-width { width: 100%; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeaveApprovalPage implements OnInit {
  private readonly api = inject(LeaveApi);
  private readonly snack = inject(MatSnackBar);

  readonly reqCols = ['employee', 'type', 'dates', 'actions'];
  readonly cancelCols = ['employee', 'dates', 'reason', 'state', 'actions'];
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly requests = signal<LeaveRequestResponse[]>([]);
  readonly cancellations = signal<CancellationResponse[]>([]);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listRequests({ state: 'PENDING', assignedToMe: true, page: 0, size: 50 }).subscribe({
      next: (res) => {
        this.requests.set(res.data);
        this.api.listCancellations({ state: 'PENDING', assignedToMe: true }).subscribe({
          next: (cList) => {
            this.cancellations.set(cList);
            this.loading.set(false);
          },
          error: (err: ApiError) => {
            this.error.set(err.message);
            this.loading.set(false);
          },
        });
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  approve(r: LeaveRequestResponse): void {
    this.api.approve(r.id, r.version, r.quantity).subscribe({
      next: () => {
        this.snack.open('Leave approved.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }

  reject(r: LeaveRequestResponse): void {
    const reason = window.prompt('Reason for rejecting leave:')?.trim();
    if (!reason) return;
    this.api.reject(r.id, reason).subscribe({
      next: () => {
        this.snack.open('Leave rejected.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }

  acceptCancel(id: string): void {
    this.api.acceptCancellation(id).subscribe({
      next: () => {
        this.snack.open('Cancellation accepted.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }

  declineCancel(id: string): void {
    const reason = window.prompt('Reason for declining cancellation:')?.trim();
    if (!reason) return;
    this.api.declineCancellation(id, reason).subscribe({
      next: () => {
        this.snack.open('Cancellation declined.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }
}
