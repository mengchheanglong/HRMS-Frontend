import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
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
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { AttendanceDayResponse } from '../models/attendance.model';
import { AttendanceApi } from '../services/attendance.api';

@Component({
  selector: 'hrms-attendance-list-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatPaginatorModule,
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
    <hrms-page-header title="Attendance">
      <a mat-stroked-button routerLink="/attendance/corrections">Corrections queue</a>
    </hrms-page-header>

    <form [formGroup]="filters" (ngSubmit)="reload()" class="filters">
      <mat-form-field>
        <mat-label>From</mat-label>
        <input matInput type="date" formControlName="from" />
      </mat-form-field>
      <mat-form-field>
        <mat-label>To</mat-label>
        <input matInput type="date" formControlName="to" />
      </mat-form-field>
      <mat-form-field>
        <mat-label>Status</mat-label>
        <mat-select formControlName="status">
          <mat-option value="">All statuses</mat-option>
          <mat-option value="COMPLETE">COMPLETE</mat-option>
          <mat-option value="OPEN">OPEN</mat-option>
          <mat-option value="MISSING_CHECK_OUT">MISSING_CHECK_OUT</mat-option>
          <mat-option value="ON_LEAVE">ON_LEAVE</mat-option>
          <mat-option value="NO_RECORD">NO_RECORD</mat-option>
        </mat-select>
      </mat-form-field>
      <button mat-flat-button color="primary" type="submit">Apply</button>
    </form>

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load attendance.'" (retry)="load()" />
    } @else if (rows().length === 0) {
      <hrms-empty-state icon="schedule" title="No records" message="No attendance records found in this range." />
    } @else {
      <table mat-table [dataSource]="rows()" class="full-width">
        <ng-container matColumnDef="employee">
          <th mat-header-cell *matHeaderCellDef>Employee</th>
          <td mat-cell *matCellDef="let d">
            <a [routerLink]="['/attendance', d.employee.id, d.workDate]">{{ d.employee.fullName }}</a>
          </td>
        </ng-container>
        <ng-container matColumnDef="date">
          <th mat-header-cell *matHeaderCellDef>Date</th>
          <td mat-cell *matCellDef="let d">{{ d.workDate }}</td>
        </ng-container>
        <ng-container matColumnDef="status">
          <th mat-header-cell *matHeaderCellDef>Status</th>
          <td mat-cell *matCellDef="let d"><hrms-status-chip [status]="d.status" /></td>
        </ng-container>
        <ng-container matColumnDef="in">
          <th mat-header-cell *matHeaderCellDef>In</th>
          <td mat-cell *matCellDef="let d">{{ d.effectiveIn | hrmsDateTime }}</td>
        </ng-container>
        <ng-container matColumnDef="out">
          <th mat-header-cell *matHeaderCellDef>Out</th>
          <td mat-cell *matCellDef="let d">{{ d.effectiveOut | hrmsDateTime }}</td>
        </ng-container>
        <ng-container matColumnDef="work">
          <th mat-header-cell *matHeaderCellDef>Work min</th>
          <td mat-cell *matCellDef="let d">{{ d.workMinutes ?? '—' }}</td>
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
    .filters { display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: center; margin-bottom: 1rem; }
    .loading { display: flex; justify-content: center; padding: 2rem; }
    .full-width { width: 100%; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttendanceListPage implements OnInit {
  private readonly api = inject(AttendanceApi);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly cols = ['employee', 'date', 'status', 'in', 'out', 'work'];
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly rows = signal<AttendanceDayResponse[]>([]);
  readonly total = signal(0);
  readonly page = signal(0);
  readonly size = signal(20);

  private readonly todayIso = new Date().toISOString().slice(0, 10);
  private readonly weekAgoIso = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10);

  readonly filters = this.fb.group({
    from: [this.weekAgoIso],
    to: [this.todayIso],
    status: [''],
  });

  ngOnInit(): void {
    this.load();
  }

  reload(): void {
    this.page.set(0);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    const v = this.filters.getRawValue();
    this.api
      .listDays({
        from: v.from,
        to: v.to,
        status: v.status || null,
        page: this.page(),
        size: this.size(),
      })
      .subscribe({
        next: (res) => {
          this.rows.set(res.data);
          this.total.set(res.meta.totalElements);
          this.loading.set(false);
        },
        error: (err: ApiError) => {
          this.error.set(err.message);
          this.loading.set(false);
        },
      });
  }

  onPage(event: PageEvent): void {
    this.page.set(event.pageIndex);
    this.size.set(event.pageSize);
    this.load();
  }
}
