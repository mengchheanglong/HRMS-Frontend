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
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  CellDirective,
  DataTableComponent,
  TableColumn,
} from '../../../shared/components/data-table.component';
import { Breadcrumb, PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { PositionResponse } from '../models/organization.model';
import { OrganizationApi } from '../services/organization.api';

@Component({
  selector: 'hrms-position-list-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    CellDirective,
    DataTableComponent,
    PageHeaderComponent,
    StatusChipComponent,
  ],
  template: `
    <hrms-page-header heading="Positions" [breadcrumbs]="breadcrumbs" />

    <mat-card appearance="outlined" class="create-card">
      <mat-card-header><mat-card-title>Add position</mat-card-title></mat-card-header>
      <mat-card-content>
        <form [formGroup]="form" (ngSubmit)="create()" class="hrms-form" novalidate>
          <mat-form-field appearance="outline">
            <mat-label>Code</mat-label>
            <input matInput formControlName="code" required />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Title</mat-label>
            <input matInput formControlName="title" required />
          </mat-form-field>
          <div class="hrms-actions">
            <button matButton="filled" type="submit" [disabled]="saving()">Create position</button>
          </div>
        </form>
      </mat-card-content>
    </mat-card>

    <hrms-data-table
      caption="Positions"
      [columns]="columns"
      [rows]="rows()"
      [loading]="loading()"
      [error]="error()"
      emptyHeading="No positions yet"
      (retry)="load()"
    >
      <ng-template hrmsCell="status" let-row>
        <hrms-status-chip [status]="row.status" />
      </ng-template>
      <ng-template hrmsCell="actions" let-row>
        @if (row.status === 'ACTIVE') {
          <button matButton="outlined" type="button" (click)="deactivate(row)">Deactivate</button>
        } @else {
          <button matButton="outlined" type="button" (click)="activate(row)">Activate</button>
        }
      </ng-template>
    </hrms-data-table>
  `,
  styles: `
    .create-card {
      margin-bottom: var(--hrms-space-6);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PositionListPage implements OnInit {
  private readonly api = inject(OrganizationApi);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly breadcrumbs: readonly Breadcrumb[] = [
    { label: 'Organization', path: '/organization' },
  ];
  protected readonly columns: readonly TableColumn<PositionResponse>[] = [
    { key: 'code', label: 'Code', value: (r) => r.code },
    { key: 'title', label: 'Title', value: (r) => r.title },
    { key: 'status', label: 'Status' },
    { key: 'actions', label: 'Actions' },
  ];
  protected readonly rows = signal<readonly PositionResponse[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<unknown>(null);

  protected readonly form = new FormGroup({
    code: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .listPositions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.rows.set(list);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.error.set(err);
          this.loading.set(false);
        },
      });
  }

  protected create(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.getRawValue();
    this.api
      .createPosition({ code: v.code.trim(), title: v.title.trim() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.form.reset({ code: '', title: '' });
          this.snackBar.open('Position created.', 'Close', { duration: 3000 });
          this.load();
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.snackBar.open(err instanceof ApiError ? err.message : 'Failed to create position.', 'Close');
        },
      });
  }

  protected deactivate(pos: PositionResponse): void {
    this.api
      .deactivatePosition(pos.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.load(),
        error: (err: unknown) =>
          this.snackBar.open(err instanceof ApiError ? err.message : 'Could not deactivate.', 'Close'),
      });
  }

  protected activate(pos: PositionResponse): void {
    this.api
      .activatePosition(pos.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: () => this.load() });
  }
}
