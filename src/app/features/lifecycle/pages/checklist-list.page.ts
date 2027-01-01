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
import { RouterLink } from '@angular/router';
import { LookupService } from '../../../core/services/lookup.service';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError, EmployeeSummary } from '../../../shared/models/api.model';
import { ChecklistResponse } from '../models/lifecycle.model';
import { LifecycleApi } from '../services/lifecycle.api';

@Component({
  selector: 'hrms-checklist-list-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSnackBarModule,
    MatTableModule,
    PageHeaderComponent,
    StatusChipComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  template: `
    <hrms-page-header title="Onboarding & exit checklists">
      <a mat-stroked-button routerLink="/lifecycle/templates">Templates</a>
      <a mat-stroked-button routerLink="/lifecycle/departures">Departures</a>
      <a mat-stroked-button routerLink="/lifecycle/equipment">Equipment</a>
    </hrms-page-header>

    <mat-card class="card">
      <h3>Start onboarding checklist</h3>
      <form [formGroup]="startForm" (ngSubmit)="start()" class="row">
        <mat-form-field>
          <mat-label>Employee</mat-label>
          <mat-select formControlName="employeeId">
            @for (e of employees(); track e.id) {
              <mat-option [value]="e.id">{{ e.fullName }} ({{ e.staffNo }})</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Start date</mat-label>
          <input matInput type="date" formControlName="startDate" />
        </mat-form-field>
        <button mat-flat-button color="primary" type="submit" [disabled]="saving()">Start</button>
      </form>
    </mat-card>

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load checklists.'" (retry)="load()" />
    } @else if (checklists().length === 0) {
      <hrms-empty-state icon="checklist" title="No checklists" message="No onboarding or offboarding checklists exist yet." />
    } @else {
      <table mat-table [dataSource]="checklists()" class="full-width">
        <ng-container matColumnDef="employee">
          <th mat-header-cell *matHeaderCellDef>Employee</th>
          <td mat-cell *matCellDef="let c">
            <a [routerLink]="['/lifecycle/checklists', c.id]">{{ c.employee.fullName }}</a>
          </td>
        </ng-container>
        <ng-container matColumnDef="type">
          <th mat-header-cell *matHeaderCellDef>Type</th>
          <td mat-cell *matCellDef="let c"><hrms-status-chip [status]="c.type" /></td>
        </ng-container>
        <ng-container matColumnDef="startDate">
          <th mat-header-cell *matHeaderCellDef>Start / anchor</th>
          <td mat-cell *matCellDef="let c">{{ c.startDate }}</td>
        </ng-container>
        <ng-container matColumnDef="progress">
          <th mat-header-cell *matHeaderCellDef>Progress</th>
          <td mat-cell *matCellDef="let c">{{ c.progress.completed + c.progress.waived }} / {{ c.progress.total }}</td>
        </ng-container>
        <ng-container matColumnDef="status">
          <th mat-header-cell *matHeaderCellDef>Status</th>
          <td mat-cell *matCellDef="let c"><hrms-status-chip [status]="c.status" /></td>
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
export class ChecklistListPage implements OnInit {
  private readonly api = inject(LifecycleApi);
  private readonly lookup = inject(LookupService);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly snack = inject(MatSnackBar);

  readonly cols = ['employee', 'type', 'startDate', 'progress', 'status'];
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly checklists = signal<ChecklistResponse[]>([]);
  readonly employees = signal<EmployeeSummary[]>([]);

  readonly startForm = this.fb.group({
    employeeId: ['', Validators.required],
    startDate: [new Date().toISOString().slice(0, 10), Validators.required],
  });

  ngOnInit(): void {
    this.lookup.employees('').subscribe((list) => this.employees.set(list));
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listChecklists({ page: 0, size: 50 }).subscribe({
      next: (res) => {
        this.checklists.set(res.data);
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  start(): void {
    if (this.startForm.invalid) return;
    this.saving.set(true);
    const v = this.startForm.getRawValue();
    this.api.startChecklist({ employeeId: v.employeeId, templateId: null, startDate: v.startDate }).subscribe({
      next: () => {
        this.saving.set(false);
        this.snack.open('Onboarding checklist started.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.snack.open(err.message, 'Dismiss', { duration: 5000 });
      },
    });
  }
}
