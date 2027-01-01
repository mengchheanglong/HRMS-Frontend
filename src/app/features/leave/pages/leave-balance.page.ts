import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { Permissions } from '../../../core/config/permissions';
import { SessionStore } from '../../../core/services/session.store';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ApiError } from '../../../shared/models/api.model';
import { LeaveBalanceResponse, LeaveTypeResponse } from '../models/leave.model';
import { LeaveApi } from '../services/leave.api';

@Component({
  selector: 'hrms-leave-balance-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSnackBarModule,
    MatTableModule,
    PageHeaderComponent,
    ErrorStateComponent,
  ],
  template: `
    <hrms-page-header
      title="Leave balances"
      subtitle="Demonstration policy, not an official entitlement."
    />

    @if (canAdjust()) {
      <mat-card class="card">
        <h3>Bulk opening grant (all active staff without an opening)</h3>
        <form [formGroup]="bulkForm" (ngSubmit)="runBulk()" class="row">
          <mat-form-field>
            <mat-label>Leave type</mat-label>
            <mat-select formControlName="leaveTypeId">
              @for (t of types(); track t.id) {
                @if (t.balanceTracked) {
                  <mat-option [value]="t.id">{{ t.name }} ({{ t.code }})</mat-option>
                }
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field>
            <mat-label>Year</mat-label>
            <input matInput type="number" formControlName="year" />
          </mat-form-field>
          <mat-form-field>
            <mat-label>Days (e.g. 10.00)</mat-label>
            <input matInput formControlName="quantity" />
          </mat-form-field>
          <mat-form-field>
            <mat-label>Reason</mat-label>
            <input matInput formControlName="reason" />
          </mat-form-field>
          <button mat-flat-button color="primary" type="submit" [disabled]="saving()">Grant</button>
        </form>
      </mat-card>
    }

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load balances.'" (retry)="load()" />
    } @else {
      <table mat-table [dataSource]="balances()" class="full-width">
        <ng-container matColumnDef="employee">
          <th mat-header-cell *matHeaderCellDef>Employee</th>
          <td mat-cell *matCellDef="let b">{{ b.employee.fullName }}</td>
        </ng-container>
        <ng-container matColumnDef="type">
          <th mat-header-cell *matHeaderCellDef>Leave type</th>
          <td mat-cell *matCellDef="let b">{{ b.leaveType.name }}</td>
        </ng-container>
        <ng-container matColumnDef="opening">
          <th mat-header-cell *matHeaderCellDef>Opening</th>
          <td mat-cell *matCellDef="let b">{{ b.opening }}</td>
        </ng-container>
        <ng-container matColumnDef="used">
          <th mat-header-cell *matHeaderCellDef>Used</th>
          <td mat-cell *matCellDef="let b">{{ b.used }}</td>
        </ng-container>
        <ng-container matColumnDef="available">
          <th mat-header-cell *matHeaderCellDef>Available</th>
          <td mat-cell *matCellDef="let b"><strong>{{ b.availableDays }}</strong></td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="cols"></tr>
        <tr mat-row *matRowDef="let row; columns: cols"></tr>
      </table>
    }
  `,
  styles: `
    .card { padding: 1.25rem; margin-bottom: 1.5rem; }
    .row { display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: center; }
    .loading { display: flex; justify-content: center; padding: 2rem; }
    .full-width { width: 100%; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeaveBalancePage implements OnInit {
  private readonly api = inject(LeaveApi);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly session = inject(SessionStore);
  private readonly snack = inject(MatSnackBar);

  readonly cols = ['employee', 'type', 'opening', 'used', 'available'];
  readonly year = signal(new Date().getFullYear());
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly balances = signal<LeaveBalanceResponse[]>([]);
  readonly types = signal<LeaveTypeResponse[]>([]);
  readonly canAdjust = () => this.session.hasAny([Permissions.LEAVE_BALANCE_ADJUST]);

  readonly bulkForm = this.fb.group({
    leaveTypeId: ['', Validators.required],
    year: [new Date().getFullYear(), Validators.required],
    quantity: ['10.00', Validators.required],
    reason: ['Annual opening balance', Validators.required],
  });

  ngOnInit(): void {
    this.api.listTypes().subscribe((list) => this.types.set(list));
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listBalances({ year: this.year(), page: 0, size: 100 }).subscribe({
      next: (res) => {
        this.balances.set(res.data);
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  runBulk(): void {
    if (this.bulkForm.invalid) return;
    this.saving.set(true);
    const v = this.bulkForm.getRawValue();
    this.api.bulkOpenings(v).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.year.set(v.year);
        this.snack.open(`Created ${res.created}, skipped ${res.skipped}.`, 'Dismiss', { duration: 4000 });
        this.load();
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.snack.open(err.message, 'Dismiss', { duration: 5000 });
      },
    });
  }
}
