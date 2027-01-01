import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { Permissions } from '../../../core/config/permissions';
import { SessionStore } from '../../../core/services/session.store';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import {
  Classification,
  DOCUMENT_CATEGORIES,
  DocumentCategory,
  DocumentResponse,
} from '../models/document.model';
import { DocumentApi } from '../services/document.api';

@Component({
  selector: 'hrms-document-detail-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSnackBarModule,
    MatTableModule,
    PageHeaderComponent,
    StatusChipComponent,
    ErrorStateComponent,
    HrmsDateTimePipe,
  ],
  template: `
    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load document.'" (retry)="load()" />
    } @else if (doc(); as d) {
      <hrms-page-header
        [title]="d.title"
        [backLink]="['/employees', d.employeeId, 'documents']"
        backLabel="Back to employee documents"
      >
        <hrms-status-chip [status]="d.state" />
      </hrms-page-header>

      <div class="grid">
        <mat-card class="section-card">
          <h3>Document metadata</h3>
          <form [formGroup]="metaForm" (ngSubmit)="saveMetadata()" class="form-stack">
            <mat-form-field>
              <mat-label>Title</mat-label>
              <input matInput formControlName="title" maxlength="160" />
            </mat-form-field>

            <mat-form-field>
              <mat-label>Category</mat-label>
              <mat-select formControlName="category" [disabled]="d.category === 'CONTRACT'">
                @for (cat of categories; track cat) {
                  <mat-option [value]="cat">{{ cat }}</mat-option>
                }
                @if (d.category === 'CONTRACT') {
                  <mat-option value="CONTRACT">CONTRACT</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field>
              <mat-label>Classification</mat-label>
              <mat-select formControlName="classification" [disabled]="!canRestricted() || d.category === 'CONTRACT'">
                <mat-option value="STANDARD">STANDARD</mat-option>
                <mat-option value="RESTRICTED">RESTRICTED</mat-option>
              </mat-select>
            </mat-form-field>

            <mat-checkbox formControlName="employeeVisible" [disabled]="d.category === 'CONTRACT'">
              Visible to employee
            </mat-checkbox>

            @if (d.classification === 'RESTRICTED' && metaForm.controls.classification.value === 'STANDARD') {
              <mat-form-field>
                <mat-label>Reason for lowering classification</mat-label>
                <input matInput formControlName="reason" maxlength="500" />
              </mat-form-field>
            }

            <div class="actions">
              <button mat-flat-button color="primary" type="submit" [disabled]="saving()">
                Save changes
              </button>
            </div>
          </form>
        </mat-card>

        <mat-card class="section-card">
          <h3>Versions</h3>
          @if (d.state === 'AVAILABLE') {
            <div class="version-upload">
              <input type="file" accept=".pdf,.png,.jpg,.jpeg,.txt" (change)="onNewVersionFile($event)" />
              <button
                mat-stroked-button
                type="button"
                [disabled]="!versionFile() || saving()"
                (click)="uploadNewVersion()"
              >
                <mat-icon>upload</mat-icon>
                Add version
              </button>
            </div>
          }

          <table mat-table [dataSource]="d.versions" class="full-width">
            <ng-container matColumnDef="number">
              <th mat-header-cell *matHeaderCellDef>Version</th>
              <td mat-cell *matCellDef="let v">v{{ v.number }}</td>
            </ng-container>
            <ng-container matColumnDef="fileName">
              <th mat-header-cell *matHeaderCellDef>File</th>
              <td mat-cell *matCellDef="let v">{{ v.file.fileName }}</td>
            </ng-container>
            <ng-container matColumnDef="uploadedAt">
              <th mat-header-cell *matHeaderCellDef>Uploaded</th>
              <td mat-cell *matCellDef="let v">{{ v.uploadedAt | hrmsDateTime }}</td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let v">
                <button mat-icon-button type="button" (click)="download(v.number, v.file.fileName)">
                  <mat-icon>download</mat-icon>
                </button>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="versionColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: versionColumns"></tr>
          </table>

          @if (d.state === 'AVAILABLE') {
            <div class="withdraw-box">
              <h4>Withdraw document</h4>
              <form [formGroup]="withdrawForm" (ngSubmit)="withdraw()" class="form-stack">
                <mat-form-field>
                  <mat-label>Reason</mat-label>
                  <input matInput formControlName="reason" maxlength="500" />
                </mat-form-field>
                <button mat-stroked-button color="warn" type="submit" [disabled]="saving()">
                  Withdraw document
                </button>
              </form>
            </div>
          } @else if (d.withdrawReason) {
            <p class="withdraw-note">Withdrawn reason: {{ d.withdrawReason }}</p>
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
    .section-card {
      padding: 1.25rem;
    }
    .form-stack {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .version-upload {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex-wrap: wrap;
      margin-bottom: 1rem;
    }
    .withdraw-box {
      margin-top: 1.5rem;
      padding-top: 1rem;
      border-top: 1px solid var(--hrms-border);
    }
    .withdraw-note {
      margin-top: 1rem;
      color: var(--hrms-text-secondary);
    }
    .full-width {
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DocumentDetailPage implements OnInit {
  readonly id = input.required<string>();

  private readonly api = inject(DocumentApi);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly session = inject(SessionStore);
  private readonly snack = inject(MatSnackBar);

  readonly categories = DOCUMENT_CATEGORIES;
  readonly versionColumns = ['number', 'fileName', 'uploadedAt', 'actions'];

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly doc = signal<DocumentResponse | null>(null);
  readonly versionFile = signal<File | null>(null);

  readonly canRestricted = () => this.session.hasAny([Permissions.DOCUMENT_RESTRICTED]);

  readonly metaForm = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(160)]],
    category: ['EMPLOYMENT' as DocumentCategory, Validators.required],
    classification: ['STANDARD' as Classification, Validators.required],
    employeeVisible: [false],
    reason: [''],
  });

  readonly withdrawForm = this.fb.group({
    reason: ['', [Validators.required, Validators.maxLength(500)]],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.get(this.id()).subscribe({
      next: (d) => {
        this.doc.set(d);
        this.metaForm.patchValue({
          title: d.title,
          category: d.category,
          classification: d.classification,
          employeeVisible: d.employeeVisible,
          reason: '',
        });
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  saveMetadata(): void {
    const d = this.doc();
    if (!d || this.metaForm.invalid) {
      return;
    }
    this.saving.set(true);
    const val = this.metaForm.getRawValue();
    this.api
      .update(d.id, {
        title: val.title,
        category: val.category,
        classification: val.classification,
        employeeVisible: val.employeeVisible,
        reason: val.reason || null,
        version: d.version,
      })
      .subscribe({
        next: (updated) => {
          this.doc.set(updated);
          this.saving.set(false);
          this.snack.open('Document updated.', 'Dismiss', { duration: 3000 });
        },
        error: (err: ApiError) => {
          this.saving.set(false);
          this.snack.open(err.message, 'Dismiss', { duration: 5000 });
        },
      });
  }

  onNewVersionFile(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    this.versionFile.set(inputEl.files?.item(0) ?? null);
  }

  uploadNewVersion(): void {
    const d = this.doc();
    const file = this.versionFile();
    if (!d || !file) {
      return;
    }
    this.saving.set(true);
    this.api.addVersion(d.id, file).subscribe({
      next: (updated) => {
        this.doc.set(updated);
        this.versionFile.set(null);
        this.saving.set(false);
        this.snack.open('New version uploaded.', 'Dismiss', { duration: 3000 });
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.snack.open(err.message, 'Dismiss', { duration: 5000 });
      },
    });
  }

  withdraw(): void {
    const d = this.doc();
    if (!d || this.withdrawForm.invalid) {
      this.withdrawForm.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.api.withdraw(d.id, this.withdrawForm.controls.reason.value).subscribe({
      next: (updated) => {
        this.doc.set(updated);
        this.saving.set(false);
        this.snack.open('Document withdrawn.', 'Dismiss', { duration: 3000 });
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.snack.open(err.message, 'Dismiss', { duration: 5000 });
      },
    });
  }

  download(versionNumber: number, fileName: string): void {
    const d = this.doc();
    if (!d) {
      return;
    }
    this.api.downloadVersion(d.id, versionNumber, fileName).subscribe({
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }
}
