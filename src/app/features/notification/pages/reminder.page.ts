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
import { toHttpParams } from '../../../shared/utils/http-params';

interface ReminderItem {
  kind: string;
  employee: EmployeeSummary | null;
  date: string;
  daysLeft: number;
  linkPath: string | null;
}

@Component({
  selector: 'hrms-reminder-page',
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
  ],
  template: `
    <hrms-page-header title="Reminders" subtitle="Upcoming contract, probation, and appointment dates." />

    <div class="filters">
      <mat-form-field>
        <mat-label>Kind</mat-label>
        <mat-select [value]="kindFilter()" (selectionChange)="setKind($event.value)">
          <mat-option [value]="null">All reminders</mat-option>
          <mat-option value="CONTRACT_EXPIRY">Contract expiry</mat-option>
          <mat-option value="PROBATION_END">Probation end</mat-option>
          <mat-option value="APPOINTMENT_END">Appointment end</mat-option>
        </mat-select>
      </mat-form-field>
    </div>

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load reminders.'" (retry)="load()" />
    } @else if (items().length === 0) {
      <hrms-empty-state icon="notifications_none" title="No upcoming reminders" message="No upcoming dates require attention." />
    } @else {
      <table mat-table [dataSource]="items()" class="full-width">
        <ng-container matColumnDef="kind">
          <th mat-header-cell *matHeaderCellDef>Kind</th>
          <td mat-cell *matCellDef="let r"><hrms-status-chip [status]="r.kind" /></td>
        </ng-container>
        <ng-container matColumnDef="employee">
          <th mat-header-cell *matHeaderCellDef>Employee</th>
          <td mat-cell *matCellDef="let r">{{ r.employee?.fullName ?? '—' }}</td>
        </ng-container>
        <ng-container matColumnDef="date">
          <th mat-header-cell *matHeaderCellDef>Date</th>
          <td mat-cell *matCellDef="let r">{{ r.date }}</td>
        </ng-container>
        <ng-container matColumnDef="daysLeft">
          <th mat-header-cell *matHeaderCellDef>Time left</th>
          <td mat-cell *matCellDef="let r">
            {{ r.daysLeft < 0 ? 'Overdue (' + (-r.daysLeft) + 'd)' : r.daysLeft + ' days' }}
          </td>
        </ng-container>
        <ng-container matColumnDef="link">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let r">
            @if (r.linkPath) {
              <a [routerLink]="r.linkPath">Open</a>
            }
          </td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
        <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
      </table>
    }
  `,
  styles: `
    .filters {
      margin-bottom: 1rem;
    }
    .loading {
      display: flex;
      justify-content: center;
      padding: 2rem;
    }
    .full-width {
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReminderPage implements OnInit {
  private readonly http = inject(HttpClient);

  readonly displayedColumns = ['kind', 'employee', 'date', 'daysLeft', 'link'];
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly items = signal<ReminderItem[]>([]);
  readonly kindFilter = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.http
      .get<ApiResponse<ReminderItem[]>>(`${API_URL}/reminders`, {
        params: toHttpParams({ kind: this.kindFilter() }),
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

  setKind(kind: string | null): void {
    this.kindFilter.set(kind);
    this.load();
  }
}
