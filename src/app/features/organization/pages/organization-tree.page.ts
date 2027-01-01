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
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { DepartmentResponse, OrganizationTreeNode } from '../models/organization.model';
import { OrganizationApi } from '../services/organization.api';

@Component({
  selector: 'hrms-organization-tree-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    StatusChipComponent,
  ],
  template: `
    <hrms-page-header heading="Organization units">
      <a matButton="outlined" routerLink="/organization/positions">Positions</a>
      <a matButton="outlined" routerLink="/organization/reporting-lines">Reporting lines</a>
    </hrms-page-header>

    <mat-card appearance="outlined" class="create-card">
      <mat-card-header><mat-card-title>Add unit</mat-card-title></mat-card-header>
      <mat-card-content>
        <form [formGroup]="form" (ngSubmit)="create()" class="hrms-form" novalidate>
          <mat-form-field appearance="outline">
            <mat-label>Code</mat-label>
            <input matInput formControlName="code" required />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Name</mat-label>
            <input matInput formControlName="name" required />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Parent unit (optional)</mat-label>
            <mat-select formControlName="parentId">
              <mat-option [value]="null">None (top level)</mat-option>
              @for (d of activeDepartments(); track d.id) {
                <mat-option [value]="d.id">{{ d.name }} ({{ d.code }})</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <div class="hrms-actions">
            <button matButton="filled" type="submit" [disabled]="saving()">Create unit</button>
          </div>
        </form>
      </mat-card-content>
    </mat-card>

    @if (loading()) {
      <p aria-busy="true">Loading organization tree...</p>
    } @else if (error(); as err) {
      <hrms-error-state [error]="err" (retry)="load()" />
    } @else if (flatNodes().length === 0) {
      <hrms-empty-state heading="No organizational units yet" />
    } @else {
      <div class="tree-list">
        @for (item of flatNodes(); track item.node.id) {
          <mat-card appearance="outlined" [style.margin-inline-start.rem]="item.depth * 1.5">
            <mat-card-content class="unit-row">
              <div>
                <a [routerLink]="['/organization/departments', item.node.id]">
                  <strong>{{ item.node.name }}</strong>
                </a>
                <span class="code"> ({{ item.node.code }})</span>
                <p class="meta">{{ item.node.employeeCount }} active staff · rev {{ item.node.revision }}</p>
              </div>
              <hrms-status-chip [status]="item.node.status" />
            </mat-card-content>
          </mat-card>
        }
      </div>
    }
  `,
  styles: `
    .create-card {
      margin-bottom: var(--hrms-space-6);
    }
    .tree-list {
      display: grid;
      gap: var(--hrms-space-3);
    }
    .unit-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--hrms-space-3);
    }
    .code,
    .meta {
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-body-small);
      margin: var(--hrms-space-1) 0 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrganizationTreePage implements OnInit {
  private readonly api = inject(OrganizationApi);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<unknown>(null);
  protected readonly flatNodes = signal<readonly { node: OrganizationTreeNode; depth: number }[]>([]);
  protected readonly activeDepartments = signal<readonly DepartmentResponse[]>([]);

  protected readonly form = new FormGroup({
    code: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    parentId: new FormControl<string | null>(null),
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .listDepartments('ACTIVE')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (list) => this.activeDepartments.set(list) });
    this.api
      .tree()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (roots) => {
          const flattened: { node: OrganizationTreeNode; depth: number }[] = [];
          const walk = (nodes: OrganizationTreeNode[], depth: number) => {
            for (const n of nodes) {
              flattened.push({ node: n, depth });
              walk(n.children, depth + 1);
            }
          };
          walk(roots, 0);
          this.flatNodes.set(flattened);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.error.set(err);
          this.loading.set(false);
        },
      });
  }

  protected create(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const v = this.form.getRawValue();
    this.api
      .createDepartment({ code: v.code.trim(), name: v.name.trim(), parentId: v.parentId })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.form.reset({ code: '', name: '', parentId: null });
          this.snackBar.open('Unit created.', 'Close', { duration: 3000 });
          this.load();
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.snackBar.open(err instanceof ApiError ? err.message : 'Failed to create unit.', 'Close');
        },
      });
  }
}
