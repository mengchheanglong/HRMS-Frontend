import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { Permissions } from '../../../core/config/permissions';
import { SessionStore } from '../../../core/services/session.store';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { ContractResponse, RenewalStatus } from '../models/contract.model';
import { ContractApi } from '../services/contract.api';

@Component({
  selector: 'hrms-contract-detail-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSnackBarModule,
    PageHeaderComponent,
    StatusChipComponent,
    ErrorStateComponent,
  ],
  template: `
    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load contract.'" (retry)="load()" />
    } @else if (contract(); as c) {
      <hrms-page-header
        [title]="c.contractType + ' — ' + c.employee.fullName"
        backLink="/contracts"
        backLabel="Back to contracts"
      >
        <hrms-status-chip [status]="c.state" />
        @if (c.state === 'DRAFT') {
          <button mat-flat-button color="primary" type="button" [disabled]="saving()" (click)="confirm()">
            Confirm contract
          </button>
          <button mat-stroked-button color="warn" type="button" [disabled]="saving()" (click)="discard()">
            Discard
          </button>
        }
        @if (c.state === 'CURRENT' && !c.nextContractId && c.endDate) {
          <a
            mat-stroked-button
            [routerLink]="['/contracts/new']"
            [queryParams]="{ previousContractId: c.id, employeeId: c.employee.id }"
          >
            Create successor
          </a>
        }
      </hrms-page-header>

      <div class="grid">
        <mat-card class="card">
          <h3>Details</h3>
          <dl class="meta-list">
            <div><dt>Employee</dt><dd>{{ c.employee.fullName }} ({{ c.employee.staffNo }})</dd></div>
            <div><dt>Appointment</dt><dd>{{ c.appointment.name }}</dd></div>
            <div><dt>Period</dt><dd>{{ c.startDate }} — {{ c.endDate ?? 'Open-ended' }}</dd></div>
            <div><dt>Renewal status</dt><dd><hrms-status-chip [status]="c.renewalStatus" /></dd></div>
            @if (c.daysLeft !== null) {
              <div>
                <dt>Status</dt>
                <dd>{{ c.expired ? 'Expired (' + (-c.daysLeft) + ' days ago)' : c.daysLeft + ' days left' }}</dd>
              </div>
            }
            @if (c.previousContractId) {
              <div><dt>Previous</dt><dd><a [routerLink]="['/contracts', c.previousContractId]">View predecessor</a></dd></div>
            }
            @if (c.nextContractId) {
              <div><dt>Next</dt><dd><a [routerLink]="['/contracts', c.nextContractId]">View successor</a></dd></div>
            }
          </dl>

          @if (c.state === 'CURRENT') {
            <div class="sub-section">
              <h4>Renewal status</h4>
              <div class="row">
                <button mat-stroked-button type="button" (click)="setRenewal('IN_REVIEW')" [disabled]="saving()">
                  Mark in review
                </button>
                <button mat-stroked-button type="button" (click)="setRenewal('NOT_RENEWED')" [disabled]="saving()">
                  Mark not renewed
                </button>
              </div>
            </div>

            <div class="sub-section">
              <h4>End contract</h4>
              <form [formGroup]="endForm" (ngSubmit)="endContract()" class="stack">
                <mat-form-field>
                  <mat-label>Ended on</mat-label>
                  <input matInput type="date" formControlName="endedOn" />
                </mat-form-field>
                <mat-form-field>
                  <mat-label>Reason</mat-label>
                  <input matInput formControlName="reason" maxlength="500" />
                </mat-form-field>
                <button mat-stroked-button color="warn" type="submit" [disabled]="saving()">End contract</button>
              </form>
            </div>
          }
        </mat-card>

        <mat-card class="card">
          <h3>Contract file</h3>
          @if (!canRestricted()) {
            <p>File status: {{ c.filePresent ? 'File attached (restricted access required to view)' : 'No file attached' }}</p>
          } @else {
            @if (c.file) {
              <p>Current file: <strong>{{ c.file.fileName }}</strong></p>
              <button mat-stroked-button type="button" (click)="downloadFile()">
                <mat-icon>download</mat-icon>
                Download file
              </button>
            } @else {
              <p>No file attached yet.</p>
            }

            @if (c.state !== 'DISCARDED') {
              <div class="sub-section">
                <h4>{{ c.filePresent ? 'Upload replacement file' : 'Attach contract file' }}</h4>
                <div class="row">
                  <input type="file" accept=".pdf,.png,.jpg,.jpeg,.txt" (change)="onFileSelected($event)" />
                  <button mat-flat-button color="primary" type="button" [disabled]="!file() || saving()" (click)="uploadFile()">
                    Upload
                  </button>
                </div>
              </div>
            }
          }
        </mat-card>
      </div>
    }
  `,
  styles: `
    .loading {
      display: flex;
      justify-content: center;
      padding: 2rem;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
      gap: 1.5rem;
    }
    .card {
      padding: 1.25rem;
    }
    .meta-list {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 0.75rem;
      margin: 0;
    }
    .meta-list dt {
      font-size: 0.8rem;
      color: var(--hrms-text-secondary);
    }
    .meta-list dd {
      margin: 0.15rem 0 0;
    }
    .sub-section {
      margin-top: 1.25rem;
      padding-top: 1rem;
      border-top: 1px solid var(--hrms-border);
    }
    .row {
      display: flex;
      gap: 0.75rem;
      flex-wrap: wrap;
      align-items: center;
    }
    .stack {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContractDetailPage implements OnInit {
  readonly id = input.required<string>();

  private readonly api = inject(ContractApi);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly session = inject(SessionStore);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly contract = signal<ContractResponse | null>(null);
  readonly file = signal<File | null>(null);

  readonly canRestricted = () => this.session.hasAny([Permissions.DOCUMENT_RESTRICTED]);

  readonly endForm = this.fb.group({
    endedOn: ['', Validators.required],
    reason: ['', [Validators.required, Validators.maxLength(500)]],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.get(this.id()).subscribe({
      next: (c) => {
        this.contract.set(c);
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  confirm(): void {
    const c = this.contract();
    if (!c) return;
    this.saving.set(true);
    this.api.confirm(c.id).subscribe({
      next: (updated) => {
        this.contract.set(updated);
        this.saving.set(false);
        this.snack.open('Contract confirmed.', 'Dismiss', { duration: 3000 });
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.snack.open(err.message, 'Dismiss', { duration: 5000 });
      },
    });
  }

  discard(): void {
    const c = this.contract();
    if (!c) return;
    this.saving.set(true);
    this.api.discard(c.id).subscribe({
      next: (updated) => {
        this.contract.set(updated);
        this.saving.set(false);
        this.snack.open('Contract discarded.', 'Dismiss', { duration: 3000 });
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.snack.open(err.message, 'Dismiss', { duration: 5000 });
      },
    });
  }

  setRenewal(status: RenewalStatus): void {
    const c = this.contract();
    if (!c) return;
    this.saving.set(true);
    this.api.updateRenewalStatus(c.id, status, c.version).subscribe({
      next: (updated) => {
        this.contract.set(updated);
        this.saving.set(false);
        this.snack.open('Renewal status updated.', 'Dismiss', { duration: 3000 });
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.snack.open(err.message, 'Dismiss', { duration: 5000 });
      },
    });
  }

  endContract(): void {
    const c = this.contract();
    if (!c || this.endForm.invalid) {
      this.endForm.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const v = this.endForm.getRawValue();
    this.api.end(c.id, v.endedOn, v.reason).subscribe({
      next: (updated) => {
        this.contract.set(updated);
        this.saving.set(false);
        this.snack.open('Contract ended.', 'Dismiss', { duration: 3000 });
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.snack.open(err.message, 'Dismiss', { duration: 5000 });
      },
    });
  }

  onFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    this.file.set(inputEl.files?.item(0) ?? null);
  }

  uploadFile(): void {
    const c = this.contract();
    const f = this.file();
    if (!c || !f) return;
    this.saving.set(true);
    this.api.attachFile(c.id, f).subscribe({
      next: (updated) => {
        this.contract.set(updated);
        this.file.set(null);
        this.saving.set(false);
        this.snack.open('Contract file uploaded.', 'Dismiss', { duration: 3000 });
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.snack.open(err.message, 'Dismiss', { duration: 5000 });
      },
    });
  }

  downloadFile(): void {
    const c = this.contract();
    if (!c?.file) return;
    this.api.downloadFile(c.id, c.file.fileName).subscribe({
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }
}
