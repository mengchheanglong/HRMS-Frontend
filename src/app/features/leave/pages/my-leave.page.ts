import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { LeaveBalanceResponse, LeaveRequestResponse } from '../models/leave.model';
import { LeaveApi } from '../services/leave.api';

@Component({
  selector: 'hrms-my-leave-page',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTableModule,
    PageHeaderComponent,
    StatusChipComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  template: `
    <hrms-page-header
      title="My leave"
      subtitle="Demonstration policy, not an official entitlement."
    >
      <a mat-flat-button color="primary" routerLink="/me/leave/new">
        <mat-icon>add</mat-icon>
        Request leave
      </a>
    </hrms-page-header>

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load leave.'" (retry)="load()" />
    } @else {
      <div class="balance-grid">
        @for (b of balances(); track b.id) {
          <mat-card class="balance-card">
            <h4>{{ b.leaveType.name }}</h4>
            <div class="big-num">{{ b.availableDays }} days</div>
            <p class="sub">Opening: {{ b.opening }} · Used: {{ b.used }} · Pending: {{ b.requested }}</p>
          </mat-card>
        }
      </div>

      <h3>My leave requests</h3>
      @if (requests().length === 0) {
        <hrms-empty-state icon="event_available" title="No leave requests" message="You have not submitted any leave requests yet." />
      } @else {
        <table mat-table [dataSource]="requests()" class="full-width">
          <ng-container matColumnDef="type">
            <th mat-header-cell *matHeaderCellDef>Type</th>
            <td mat-cell *matCellDef="let r">
              <a [routerLink]="['/me/leave', r.id]">{{ r.leaveType?.name ?? 'Confidential leave' }}</a>
            </td>
          </ng-container>
          <ng-container matColumnDef="dates">
            <th mat-header-cell *matHeaderCellDef>Dates</th>
            <td mat-cell *matCellDef="let r">{{ r.startDate }} — {{ r.endDate }} ({{ r.dayPart }})</td>
          </ng-container>
          <ng-container matColumnDef="qty">
            <th mat-header-cell *matHeaderCellDef>Days</th>
            <td mat-cell *matCellDef="let r">{{ r.quantity }}</td>
          </ng-container>
          <ng-container matColumnDef="state">
            <th mat-header-cell *matHeaderCellDef>State</th>
            <td mat-cell *matCellDef="let r"><hrms-status-chip [status]="r.state" /></td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="cols"></tr>
          <tr mat-row *matRowDef="let row; columns: cols"></tr>
        </table>
      }
    }
  `,
  styles: `
    .loading { display: flex; justify-content: center; padding: 2rem; }
    .balance-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }
    .balance-card { padding: 1rem; }
    .big-num { font-size: 1.5rem; font-weight: 600; margin: 0.25rem 0; }
    .sub { margin: 0; font-size: 0.85rem; color: var(--hrms-text-secondary); }
    .full-width { width: 100%; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyLeavePage implements OnInit {
  private readonly api = inject(LeaveApi);

  readonly cols = ['type', 'dates', 'qty', 'state'];
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly balances = signal<LeaveBalanceResponse[]>([]);
  readonly requests = signal<LeaveRequestResponse[]>([]);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    const year = new Date().getFullYear();
    this.api.myBalances(year).subscribe({
      next: (bals) => {
        this.balances.set(bals);
        this.api.myRequests().subscribe({
          next: (reqs) => {
            this.requests.set(reqs);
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
}
