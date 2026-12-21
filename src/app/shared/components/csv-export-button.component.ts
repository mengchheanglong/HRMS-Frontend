import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';
import { API_URL } from '../../core/config/api';
import { FileDownloadService } from '../../core/services/file-download.service';
import { ApiError } from '../models/api.model';
import { toHttpParams } from '../utils/http-params';

/** Downloads a report with the filters that are on the screen. */
@Component({
  selector: 'hrms-csv-export-button',
  imports: [MatButtonModule, MatIconModule],
  template: `
    <button matButton="outlined" type="button" [disabled]="busy()" (click)="export()">
      <mat-icon>download</mat-icon>
      {{ busy() ? 'Exporting' : 'Export CSV' }}
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CsvExportButtonComponent {
  private readonly files = inject(FileDownloadService);
  private readonly messages = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  /** Path after /api/v1, such as "/reports/headcount/export". */
  readonly path = input.required<string>();
  readonly filters = input<Record<string, string>>({});
  readonly fileName = input('report.csv');

  protected readonly busy = signal(false);

  protected export(): void {
    this.busy.set(true);
    this.files
      .download(API_URL + this.path(), this.fileName(), toHttpParams(this.filters()))
      .pipe(
        finalize(() => this.busy.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        error: (error: unknown) =>
          this.messages.open(
            error instanceof ApiError ? error.message : 'The export failed. Try again.',
            'Close',
          ),
      });
  }
}
