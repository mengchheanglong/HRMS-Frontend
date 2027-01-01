import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { LeaveCalendarItem } from '../models/leave.model';
import { LeaveApi } from '../services/leave.api';

@Component({
  selector: 'hrms-leave-calendar-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatTableModule,
    PageHeaderComponent,
    StatusChipComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  template: `
    <hrms-page-header
      title="Leave calendar"
      subtitle="Who is away (no leave types or reasons shown)."
    />

    <form [formGroup]="filters" (ngSubmit)="load()" class="filters">
      <mat-form-field>
        <mat-label>From</mat-label>
        <input matInput type="date" formControlName="from" />
      </mat-form-field>
      <mat-form-field>
        <mat-label>To</mat-label>
        <input matInput type="date" formControlName="to" />
      </mat-form-field>
      <button mat-flat-button color="primary" type="submit">Show</button>
    </form>

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load leave calendar.'" (retry)="load()" />
    } @else if (items().length === 0) {
      <hrms-empty-state icon="calendar_month" title="Everyone is in" message="No pending or approved leave in this range." />
    } @else {
      <table mat-table [dataSource]="items()" class="full-width">
        <ng-container matColumnDef="employee">
          <th mat-header-cell *matHeaderCellDef>Employee</th>
          <td mat-cell *matCellDef="let i">{{ i.employee.fullName }}</td>
        </ng-container>
        <ng-container matColumnDef="dates">
          <th mat-header-cell *matHeaderCellDef>Dates</th>
          <td mat-cell *matCellDef="let i">{{ i.startDate }} — {{ i.endDate }}</td>
        </ng-container>
        <ng-container matColumnDef="dayPart">
          <th mat-header-cell *matHeaderCellDef>Part</th>
          <td mat-cell *matCellDef="let i">{{ i.dayPart }}</td>
        </ng-container>
        <ng-container matColumnDef="status">
          <th mat-header-cell *matHeaderCellDef>Status</th>
          <td mat-cell *matCellDef="let i"><hrms-status-chip [status]="i.status" /></td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="cols"></tr>
        <tr mat-row *matRowDef="let row; columns: cols"></tr>
      </table>
    }
  `,
  styles: `
    .filters { display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: center; margin-bottom: 1rem; }
    .loading { display: flex; justify-content: center; padding: 2rem; }
    .full-width { width: 100%; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeaveCalendarPage implements OnInit {
  private readonly api = inject(LeaveApi);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly cols = ['employee', 'dates', 'dayPart', 'status'];
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly items = signal<LeaveCalendarItem[]>([]);

  private readonly startIso = new Date().toISOString().slice(0, 10);
  private readonly endIso = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

  readonly filters = this.fb.group({
    from: [this.startIso],
    to: [this.endIso],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    const v = this.filters.getRawValue();
    this.api.calendar(v.from, v.to).subscribe({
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
}
