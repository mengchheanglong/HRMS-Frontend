import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError, ApiResponse, EmployeeSummary } from '../../../shared/models/api.model';

interface TeamMember {
  employee: EmployeeSummary;
  status: string | null;
  today: { status: string; flags: string[] } | null;
}

@Component({
  selector: 'hrms-my-team-page',
  standalone: true,
  imports: [
    RouterLink,
    MatCardModule,
    MatProgressSpinnerModule,
    MatTableModule,
    PageHeaderComponent,
    StatusChipComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  template: `
    <hrms-page-header title="My team" subtitle="Current direct reports and today's attendance status." />

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load team.'" (retry)="load()" />
    } @else if (members().length === 0) {
      <hrms-empty-state icon="groups" title="No direct reports" message="No employees currently report directly to you." />
    } @else {
      <mat-card class="card">
        <table mat-table [dataSource]="members()" class="full-width">
          <ng-container matColumnDef="employee">
            <th mat-header-cell *matHeaderCellDef>Employee</th>
            <td mat-cell *matCellDef="let m">{{ m.employee.fullName }} ({{ m.employee.staffNo }})</td>
          </ng-container>
          <ng-container matColumnDef="position">
            <th mat-header-cell *matHeaderCellDef>Position</th>
            <td mat-cell *matCellDef="let m">{{ m.employee.positionTitle ?? '—' }}</td>
          </ng-container>
          <ng-container matColumnDef="today">
            <th mat-header-cell *matHeaderCellDef>Today</th>
            <td mat-cell *matCellDef="let m">
              @if (m.today) {
                <hrms-status-chip [status]="m.today.status" />
              } @else {
                —
              }
            </td>
          </ng-container>
          <ng-container matColumnDef="links">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let m">
              <a routerLink="/attendance">Attendance</a> · <a routerLink="/leave/calendar">Leave calendar</a>
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="cols"></tr>
          <tr mat-row *matRowDef="let row; columns: cols"></tr>
        </table>
      </mat-card>
    }
  `,
  styles: `
    .loading { display: flex; justify-content: center; padding: 2rem; }
    .card { padding: 1rem; }
    .full-width { width: 100%; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyTeamPage implements OnInit {
  private readonly http = inject(HttpClient);

  readonly cols = ['employee', 'position', 'today', 'links'];
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly members = signal<TeamMember[]>([]);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.http
      .get<ApiResponse<TeamMember[]>>(`${API_URL}/team`)
      .pipe(map((r) => r.data))
      .subscribe({
        next: (list) => {
          this.members.set(list);
          this.loading.set(false);
        },
        error: (err: ApiError) => {
          this.error.set(err.message);
          this.loading.set(false);
        },
      });
  }
}
