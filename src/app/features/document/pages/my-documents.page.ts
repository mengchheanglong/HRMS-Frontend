import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ApiError } from '../../../shared/models/api.model';
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { MyDocumentResponse } from '../models/document.model';
import { DocumentApi } from '../services/document.api';

@Component({
  selector: 'hrms-my-documents-page',
  standalone: true,
  imports: [
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatTableModule,
    PageHeaderComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    HrmsDateTimePipe,
  ],
  template: `
    <hrms-page-header title="My documents" subtitle="Documents shared with you by HR." />

    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load your documents.'" (retry)="load()" />
    } @else if (documents().length === 0) {
      <hrms-empty-state icon="folder_open" title="No documents" message="No documents have been shared with you yet." />
    } @else {
      <table mat-table [dataSource]="documents()" class="full-width">
        <ng-container matColumnDef="title">
          <th mat-header-cell *matHeaderCellDef>Title</th>
          <td mat-cell *matCellDef="let d">{{ d.title }}</td>
        </ng-container>
        <ng-container matColumnDef="category">
          <th mat-header-cell *matHeaderCellDef>Category</th>
          <td mat-cell *matCellDef="let d">{{ d.category }}</td>
        </ng-container>
        <ng-container matColumnDef="fileName">
          <th mat-header-cell *matHeaderCellDef>File</th>
          <td mat-cell *matCellDef="let d">{{ d.file.fileName }}</td>
        </ng-container>
        <ng-container matColumnDef="uploadedAt">
          <th mat-header-cell *matHeaderCellDef>Updated</th>
          <td mat-cell *matCellDef="let d">{{ d.file.uploadedAt | hrmsDateTime }}</td>
        </ng-container>
        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let d">
            <button mat-stroked-button type="button" (click)="download(d)">
              <mat-icon>download</mat-icon>
              Download
            </button>
          </td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
        <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
      </table>
    }
  `,
  styles: `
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
export class MyDocumentsPage implements OnInit {
  private readonly api = inject(DocumentApi);
  private readonly snack = inject(MatSnackBar);

  readonly displayedColumns = ['title', 'category', 'fileName', 'uploadedAt', 'actions'];
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly documents = signal<MyDocumentResponse[]>([]);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listMine().subscribe({
      next: (docs) => {
        this.documents.set(docs);
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  download(doc: MyDocumentResponse): void {
    this.api.downloadMine(doc.id, doc.file.fileName).subscribe({
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }
}
