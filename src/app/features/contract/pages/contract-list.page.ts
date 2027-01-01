import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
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
import { ContractResponse, ContractState, RenewalStatus } from '../models/contract.model';
import { ContractApi } from '../services/contract.api';

@Component({
  selector: 'hrms-contract-list-page',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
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
    <hrms-page-header title="Contracts">
      <a mat-stroked-button routerLink="/contracts/expiring">
        <mat-icon>schedule</mat-icon>
        Expiring contracts
      </a>
      <a mat-flat-button color="primary" routerLink="/contracts/new">
        <mat-icon>add</mat-icon>
        New contract
      </a>
    </hrms-page-header>

    <div class="filters">
      <mat-form-field>
        <mat-label>State</mat-label>
        <mat-select [value]="stateFilter()" (selectionChange)="setState($event.value)">
          <mat-option [value]="null">All states</mat-option>
          <mat-option value="DRAFT">DRAFT</mat-option>
          <mat-option value="CURRENT">CURRENT</mat-option>
          <mat-option value="SUPERSEDED">SUPERSEDED</mat-option>
          <mat-option value="ENDED">ENDED</mat-option>
          <mat-option value="DISCARDED">DISCARDED</mat-option>
        </mat-select>
      </mat-form-field>

      <mat-form-field>
        <mat-label>Renewal status</mat-label>
        <mat-select [value]="renewalFilter()" (selectionChange)="setRenewal($event.value)">
          <mat-option [value]="null">All renewal statuses</mat-option>
          <mat-option value="NOT_STARTED">NOT_STARTED</mat-option>
          <mat-option value="IN_REVIEW">IN_REVIEW</mat-option>
          <mat-option value="RENEWED">RENEWED</mat-option>
          <mat-option value="NOT_RENEWED">NOT_RENEWED</mat-option>
        </mat-select>
      </mat-form-field>
    </div>

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load contracts.'" (retry)="load()" />
    } @else if (contracts().length === 0) {
      <hrms-empty-state icon="description" title="No contracts" message="No contracts match the current filters." />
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
        <ng-container matColumnDef="period">
          <th mat-header-cell *matHeaderCellDef>Period</th>
          <td mat-cell *matCellDef="let c">{{ c.startDate }} — {{ c.endDate ?? 'Open-ended' }}</td>
        </ng-container>
        <ng-container matColumnDef="state">
          <th mat-header-cell *matHeaderCellDef>State</th>
          <td mat-cell *matCellDef="let c"><hrms-status-chip [status]="c.state" /></td>
        </ng-container>
        <ng-container matColumnDef="renewal">
          <th mat-header-cell *matHeaderCellDef>Renewal</th>
          <td mat-cell *matCellDef="let c"><hrms-status-chip [status]="c.renewalStatus" /></td>
        </ng-container>
        <ng-container matColumnDef="file">
          <th mat-header-cell *matHeaderCellDef>File</th>
          <td mat-cell *matCellDef="let c">{{ c.filePresent ? 'Attached' : '—' }}</td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
        <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
      </table>

      <mat-paginator
        [length]="total()"
        [pageIndex]="page()"
        [pageSize]="size()"
        [pageSizeOptions]="[10, 20, 50]"
        (page)="onPage($event)"
      />
    }
  `,
  styles: `
    .filters {
      display: flex;
      gap: 1rem;
      flex-wrap: wrap;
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
export class ContractListPage implements OnInit {
  private readonly api = inject(ContractApi);

  readonly displayedColumns = ['employee', 'type', 'period', 'state', 'renewal', 'file'];
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly contracts = signal<ContractResponse[]>([]);
  readonly total = signal(0);
  readonly page = signal(0);
  readonly size = signal(20);
  readonly stateFilter = signal<ContractState | null>(null);
  readonly renewalFilter = signal<RenewalStatus | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .list({
        state: this.stateFilter(),
        renewalStatus: this.renewalFilter(),
        page: this.page(),
        size: this.size(),
      })
      .subscribe({
        next: (res) => {
          this.contracts.set(res.data);
          this.total.set(res.meta.totalElements);
          this.loading.set(false);
        },
        error: (err: ApiError) => {
          this.error.set(err.message);
          this.loading.set(false);
        },
      });
  }

  setState(val: ContractState | null): void {
    this.stateFilter.set(val);
    this.page.set(0);
    this.load();
  }

  setRenewal(val: RenewalStatus | null): void {
    this.renewalFilter.set(val);
    this.page.set(0);
    this.load();
  }

  onPage(event: PageEvent): void {
    this.page.set(event.pageIndex);
    this.size.set(event.pageSize);
    this.load();
  }
}
