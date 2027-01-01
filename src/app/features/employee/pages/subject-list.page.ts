import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { map } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError, ApiResponse } from '../../../shared/models/api.model';

interface SubjectItem {
  id: string;
  code: string;
  name: string;
  active: boolean;
}

@Component({
  selector: 'hrms-subject-list-page',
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
    <hrms-page-header title="Subjects" subtitle="Teachable subjects catalog for lecturer academic profiles." />

    <mat-card class="card">
      <h3>Add subject</h3>
      <form [formGroup]="form" (ngSubmit)="create()" class="row">
        <mat-form-field>
          <mat-label>Code</mat-label>
          <input matInput formControlName="code" maxlength="40" />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Name</mat-label>
          <input matInput formControlName="name" maxlength="160" />
        </mat-form-field>
        <button mat-flat-button color="primary" type="submit" [disabled]="saving()">Add</button>
      </form>
    </mat-card>

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load subjects.'" (retry)="load()" />
    } @else if (subjects().length === 0) {
      <hrms-empty-state icon="menu_book" title="No subjects" message="Add your first subject above." />
    } @else {
      <table mat-table [dataSource]="subjects()" class="full-width">
        <ng-container matColumnDef="code">
          <th mat-header-cell *matHeaderCellDef>Code</th>
          <td mat-cell *matCellDef="let s">{{ s.code }}</td>
        </ng-container>
        <ng-container matColumnDef="name">
          <th mat-header-cell *matHeaderCellDef>Name</th>
          <td mat-cell *matCellDef="let s">{{ s.name }}</td>
        </ng-container>
        <ng-container matColumnDef="active">
          <th mat-header-cell *matHeaderCellDef>Status</th>
          <td mat-cell *matCellDef="let s"><hrms-status-chip [status]="s.active ? 'ACTIVE' : 'INACTIVE'" /></td>
        </ng-container>
        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let s">
            <button mat-button type="button" (click)="toggle(s)">{{ s.active ? 'Deactivate' : 'Activate' }}</button>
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
export class SubjectListPage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly snack = inject(MatSnackBar);

  readonly cols = ['code', 'name', 'active', 'actions'];
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly subjects = signal<SubjectItem[]>([]);

  readonly form = this.fb.group({
    code: ['', [Validators.required, Validators.maxLength(40)]],
    name: ['', [Validators.required, Validators.maxLength(160)]],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.http
      .get<ApiResponse<SubjectItem[]>>(`${API_URL}/subjects`)
      .pipe(map((r) => r.data))
      .subscribe({
        next: (list) => {
          this.subjects.set(list);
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
    const v = this.form.getRawValue();
    this.http
      .post<ApiResponse<SubjectItem>>(`${API_URL}/subjects`, { ...v, active: true })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.form.reset({ code: '', name: '' });
          this.snack.open('Subject added.', 'Dismiss', { duration: 3000 });
          this.load();
        },
        error: (err: ApiError) => {
          this.saving.set(false);
          this.snack.open(err.message, 'Dismiss', { duration: 5000 });
        },
      });
  }

  toggle(s: SubjectItem): void {
    this.http
      .put<ApiResponse<SubjectItem>>(`${API_URL}/subjects/${s.id}`, {
        code: s.code,
        name: s.name,
        active: !s.active,
      })
      .subscribe({
        next: () => this.load(),
        error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
      });
  }
}
