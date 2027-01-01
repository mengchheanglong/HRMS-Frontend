import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { LeaveRequestResponse } from '../models/leave.model';
import { LeaveApi } from '../services/leave.api';

@Component({
  selector: 'hrms-my-leave-detail-page',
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
        [title]="(r.leaveType?.name ?? 'Leave request') + ' (' + r.quantity + ' days)'"
        backLink="/me/leave"
        backLabel="Back to my leave"
      >
        <hrms-status-chip [status]="r.state" />
        @if (r.canWithdraw) {
          <button mat-stroked-button color="warn" type="button" (click)="withdraw()">Withdraw</button>
        }
        @if (r.canRequestCancellation) {
          <button mat-stroked-button color="warn" type="button" (click)="requestCancel()">Request cancellation</button>
        }
      </hrms-page-header>

      <mat-card class="card">
        <p>Dates: <strong>{{ r.startDate }} — {{ r.endDate }}</strong> ({{ r.dayPart }})</p>
        <p>Quantity: <strong>{{ r.quantity }} days</strong></p>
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
        @if (r.cancellation) {
          <p>Cancellation status: <hrms-status-chip [status]="r.cancellation.state" /> ({{ r.cancellation.reason }})</p>
        }
      </mat-card>
    }
  `,
  styles: `
    .loading { display: flex; justify-content: center; padding: 2rem; }
    .card { padding: 1.5rem; max-width: 680px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyLeaveDetailPage implements OnInit {
  readonly id = input.required<string>();

  private readonly api = inject(LeaveApi);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly req = signal<LeaveRequestResponse | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.myRequestDetail(this.id()).subscribe({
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

  withdraw(): void {
    this.api.withdraw(this.id()).subscribe({
      next: () => {
        this.snack.open('Leave request withdrawn.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }

  requestCancel(): void {
    const reason = window.prompt('Reason for requesting cancellation:')?.trim();
    if (!reason) return;
    this.api.requestCancellation(this.id(), reason).subscribe({
      next: () => {
        this.snack.open('Cancellation requested.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }
}
