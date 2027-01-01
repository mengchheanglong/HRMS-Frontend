import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Permissions } from '../../../core/config/permissions';
import { SessionStore } from '../../../core/services/session.store';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { LeaveRequestResponse } from '../models/leave.model';
import { LeaveApi } from '../services/leave.api';

@Component({
  selector: 'hrms-leave-request-detail-page',
  standalone: true,
  imports: [
    MatButtonModule,
    MatCardModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    PageHeaderComponent,
    StatusChipComponent,
    ErrorStateComponent,
  ],
  template: `
    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load leave request.'" (retry)="load()" />
    } @else if (req(); as r) {
      <hrms-page-header
        [title]="r.employee.fullName + ' — ' + (r.leaveType?.name ?? 'On leave')"
        backLink="/leave/requests"
        backLabel="Back to leave requests"
      >
        <hrms-status-chip [status]="r.state" />
        @if (r.canDecide) {
          <button mat-flat-button color="primary" type="button" (click)="approve()">Approve</button>
          <button mat-stroked-button color="warn" type="button" (click)="reject()">Reject</button>
        }
        @if (r.state === 'APPROVED' && canCancelApproved()) {
          <button mat-stroked-button color="warn" type="button" (click)="directCancel()">HR Cancel</button>
        }
      </hrms-page-header>

      <mat-card class="card">
        <p>Dates: <strong>{{ r.startDate }} — {{ r.endDate }}</strong> ({{ r.dayPart }})</p>
        <p>Requested quantity: <strong>{{ r.quantity }} days</strong>
          @if (r.currentQuantity && r.currentQuantity !== r.quantity) {
            · Recalculated: <strong>{{ r.currentQuantity }} days</strong>
          }
        </p>
        <p>Balance sufficient: {{ r.balanceSufficient === null ? '—' : (r.balanceSufficient ? 'Yes' : 'No') }}</p>
        <p>Routed to: {{ r.routedTo }} ({{ r.routeReason }})</p>
        @if (r.approverNote) {
          <p>Approver note: {{ r.approverNote }}</p>
        }
        @if (r.privateReason) {
          <p>Private reason: {{ r.privateReason }}</p>
        }
        @if (r.decision) {
          <p>Decision by {{ r.decision.decidedBy.name }}: {{ r.decision.reason ?? '—' }}</p>
        }
        @if (r.teamLeave && r.teamLeave.length > 0) {
          <h4>Overlapping team leave</h4>
          <ul>
            @for (t of r.teamLeave; track t.employeeName + t.startDate) {
              <li>{{ t.employeeName }}: {{ t.startDate }} — {{ t.endDate }}</li>
            }
          </ul>
        }
      </mat-card>
    }
  `,
  styles: `
    .loading { display: flex; justify-content: center; padding: 2rem; }
    .card { padding: 1.5rem; max-width: 720px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeaveRequestDetailPage implements OnInit {
  readonly id = input.required<string>();

  private readonly api = inject(LeaveApi);
  private readonly session = inject(SessionStore);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly req = signal<LeaveRequestResponse | null>(null);
  readonly canCancelApproved = () => this.session.hasAny([Permissions.LEAVE_CANCEL_APPROVED]);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getRequest(this.id()).subscribe({
      next: (r) => {
        this.req.set(r);
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  approve(): void {
    const r = this.req();
    if (!r) return;
    const qty = r.currentQuantity ?? r.quantity;
    this.api.approve(r.id, r.version, qty).subscribe({
      next: () => {
        this.snack.open('Leave approved.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }

  reject(): void {
    const r = this.req();
    if (!r) return;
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

  directCancel(): void {
    const r = this.req();
    if (!r) return;
    const reason = window.prompt('Reason for cancelling approved leave:')?.trim();
    if (!reason) return;
    this.api.directCancel(r.id, reason).subscribe({
      next: () => {
        this.snack.open('Leave cancelled.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }
}
