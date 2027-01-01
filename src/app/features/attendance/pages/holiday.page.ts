import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { CalendarEntryResponse } from '../models/attendance.model';
import { AttendanceApi } from '../services/attendance.api';

@Component({
  selector: 'hrms-holiday-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatTableModule,
    PageHeaderComponent,
    StatusChipComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  template: `
    <hrms-page-header title="Holidays & calendar" subtitle="Campus non-working dates for all staff." />

    <div class="grid">
      <mat-card class="card">
        <h3>Add calendar entry</h3>
        <form [formGroup]="form" (ngSubmit)="add()" class="stack">
          <mat-form-field>
            <mat-label>Date</mat-label>
            <input matInput type="date" formControlName="date" />
          </mat-form-field>
          <mat-form-field>
            <mat-label>Holiday name</mat-label>
            <input matInput formControlName="name" maxlength="160" />
          </mat-form-field>
          <button mat-flat-button color="primary" type="submit" [disabled]="saving()">Add holiday</button>
        </form>
      </mat-card>

      <mat-card class="card">
        <div class="header-row">
          <h3>Entries for {{ year() }}</h3>
          <div class="year-btns">
            <button mat-stroked-button type="button" (click)="changeYear(-1)">Prev</button>
            <button mat-stroked-button type="button" (click)="changeYear(1)">Next</button>
          </div>
        </div>

        @if (loading()) {
          <div class="loading"><mat-spinner diameter="32" /></div>
        } @else if (error()) {
          <hrms-error-state [message]="error() ?? 'Failed to load calendar entries.'" (retry)="load()" />
        } @else if (entries().length === 0) {
          <hrms-empty-state icon="event" title="No holidays" message="No calendar entries recorded for this year." />
        } @else {
          <table mat-table [dataSource]="entries()" class="full-width">
            <ng-container matColumnDef="date">
              <th mat-header-cell *matHeaderCellDef>Date</th>
              <td mat-cell *matCellDef="let e">{{ e.date }}</td>
            </ng-container>
            <ng-container matColumnDef="name">
              <th mat-header-cell *matHeaderCellDef>Name</th>
              <td mat-cell *matCellDef="let e">{{ e.name }}</td>
            </ng-container>
            <ng-container matColumnDef="state">
              <th mat-header-cell *matHeaderCellDef>State</th>
              <td mat-cell *matCellDef="let e"><hrms-status-chip [status]="e.state" /></td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let e">
                @if (e.state === 'ACTIVE') {
                  <button mat-button color="warn" type="button" (click)="withdraw(e.id)">Withdraw</button>
                }
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="cols"></tr>
            <tr mat-row *matRowDef="let row; columns: cols"></tr>
          </table>
        }
      </mat-card>
    </div>
  `,
  styles: `
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 1.5rem; }
    .card { padding: 1.25rem; }
    .stack { display: flex; flex-direction: column; gap: 0.75rem; }
    .header-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
    .year-btns { display: flex; gap: 0.5rem; }
    .loading { display: flex; justify-content: center; padding: 1.5rem; }
    .full-width { width: 100%; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HolidayPage implements OnInit {
  private readonly api = inject(AttendanceApi);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly snack = inject(MatSnackBar);

  readonly cols = ['date', 'name', 'state', 'actions'];
  readonly year = signal(new Date().getFullYear());
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly entries = signal<CalendarEntryResponse[]>([]);

  readonly form = this.fb.group({
    date: ['', Validators.required],
    name: ['', [Validators.required, Validators.maxLength(160)]],
  });

  ngOnInit(): void {
    this.load();
  }

  changeYear(delta: number): void {
    this.year.update((y) => y + delta);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listCalendarEntries(this.year()).subscribe({
      next: (list) => {
        this.entries.set(list);
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  add(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.getRawValue();
    this.api.createCalendarEntry(v.date, v.name).subscribe({
      next: () => {
        this.saving.set(false);
        this.form.patchValue({ name: '' });
        this.snack.open('Holiday added.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.snack.open(err.message, 'Dismiss', { duration: 5000 });
      },
    });
  }

  withdraw(id: string): void {
    this.api.withdrawCalendarEntry(id).subscribe({
      next: () => {
        this.snack.open('Holiday withdrawn.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }
}
