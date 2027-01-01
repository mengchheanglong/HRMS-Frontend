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
import { RouterLink } from '@angular/router';
import { Permissions } from '../../../core/config/permissions';
import { SessionStore } from '../../../core/services/session.store';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import {
  Classification,
  DOCUMENT_CATEGORIES,
  DocumentCategory,
  DocumentResponse,
  DocumentState,
} from '../models/document.model';
import { DocumentApi } from '../services/document.api';

@Component({
  selector: 'hrms-employee-documents-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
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
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  template: `
    <hrms-page-header
      title="Employee documents"
      [backLink]="['/employees', id()]"
      backLabel="Back to employee"
    >
      <button mat-flat-button color="primary" type="button" (click)="showUpload.set(!showUpload())">
        <mat-icon>upload_file</mat-icon>
        {{ showUpload() ? 'Close upload' : 'Upload document' }}
      </button>
    </hrms-page-header>

    @if (restrictedNotShown()) {
      <mat-card class="notice-card">
        <mat-icon>lock</mat-icon>
        <span>Restricted documents are hidden because your role does not include restricted document access.</span>
      </mat-card>
    }

    @if (showUpload()) {
      <mat-card class="upload-card">
        <h3>Upload new document</h3>
        <form [formGroup]="uploadForm" (ngSubmit)="submitUpload()" class="form-grid">
          <mat-form-field>
            <mat-label>Title</mat-label>
            <input matInput formControlName="title" maxlength="160" />
          </mat-form-field>

          <mat-form-field>
            <mat-label>Category</mat-label>
            <mat-select formControlName="category">
              @for (cat of categories; track cat) {
                <mat-option [value]="cat">{{ cat }}</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <mat-form-field>
            <mat-label>Classification</mat-label>
            <mat-select formControlName="classification">
              <mat-option value="STANDARD">STANDARD</mat-option>
              @if (canRestricted()) {
                <mat-option value="RESTRICTED">RESTRICTED</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <div class="file-row">
            <input type="file" accept=".pdf,.png,.jpg,.jpeg,.txt" (change)="onFileSelected($event)" />
            <mat-checkbox formControlName="employeeVisible">Visible to employee</mat-checkbox>
          </div>

          <div class="actions">
            <button mat-flat-button color="primary" type="submit" [disabled]="uploading() || !selectedFile()">
              {{ uploading() ? 'Uploading...' : 'Upload' }}
            </button>
          </div>
        </form>
      </mat-card>
    }

    <div class="filters">
      <mat-form-field>
        <mat-label>Category</mat-label>
        <mat-select [value]="categoryFilter()" (selectionChange)="onCategoryChange($event.value)">
          <mat-option [value]="null">All categories</mat-option>
          @for (cat of categories; track cat) {
            <mat-option [value]="cat">{{ cat }}</mat-option>
          }
          <mat-option value="CONTRACT">CONTRACT</mat-option>
        </mat-select>
      </mat-form-field>

      <mat-form-field>
        <mat-label>State</mat-label>
        <mat-select [value]="stateFilter()" (selectionChange)="onStateChange($event.value)">
          <mat-option [value]="null">All states</mat-option>
          <mat-option value="AVAILABLE">AVAILABLE</mat-option>
          <mat-option value="WITHDRAWN">WITHDRAWN</mat-option>
        </mat-select>
      </mat-form-field>
    </div>

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load documents.'" (retry)="load()" />
    } @else if (documents().length === 0) {
      <hrms-empty-state icon="folder_open" title="No documents" message="No documents match the current filters." />
    } @else {
      <table mat-table [dataSource]="documents()" class="full-width">
        <ng-container matColumnDef="title">
          <th mat-header-cell *matHeaderCellDef>Title</th>
          <td mat-cell *matCellDef="let d">
            <a [routerLink]="['/documents', d.id]">{{ d.title }}</a>
          </td>
        </ng-container>
        <ng-container matColumnDef="category">
          <th mat-header-cell *matHeaderCellDef>Category</th>
          <td mat-cell *matCellDef="let d">{{ d.category }}</td>
        </ng-container>
        <ng-container matColumnDef="classification">
          <th mat-header-cell *matHeaderCellDef>Classification</th>
          <td mat-cell *matCellDef="let d"><hrms-status-chip [status]="d.classification" /></td>
        </ng-container>
        <ng-container matColumnDef="visible">
          <th mat-header-cell *matHeaderCellDef>Employee visible</th>
          <td mat-cell *matCellDef="let d">{{ d.employeeVisible ? 'Yes' : 'No' }}</td>
        </ng-container>
        <ng-container matColumnDef="state">
          <th mat-header-cell *matHeaderCellDef>State</th>
          <td mat-cell *matCellDef="let d"><hrms-status-chip [status]="d.state" /></td>
        </ng-container>
        <ng-container matColumnDef="file">
          <th mat-header-cell *matHeaderCellDef>Current file</th>
          <td mat-cell *matCellDef="let d">{{ d.current?.fileName ?? '—' }}</td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
        <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
      </table>
    }
  `,
  styles: `
    .notice-card {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.75rem 1rem;
      margin-bottom: 1rem;
    }
    .upload-card {
      padding: 1rem;
      margin-bottom: 1.5rem;
    }
    .form-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 1rem;
    }
    .file-row {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      justify-content: center;
    }
    .actions {
      grid-column: 1 / -1;
      display: flex;
      justify-content: flex-end;
    }
    .filters {
      display: flex;
      gap: 1rem;
      flex-wrap: wrap;
      margin-bottom: 1rem;
    }
    .loading {
      display: flex;
      justify-content: center;
      padding: 2rem;
    }
    .full-width {
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeDocumentsPage implements OnInit {
  readonly id = input.required<string>();

  private readonly api = inject(DocumentApi);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly session = inject(SessionStore);
  private readonly snack = inject(MatSnackBar);

  readonly categories = DOCUMENT_CATEGORIES;
  readonly displayedColumns = ['title', 'category', 'classification', 'visible', 'state', 'file'];

  readonly loading = signal(true);
  readonly uploading = signal(false);
  readonly error = signal<string | null>(null);
  readonly documents = signal<DocumentResponse[]>([]);
  readonly restrictedNotShown = signal(false);
  readonly showUpload = signal(false);
  readonly selectedFile = signal<File | null>(null);
  readonly categoryFilter = signal<DocumentCategory | null>(null);
  readonly stateFilter = signal<DocumentState | null>(null);

  readonly canRestricted = () => this.session.hasAny([Permissions.DOCUMENT_RESTRICTED]);

  readonly uploadForm = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(160)]],
    category: ['EMPLOYMENT' as DocumentCategory, Validators.required],
    classification: ['STANDARD' as Classification, Validators.required],
    employeeVisible: [false],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .listForEmployee(this.id(), {
        category: this.categoryFilter(),
        state: this.stateFilter(),
      })
      .subscribe({
        next: (res) => {
          this.documents.set(res.documents);
          this.restrictedNotShown.set(res.restrictedNotShown);
          this.loading.set(false);
        },
        error: (err: ApiError) => {
          this.error.set(err.message);
          this.loading.set(false);
        },
      });
  }

  onCategoryChange(val: DocumentCategory | null): void {
    this.categoryFilter.set(val);
    this.load();
  }

  onStateChange(val: DocumentState | null): void {
    this.stateFilter.set(val);
    this.load();
  }

  onFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    this.selectedFile.set(inputEl.files?.item(0) ?? null);
  }

  submitUpload(): void {
    const file = this.selectedFile();
    if (this.uploadForm.invalid || !file) {
      this.uploadForm.markAllAsTouched();
      return;
    }
    this.uploading.set(true);
    const val = this.uploadForm.getRawValue();
    this.api.upload(this.id(), val, file).subscribe({
      next: () => {
        this.uploading.set(false);
        this.showUpload.set(false);
        this.selectedFile.set(null);
        this.uploadForm.reset({
          title: '',
          category: 'EMPLOYMENT',
          classification: 'STANDARD',
          employeeVisible: false,
        });
        this.snack.open('Document uploaded.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => {
        this.uploading.set(false);
        this.snack.open(err.message, 'Dismiss', { duration: 5000 });
      },
    });
  }
}
