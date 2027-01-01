import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { DepartureResponse } from '../models/lifecycle.model';
import { LifecycleApi } from '../services/lifecycle.api';

@Component({
  selector: 'hrms-departure-list-page',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatTableModule,
    PageHeaderComponent,
    StatusChipComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  template: `
    <hrms-page-header title="Departures" backLink="/lifecycle/checklists" backLabel="Back to checklists">
      <a mat-flat-button color="primary" routerLink="/lifecycle/departures/new">Record departure</a>
    </hrms-page-header>

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load departures.'" (retry)="load()" />
    } @else if (departures().length === 0) {
      <hrms-empty-state icon="exit_to_app" title="No departures" message="No staff departures have been recorded." />
    } @else {
      <table mat-table [dataSource]="departures()" class="full-width">
        <ng-container matColumnDef="employee">
          <th mat-header-cell *matHeaderCellDef>Employee</th>
          <td mat-cell *matCellDef="let d">
            <a [routerLink]="['/lifecycle/departures', d.id]">{{ d.employee.fullName }}</a>
          </td>
        </ng-container>
        <ng-container matColumnDef="date">
          <th mat-header-cell *matHeaderCellDef>Departure date</th>
          <td mat-cell *matCellDef="let d">{{ d.departureDate }}</td>
        </ng-container>
        <ng-container matColumnDef="type">
          <th mat-header-cell *matHeaderCellDef>Type</th>
          <td mat-cell *matCellDef="let d">{{ d.type }}</td>
        </ng-container>
        <ng-container matColumnDef="status">
          <th mat-header-cell *matHeaderCellDef>Status</th>
          <td mat-cell *matCellDef="let d"><hrms-status-chip [status]="d.status" /></td>
        </ng-container>
        <ng-container matColumnDef="clearance">
          <th mat-header-cell *matHeaderCellDef>Clearance</th>
          <td mat-cell *matCellDef="let d"><hrms-status-chip [status]="d.clearanceStatus" /></td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="cols"></tr>
        <tr mat-row *matRowDef="let row; columns: cols"></tr>
      </table>
    }
  `,
  styles: `
    .loading { display: flex; justify-content: center; padding: 2rem; }
    .full-width { width: 100%; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DepartureListPage implements OnInit {
  private readonly api = inject(LifecycleApi);

  readonly cols = ['employee', 'date', 'type', 'status', 'clearance'];
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly departures = signal<DepartureResponse[]>([]);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listDepartures({ page: 0, size: 50 }).subscribe({
      next: (res) => {
        this.departures.set(res.data);
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }
}
