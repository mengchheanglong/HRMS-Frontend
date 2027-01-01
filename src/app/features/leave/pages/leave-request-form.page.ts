import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ApiError } from '../../../shared/models/api.model';
import { DayPart, LeavePreviewResponse, LeaveTypeResponse } from '../models/leave.model';
import { LeaveApi } from '../services/leave.api';

@Component({
  selector: 'hrms-leave-request-form-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSnackBarModule,
    PageHeaderComponent,
  ],
  template: `
    <hrms-page-header
      title="New leave request"
      subtitle="Demonstration policy, not an official entitlement."
      backLink="/me/leave"
      backLabel="Back to my leave"
    />

    <mat-card class="form-card">
      <form [formGroup]="form" (ngSubmit)="submit()" class="stack">
        <mat-form-field>
          <mat-label>Leave type</mat-label>
          <mat-select formControlName="leaveTypeId">
            @for (t of types(); track t.id) {
              <mat-option [value]="t.id">{{ t.name }} ({{ t.code }})</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <div class="row">
          <mat-form-field>
            <mat-label>Start date</mat-label>
            <input matInput type="date" formControlName="startDate" />
          </mat-form-field>
          <mat-form-field>
            <mat-label>End date</mat-label>
            <input matInput type="date" formControlName="endDate" />
          </mat-form-field>
        </div>

        <mat-form-field>
          <mat-label>Day part</mat-label>
          <mat-select formControlName="dayPart">
            <mat-option value="FULL">Full day(s)</mat-option>
            <mat-option value="FIRST_HALF">First half</mat-option>
            <mat-option value="SECOND_HALF">Second half</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field>
          <mat-label>Note for approver (optional)</mat-label>
          <input matInput formControlName="approverNote" maxlength="500" />
        </mat-form-field>

        <mat-form-field>
          <mat-label>Private reason (visible only to you and restricted HR)</mat-label>
          <input matInput formControlName="privateReason" maxlength="500" />
        </mat-form-field>

        <div class="actions">
          <button mat-stroked-button type="button" (click)="runPreview()">Preview quantity</button>
          <button mat-flat-button color="primary" type="submit" [disabled]="saving()">Submit request</button>
        </div>
      </form>

      @if (previewResult(); as p) {
        <div class="preview-box">
          <p>Calculated quantity: <strong>{{ p.quantity }} days</strong></p>
          @if (p.balance !== null) {
            <p>Current balance: {{ p.balance }} · After approval: {{ p.balanceAfter }}</p>
          }
          @if (p.problems.length > 0) {
            <p class="warn">Issues: {{ p.problems.join(', ') }}</p>
          }
        </div>
      }
    </mat-card>
  `,
  styles: `
    .form-card { padding: 1.5rem; max-width: 680px; }
    .stack { display: flex; flex-direction: column; gap: 0.75rem; }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
    .actions { display: flex; gap: 0.75rem; justify-content: flex-end; }
    .preview-box { margin-top: 1rem; padding: 1rem; border-top: 1px solid var(--hrms-border); }
    .warn { color: var(--hrms-error, #b3261e); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeaveRequestFormPage implements OnInit {
  private readonly api = inject(LeaveApi);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly router = inject(Router);
  private readonly snack = inject(MatSnackBar);

  private readonly requestKey = crypto.randomUUID();
  readonly types = signal<LeaveTypeResponse[]>([]);
  readonly previewResult = signal<LeavePreviewResponse | null>(null);
  readonly saving = signal(false);

  readonly form = this.fb.group({
    leaveTypeId: ['', Validators.required],
    startDate: ['', Validators.required],
    endDate: ['', Validators.required],
    dayPart: ['FULL' as DayPart, Validators.required],
    approverNote: [''],
    privateReason: [''],
  });

  ngOnInit(): void {
    this.api.listTypes().subscribe((list) => this.types.set(list.filter((t) => t.status === 'ACTIVE')));
  }

  runPreview(): void {
    const v = this.form.getRawValue();
    if (!v.leaveTypeId || !v.startDate || !v.endDate) return;
    this.api
      .preview({
        leaveTypeId: v.leaveTypeId,
        startDate: v.startDate,
        endDate: v.endDate,
        dayPart: v.dayPart,
      })
      .subscribe({
        next: (p) => this.previewResult.set(p),
        error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
      });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const v = this.form.getRawValue();
    this.api
      .submit({
        requestKey: this.requestKey,
        leaveTypeId: v.leaveTypeId,
        startDate: v.startDate,
        endDate: v.endDate,
        dayPart: v.dayPart,
        approverNote: v.approverNote || null,
        privateReason: v.privateReason || null,
      })
      .subscribe({
        next: (created) => {
          this.saving.set(false);
          this.snack.open('Leave request submitted.', 'Dismiss', { duration: 3000 });
          void this.router.navigate(['/me/leave', created.id]);
        },
        error: (err: ApiError) => {
          this.saving.set(false);
          this.snack.open(err.message, 'Dismiss', { duration: 5000 });
        },
      });
  }
}
