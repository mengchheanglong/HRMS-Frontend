import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { API_URL } from '../../../core/config/api';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ApiError, ApiResponse, EmployeeSummary } from '../../../shared/models/api.model';
import { toHttpParams } from '../../../shared/utils/http-params';

interface LecturerQualification {
  employee: EmployeeSummary;
  currentRank: string | null;
  highestDegree: { level: string; title: string } | null;
  subjects: { code: string; name: string }[];
  certifications: { name: string; expiresOn: string | null }[];
}

@Component({
  selector: 'hrms-lecturer-qualification-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatTableModule,
    PageHeaderComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  template: `
    <hrms-page-header title="Lecturer qualifications" subtitle="Search academic staff by rank, degree, and expiring certifications." />

    <form [formGroup]="filters" (ngSubmit)="load()" class="filters">
      <mat-form-field>
        <mat-label>Rank</mat-label>
        <mat-select formControlName="rank">
          <mat-option value="">All ranks</mat-option>
          <mat-option value="ASSISTANT_LECTURER">Assistant Lecturer</mat-option>
          <mat-option value="LECTURER">Lecturer</mat-option>
          <mat-option value="SENIOR_LECTURER">Senior Lecturer</mat-option>
          <mat-option value="ASSISTANT_PROFESSOR">Assistant Professor</mat-option>
          <mat-option value="ASSOCIATE_PROFESSOR">Associate Professor</mat-option>
          <mat-option value="PROFESSOR">Professor</mat-option>
        </mat-select>
      </mat-form-field>

      <mat-form-field>
        <mat-label>Degree level</mat-label>
        <mat-select formControlName="degreeLevel">
          <mat-option value="">All levels</mat-option>
          <mat-option value="BACHELOR">Bachelor</mat-option>
          <mat-option value="MASTER">Master</mat-option>
          <mat-option value="DOCTORATE">Doctorate</mat-option>
        </mat-select>
      </mat-form-field>

      <mat-form-field>
        <mat-label>Certification expires before</mat-label>
        <input matInput type="date" formControlName="certificationExpiresBefore" />
      </mat-form-field>

      <button mat-flat-button color="primary" type="submit">Search</button>
    </form>

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load lecturer qualifications.'" (retry)="load()" />
    } @else if (items().length === 0) {
      <hrms-empty-state icon="school" title="No matching lecturers" message="No academic profiles match your filters." />
    } @else {
      <table mat-table [dataSource]="items()" class="full-width">
        <ng-container matColumnDef="employee">
          <th mat-header-cell *matHeaderCellDef>Lecturer</th>
          <td mat-cell *matCellDef="let i">
            <a [routerLink]="['/employees', i.employee.id]">{{ i.employee.fullName }}</a>
          </td>
        </ng-container>
        <ng-container matColumnDef="rank">
          <th mat-header-cell *matHeaderCellDef>Rank</th>
          <td mat-cell *matCellDef="let i">{{ i.currentRank ?? '—' }}</td>
        </ng-container>
        <ng-container matColumnDef="degree">
          <th mat-header-cell *matHeaderCellDef>Highest degree</th>
          <td mat-cell *matCellDef="let i">{{ i.highestDegree ? i.highestDegree.level + ' — ' + i.highestDegree.title : '—' }}</td>
        </ng-container>
        <ng-container matColumnDef="subjects">
          <th mat-header-cell *matHeaderCellDef>Subjects</th>
          <td mat-cell *matCellDef="let i">{{ formatSubjects(i.subjects) }}</td>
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
export class LecturerQualificationPage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly cols = ['employee', 'rank', 'degree', 'subjects'];
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly items = signal<LecturerQualification[]>([]);

  readonly filters = this.fb.group({
    rank: [''],
    degreeLevel: [''],
    certificationExpiresBefore: [''],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    const v = this.filters.getRawValue();
    this.http
      .get<ApiResponse<LecturerQualification[]>>(`${API_URL}/lecturer-qualifications`, {
        params: toHttpParams({
          rank: v.rank || null,
          degreeLevel: v.degreeLevel || null,
          certificationExpiresBefore: v.certificationExpiresBefore || null,
        }),
      })
      .pipe(map((r) => r.data))
      .subscribe({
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

  formatSubjects(subjects: { code: string }[]): string {
    return subjects.length ? subjects.map((s) => s.code).join(', ') : '—';
  }
}
