import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { LeaveRequestResponse } from '../models/leave.model';
import { LeaveApi } from '../services/leave.api';

@Component({
  selector: 'hrms-leave-request-list-page',
  standalone: true,
  imports: [
    RouterLink,
    MatFormFieldModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatTableModule,
    PageHeaderComponent,
    StatusChipComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  template: `
    <hrms-page-header title="Leave requests" subtitle="Demonstration policy, not an official entitlement." />

    <div class="filters">
      <mat-form-field>
        <mat-label>State</mat-label>
        <mat-select [value]="state()" (selectionChange)="setState($event.value)">
          <mat-option [value]="null">All states</mat-option>
          <mat-option value="PENDING">PENDING</mat-option>
          <mat-option value="APPROVED">APPROVED</mat-option>
          <mat-option value="REJECTED">REJECTED</mat-option>
          <mat-option value="CANCELLED">CANCELLED</mat-option>
          <mat-option value="WITHDRAWN">WITHDRAWN</mat-option>
        </mat-select>
      </mat-form-field>
    </div>

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load leave requests.'" (retry)="load()" />
    } @else if (items().length === 0) {
      <hrms-empty-state icon="event_note" title="No leave requests" message="No leave requests match this filter." />
    } @else {
      <table mat-table [dataSource]="items()" class="full-width">
        <ng-container matColumnDef="employee">
          <th mat-header-cell *matHeaderCellDef>Employee</th>
          <td mat-cell *matCellDef="let r">
            <a [routerLink]="['/leave/requests', r.id]">{{ r.employee.fullName }}</a>
          </td>
        </ng-container>
        <ng-container matColumnDef="type">
          <th mat-header-cell *matHeaderCellDef>Type</th>
          <td mat-cell *matCellDef="let r">{{ r.leaveType?.name ?? 'On leave (restricted)' }}</td>
        </ng-container>
        <ng-container matColumnDef="dates">
          <th mat-header-cell *matHeaderCellDef>Dates</th>
          <td mat-cell *matCellDef="let r">{{ r.startDate }} — {{ r.endDate }}</td>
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

      <mat-paginator
        [length]="total()"
        [pageIndex]="page()"
        [pageSize]="size()"
        [pageSizeOptions]="[20, 50]"
        (page)="onPage($event)"
      />
    }
  `,
  styles: `
    .filters { margin-bottom: 1rem; }
    .loading { display: flex; justify-content: center; padding: 2rem; }
    .full-width { width: 100%; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeaveRequestListPage implements OnInit {
  private readonly api = inject(LeaveApi);

  readonly cols = ['employee', 'type', 'dates', 'qty', 'state'];
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly items = signal<LeaveRequestResponse[]>([]);
  readonly total = signal(0);
  readonly page = signal(0);
  readonly size = signal(20);
  readonly state = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listRequests({ state: this.state(), page: this.page(), size: this.size() }).subscribe({
      next: (res) => {
        this.items.set(res.data);
        this.total.set(res.meta.totalElements);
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
    this.page.set(0);
    this.load();
  }

  onPage(event: PageEvent): void {
    this.page.set(event.pageIndex);
    this.size.set(event.pageSize);
    this.load();
  }
}
