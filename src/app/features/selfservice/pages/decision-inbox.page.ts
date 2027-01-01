import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError, ApiResponse, EmployeeSummary } from '../../../shared/models/api.model';
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { toHttpParams } from '../../../shared/utils/http-params';

interface PendingDecision {
  type: 'LEAVE' | 'LEAVE_CANCELLATION' | 'ATTENDANCE_CORRECTION';
  id: string;
  employee: EmployeeSummary;
  from: string;
  to: string;
  submittedAt: string;
  routedTo: string;
  routeReason: string;
}

@Component({
  selector: 'hrms-decision-inbox-page',
  standalone: true,
  imports: [
    RouterLink,
    MatFormFieldModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatTableModule,
    PageHeaderComponent,
    StatusChipComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    HrmsDateTimePipe,
  ],
  template: `
    <hrms-page-header title="Decisions" subtitle="Pending leave requests, cancellations, and attendance corrections awaiting your decision." />

    <div class="filters">
      <mat-form-field>
        <mat-label>Type</mat-label>
        <mat-select [value]="typeFilter()" (selectionChange)="setType($event.value)">
          <mat-option [value]="null">All types</mat-option>
          <mat-option value="LEAVE">Leave request</mat-option>
          <mat-option value="LEAVE_CANCELLATION">Leave cancellation</mat-option>
          <mat-option value="ATTENDANCE_CORRECTION">Attendance correction</mat-option>
        </mat-select>
      </mat-form-field>
    </div>

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load pending decisions.'" (retry)="load()" />
    } @else if (items().length === 0) {
      <hrms-empty-state icon="inbox" title="All caught up" message="No items are waiting for your decision." />
    } @else {
      <table mat-table [dataSource]="items()" class="full-width">
        <ng-container matColumnDef="type">
          <th mat-header-cell *matHeaderCellDef>Type</th>
          <td mat-cell *matCellDef="let d"><hrms-status-chip [status]="d.type" /></td>
        </ng-container>
        <ng-container matColumnDef="employee">
          <th mat-header-cell *matHeaderCellDef>Employee</th>
          <td mat-cell *matCellDef="let d">{{ d.employee.fullName }}</td>
        </ng-container>
        <ng-container matColumnDef="dates">
          <th mat-header-cell *matHeaderCellDef>Dates</th>
          <td mat-cell *matCellDef="let d">{{ d.from }} — {{ d.to }}</td>
        </ng-container>
        <ng-container matColumnDef="submittedAt">
          <th mat-header-cell *matHeaderCellDef>Submitted</th>
          <td mat-cell *matCellDef="let d">{{ d.submittedAt | hrmsDateTime }}</td>
        </ng-container>
        <ng-container matColumnDef="open">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let d">
            <a [routerLink]="linkFor(d)">Review</a>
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
export class DecisionInboxPage implements OnInit {
  private readonly http = inject(HttpClient);

  readonly cols = ['type', 'employee', 'dates', 'submittedAt', 'open'];
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly items = signal<PendingDecision[]>([]);
  readonly typeFilter = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.http
      .get<ApiResponse<PendingDecision[]>>(`${API_URL}/decisions`, {
        params: toHttpParams({ type: this.typeFilter() }),
      })
      .pipe(map((r) => r.data))
      .subscribe({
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

  setType(val: string | null): void {
    this.typeFilter.set(val);
    this.load();
  }

  linkFor(d: PendingDecision): string[] {
    switch (d.type) {
      case 'LEAVE':
        return ['/leave/requests', d.id];
      case 'LEAVE_CANCELLATION':
        return ['/leave/approvals'];
      case 'ATTENDANCE_CORRECTION':
        return ['/attendance/corrections'];
    }
  }
}
