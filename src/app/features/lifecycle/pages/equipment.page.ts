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
import { LookupService } from '../../../core/services/lookup.service';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ApiError, EmployeeSummary } from '../../../shared/models/api.model';
import { EquipmentResponse } from '../models/lifecycle.model';
import { LifecycleApi } from '../services/lifecycle.api';

@Component({
  selector: 'hrms-equipment-page',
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
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  template: `
    <hrms-page-header title="Equipment" backLink="/lifecycle/checklists" backLabel="Back to checklists" />

    <mat-card class="card">
      <h3>Issue equipment</h3>
      <form [formGroup]="form" (ngSubmit)="issue()" class="row">
        <mat-form-field>
          <mat-label>Employee</mat-label>
          <mat-select formControlName="employeeId">
            @for (e of employees(); track e.id) {
              <mat-option [value]="e.id">{{ e.fullName }} ({{ e.staffNo }})</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Item name</mat-label>
          <input matInput formControlName="itemName" maxlength="160" />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Serial number</mat-label>
          <input matInput formControlName="serialNo" maxlength="80" />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Issued on</mat-label>
          <input matInput type="date" formControlName="issuedOn" />
        </mat-form-field>
        <button mat-flat-button color="primary" type="submit" [disabled]="saving()">Issue</button>
      </form>
    </mat-card>

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load equipment.'" (retry)="load()" />
    } @else if (items().length === 0) {
      <hrms-empty-state icon="laptop" title="No equipment" message="No equipment has been issued yet." />
    } @else {
      <table mat-table [dataSource]="items()" class="full-width">
        <ng-container matColumnDef="employee">
          <th mat-header-cell *matHeaderCellDef>Employee</th>
          <td mat-cell *matCellDef="let e">{{ e.employee.fullName }}</td>
        </ng-container>
        <ng-container matColumnDef="item">
          <th mat-header-cell *matHeaderCellDef>Item</th>
          <td mat-cell *matCellDef="let e">{{ e.itemName }} {{ e.serialNo ? '(' + e.serialNo + ')' : '' }}</td>
        </ng-container>
        <ng-container matColumnDef="issued">
          <th mat-header-cell *matHeaderCellDef>Issued</th>
          <td mat-cell *matCellDef="let e">{{ e.issuedOn }}</td>
        </ng-container>
        <ng-container matColumnDef="returned">
          <th mat-header-cell *matHeaderCellDef>Returned</th>
          <td mat-cell *matCellDef="let e">{{ e.returnedOn ? e.returnedOn + ' (' + e.returnCondition + ')' : 'Outstanding' }}</td>
        </ng-container>
        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let e">
            @if (!e.returnedOn) {
              <button mat-stroked-button type="button" (click)="markReturned(e.id)">Record return</button>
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
export class EquipmentPage implements OnInit {
  private readonly api = inject(LifecycleApi);
  private readonly lookup = inject(LookupService);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly snack = inject(MatSnackBar);

  readonly cols = ['employee', 'item', 'issued', 'returned', 'actions'];
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly items = signal<EquipmentResponse[]>([]);
  readonly employees = signal<EmployeeSummary[]>([]);

  readonly form = this.fb.group({
    employeeId: ['', Validators.required],
    itemName: ['', [Validators.required, Validators.maxLength(160)]],
    serialNo: [''],
    issuedOn: [new Date().toISOString().slice(0, 10), Validators.required],
  });

  ngOnInit(): void {
    this.lookup.employees('').subscribe((list) => this.employees.set(list));
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listEquipment().subscribe({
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

  issue(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.getRawValue();
    this.api
      .issueEquipment({
        employeeId: v.employeeId,
        itemName: v.itemName,
        serialNo: v.serialNo || null,
        issuedOn: v.issuedOn,
        note: null,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.form.patchValue({ itemName: '', serialNo: '' });
          this.snack.open('Equipment issued.', 'Dismiss', { duration: 3000 });
          this.load();
        },
        error: (err: ApiError) => {
          this.saving.set(false);
          this.snack.open(err.message, 'Dismiss', { duration: 5000 });
        },
      });
  }

  markReturned(id: string): void {
    const cond = window.prompt('Return condition (e.g. Good):', 'Good')?.trim();
    if (!cond) return;
    this.api.returnEquipment(id, new Date().toISOString().slice(0, 10), cond).subscribe({
      next: () => {
        this.snack.open('Equipment return recorded.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }
}
