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
import { ActivatedRoute, Router } from '@angular/router';
import { Breadcrumb, PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ApiError } from '../../../shared/models/api.model';
import { EmployeeStatus, StatusChangePreview } from '../models/employment.model';
import { EmploymentApi } from '../services/employment.api';

@Component({
  selector: 'hrms-status-change-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    PageHeaderComponent,
  ],
  template: `
    <hrms-page-header heading="Change employment status" [breadcrumbs]="breadcrumbs" />

    <form [formGroup]="form" (ngSubmit)="apply()" class="hrms-form" novalidate>
      <mat-form-field appearance="outline">
        <mat-label>New status</mat-label>
        <mat-select formControlName="status" (selectionChange)="loadPreview()">
          <mat-option value="ACTIVE">Active</mat-option>
          <mat-option value="INACTIVE">Inactive</mat-option>
          <mat-option value="SEPARATED">Separated</mat-option>
        </mat-select>
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Effective date (YYYY-MM-DD)</mat-label>
        <input matInput formControlName="effectiveDate" required />
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Employee version</mat-label>
        <input matInput type="number" formControlName="version" required />
      </mat-form-field>
      <mat-form-field appearance="outline" class="hrms-form-wide">
        <mat-label>Reason</mat-label>
        <textarea matInput rows="3" formControlName="reason" required></textarea>
      </mat-form-field>

      @if (preview(); as p) {
        <mat-card appearance="outlined" class="hrms-form-wide">
          <mat-card-header><mat-card-title>Consequences preview</mat-card-title></mat-card-header>
          <mat-card-content>
            <p>Transition: {{ p.from }} → {{ p.to }}</p>
            @if (p.accessEnds) {
              <p class="warn">HRMS access will end immediately when applied.</p>
            }
            <p>Open matters requiring manual HR review: {{ p.openMatters.length }}</p>
          </mat-card-content>
        </mat-card>
      }

      <div class="hrms-form-wide hrms-actions">
        <button matButton="filled" type="submit" [disabled]="saving()">Apply status change</button>
      </div>
    </form>
  `,
  styles: `
    .warn {
      color: var(--hrms-danger);
      font-weight: 600;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusChangePage implements OnInit {
  private readonly api = inject(EmploymentApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly breadcrumbs: readonly Breadcrumb[] = [{ label: 'Employees', path: '/employees' }];
  protected readonly preview = signal<StatusChangePreview | null>(null);
  protected readonly saving = signal(false);
  private employeeId = '';

  protected readonly form = new FormGroup({
    status: new FormControl<EmployeeStatus>('INACTIVE', { nonNullable: true }),
    effectiveDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    reason: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    version: new FormControl(0, { nonNullable: true, validators: [Validators.required] }),
  });

  ngOnInit(): void {
    this.employeeId = this.route.snapshot.paramMap.get('id') ?? '';
    this.loadPreview();
  }

  protected loadPreview(): void {
    this.api
      .previewStatus(this.employeeId, this.form.controls.status.value)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (p) => this.preview.set(p),
        error: () => this.preview.set(null),
      });
  }

  protected apply(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const v = this.form.getRawValue();
    this.api
      .applyStatus(this.employeeId, {
        status: v.status,
        effectiveDate: v.effectiveDate.trim(),
        reason: v.reason.trim(),
        appointmentId: null,
        version: v.version,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.snackBar.open('Employment status updated.', 'Close', { duration: 3000 });
          void this.router.navigate(['/employees', this.employeeId]);
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.snackBar.open(err instanceof ApiError ? err.message : 'Status change failed.', 'Close');
        },
      });
  }
}
