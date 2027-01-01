import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { ContractResponse } from '../models/contract.model';
import { ContractApi } from '../services/contract.api';

@Component({
  selector: 'hrms-expiring-contracts-page',
  standalone: true,
  imports: [
    RouterLink,
    MatProgressSpinnerModule,
    MatTableModule,
    PageHeaderComponent,
    StatusChipComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  template: `
    <hrms-page-header
      title="Expiring contracts"
      subtitle="Current contracts within the reminder window or already expired."
      backLink="/contracts"
      backLabel="Back to contracts"
    />

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load expiring contracts.'" (retry)="load()" />
    } @else if (contracts().length === 0) {
      <hrms-empty-state icon="event_available" title="No expiring contracts" message="No current contracts are due for renewal soon." />
    } @else {
      <table mat-table [dataSource]="contracts()" class="full-width">
        <ng-container matColumnDef="employee">
          <th mat-header-cell *matHeaderCellDef>Employee</th>
          <td mat-cell *matCellDef="let c">
            <a [routerLink]="['/contracts', c.id]">{{ c.employee.fullName }}</a>
          </td>
        </ng-container>
        <ng-container matColumnDef="type">
          <th mat-header-cell *matHeaderCellDef>Type</th>
          <td mat-cell *matCellDef="let c">{{ c.contractType }}</td>
        </ng-container>
        <ng-container matColumnDef="endDate">
          <th mat-header-cell *matHeaderCellDef>End date</th>
          <td mat-cell *matCellDef="let c">{{ c.endDate }}</td>
        </ng-container>
        <ng-container matColumnDef="daysLeft">
          <th mat-header-cell *matHeaderCellDef>Days left</th>
          <td mat-cell *matCellDef="let c">
            {{ c.expired ? 'Expired (' + (-c.daysLeft) + 'd ago)' : c.daysLeft + ' days' }}
          </td>
        </ng-container>
        <ng-container matColumnDef="renewal">
          <th mat-header-cell *matHeaderCellDef>Renewal</th>
          <td mat-cell *matCellDef="let c"><hrms-status-chip [status]="c.renewalStatus" /></td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
        <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
      </table>
    }
  `,
  styles: `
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
export class ExpiringContractsPage implements OnInit {
  private readonly api = inject(ContractApi);

  readonly displayedColumns = ['employee', 'type', 'endDate', 'daysLeft', 'renewal'];
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly contracts = signal<ContractResponse[]>([]);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.expiring().subscribe({
      next: (list) => {
        this.contracts.set(list);
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }
}
