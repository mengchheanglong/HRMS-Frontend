import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute } from '@angular/router';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { Breadcrumb, PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { DepartmentResponse, DepartmentUsageResponse } from '../models/organization.model';
import { OrganizationApi } from '../services/organization.api';

@Component({
  selector: 'hrms-department-detail-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ErrorStateComponent,
    PageHeaderComponent,
    StatusChipComponent,
  ],
  template: `
    <hrms-page-header [heading]="dept()?.name ?? 'Unit detail'" [breadcrumbs]="breadcrumbs">
      @if (dept(); as d) {
        <hrms-status-chip [status]="d.status" />
        @if (d.status === 'ACTIVE') {
          <button
            matButton="outlined"
            type="button"
            [disabled]="!(usage()?.canDeactivate ?? false)"
            (click)="deactivate()"
          >
            Deactivate
          </button>
        } @else {
          <button matButton="filled" type="button" (click)="activate()">Activate</button>
        }
      }
    </hrms-page-header>

    @if (loading()) {
      <p aria-busy="true">Loading unit...</p>
    } @else if (error(); as err) {
      <hrms-error-state [error]="err" (retry)="load()" />
    } @else if (dept(); as d) {
      @if (usage(); as u) {
        <p class="usage">
          Active child units: {{ u.activeChildUnits }} · Current appointments: {{ u.currentAppointments }}
        </p>
      }
      <mat-card appearance="outlined">
        <mat-card-content>
          <form [formGroup]="form" (ngSubmit)="save()" class="hrms-form" novalidate>
            <mat-form-field appearance="outline">
              <mat-label>Code</mat-label>
              <input matInput formControlName="code" required />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Name</mat-label>
              <input matInput formControlName="name" required />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Parent unit</mat-label>
              <mat-select formControlName="parentId">
                <mat-option [value]="null">None (top level)</mat-option>
                @for (opt of otherDepartments(); track opt.id) {
                  <mat-option [value]="opt.id">{{ opt.name }} ({{ opt.code }})</mat-option>
                }
              </mat-select>
            </mat-form-field>
            <div class="hrms-form-wide hrms-actions">
              <button matButton="filled" type="submit" [disabled]="saving()">Save changes</button>
            </div>
          </form>
        </mat-card-content>
      </mat-card>
    }
  `,
  styles: `
    .usage {
      margin: 0 0 var(--hrms-space-4);
      color: var(--mat-sys-on-surface-variant);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DepartmentDetailPage implements OnInit {
  private readonly api = inject(OrganizationApi);
  private readonly route = inject(ActivatedRoute);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly breadcrumbs: readonly Breadcrumb[] = [
    { label: 'Organization', path: '/organization' },
  ];
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<unknown>(null);
  protected readonly dept = signal<DepartmentResponse | null>(null);
  protected readonly usage = signal<DepartmentUsageResponse | null>(null);
  protected readonly otherDepartments = signal<readonly DepartmentResponse[]>([]);

  protected readonly form = new FormGroup({
    code: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    parentId: new FormControl<string | null>(null),
  });

  private deptId = '';

  ngOnInit(): void {
    this.deptId = this.route.snapshot.paramMap.get('id') ?? '';
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .listDepartments()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          const found = list.find((d) => d.id === this.deptId) ?? null;
          this.dept.set(found);
          this.otherDepartments.set(list.filter((d) => d.id !== this.deptId && d.status === 'ACTIVE'));
          if (found) {
            this.form.reset({ code: found.code, name: found.name, parentId: found.parentId });
            this.api
              .departmentUsage(found.id)
              .pipe(takeUntilDestroyed(this.destroyRef))
              .subscribe({ next: (u) => this.usage.set(u) });
          }
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.error.set(err);
          this.loading.set(false);
        },
      });
  }

  protected save(): void {
    const d = this.dept();
    if (!d || this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.getRawValue();
    this.api
      .updateDepartment(d.id, {
        code: v.code.trim(),
        name: v.name.trim(),
        parentId: v.parentId,
        version: d.version,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.dept.set(updated);
          this.saving.set(false);
          this.snackBar.open('Unit updated.', 'Close', { duration: 3000 });
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.snackBar.open(err instanceof ApiError ? err.message : 'Update failed.', 'Close');
        },
      });
  }

  protected deactivate(): void {
    const d = this.dept();
    if (!d) return;
    this.api
      .deactivateDepartment(d.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.snackBar.open('Unit deactivated.', 'Close', { duration: 3000 });
          this.load();
        },
        error: (err: unknown) =>
          this.snackBar.open(err instanceof ApiError ? err.message : 'Could not deactivate.', 'Close'),
      });
  }

  protected activate(): void {
    const d = this.dept();
    if (!d) return;
    this.api
      .activateDepartment(d.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.snackBar.open('Unit activated.', 'Close', { duration: 3000 });
          this.load();
        },
      });
  }
}
