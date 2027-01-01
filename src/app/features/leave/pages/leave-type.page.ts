import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { LeaveTypeResponse } from '../models/leave.model';
import { LeaveApi } from '../services/leave.api';

@Component({
  selector: 'hrms-leave-type-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatTableModule,
    PageHeaderComponent,
    StatusChipComponent,
    ErrorStateComponent,
  ],
  template: `
    <hrms-page-header
      title="Leave types"
      subtitle="Demonstration policy, not an official entitlement."
    />

    <mat-card class="card">
      <h3>New leave type</h3>
      <form [formGroup]="form" (ngSubmit)="create()" class="row">
        <mat-form-field>
          <mat-label>Code</mat-label>
          <input matInput formControlName="code" maxlength="40" />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Name</mat-label>
          <input matInput formControlName="name" maxlength="120" />
        </mat-form-field>
        <mat-checkbox formControlName="balanceTracked">Balance tracked</mat-checkbox>
        <mat-checkbox formControlName="confidential">Confidential</mat-checkbox>
        <button mat-flat-button color="primary" type="submit" [disabled]="saving()">Create</button>
      </form>
    </mat-card>

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load leave types.'" (retry)="load()" />
    } @else {
      <table mat-table [dataSource]="types()" class="full-width">
        <ng-container matColumnDef="code">
          <th mat-header-cell *matHeaderCellDef>Code</th>
          <td mat-cell *matCellDef="let t">{{ t.code }}</td>
        </ng-container>
        <ng-container matColumnDef="name">
          <th mat-header-cell *matHeaderCellDef>Name</th>
          <td mat-cell *matCellDef="let t">{{ t.name }}</td>
        </ng-container>
        <ng-container matColumnDef="tracked">
          <th mat-header-cell *matHeaderCellDef>Tracked</th>
          <td mat-cell *matCellDef="let t">{{ t.balanceTracked ? 'Yes' : 'No' }}</td>
        </ng-container>
        <ng-container matColumnDef="confidential">
          <th mat-header-cell *matHeaderCellDef>Confidential</th>
          <td mat-cell *matCellDef="let t">{{ t.confidential ? 'Yes' : 'No' }}</td>
        </ng-container>
        <ng-container matColumnDef="status">
          <th mat-header-cell *matHeaderCellDef>Status</th>
          <td mat-cell *matCellDef="let t"><hrms-status-chip [status]="t.status" /></td>
        </ng-container>
        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let t">
            @if (t.status === 'ACTIVE') {
              <button mat-button color="warn" type="button" (click)="deactivate(t.id)">Deactivate</button>
            }
          </td>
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
export class LeaveTypePage implements OnInit {
  private readonly api = inject(LeaveApi);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly snack = inject(MatSnackBar);

  readonly cols = ['code', 'name', 'tracked', 'confidential', 'status', 'actions'];
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly types = signal<LeaveTypeResponse[]>([]);

  readonly form = this.fb.group({
    code: ['', [Validators.required, Validators.maxLength(40)]],
    name: ['', [Validators.required, Validators.maxLength(120)]],
    balanceTracked: [true],
    confidential: [false],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listTypes().subscribe({
      next: (list) => {
        this.types.set(list);
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  create(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.api.createType(this.form.getRawValue()).subscribe({
      next: () => {
        this.saving.set(false);
        this.form.reset({ code: '', name: '', balanceTracked: true, confidential: false });
        this.snack.open('Leave type created.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.snack.open(err.message, 'Dismiss', { duration: 5000 });
      },
    });
  }

  deactivate(id: string): void {
    this.api.deactivateType(id).subscribe({
      next: () => {
        this.snack.open('Leave type deactivated.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }
}
