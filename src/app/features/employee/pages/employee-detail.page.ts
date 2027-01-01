import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Permissions } from '../../../core/config/permissions';
import { Dialogs } from '../../../shared/components/dialogs';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { Breadcrumb, PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ValueComponent } from '../../../shared/components/value.component';
import { CanDirective } from '../../../shared/directives/can.directive';
import { ApiError } from '../../../shared/models/api.model';
import { HrmsDatePipe, HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { EmployeeResponse, HistoryEntry, PrivateProfileDto } from '../models/employee.model';
import { EmployeeApi } from '../services/employee.api';

@Component({
  selector: 'hrms-employee-detail-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    CanDirective,
    ErrorStateComponent,
    HrmsDatePipe,
    HrmsDateTimePipe,
    PageHeaderComponent,
    StatusChipComponent,
    ValueComponent,
  ],
  template: `
    <hrms-page-header [heading]="employee()?.fullName ?? 'Employee'" [breadcrumbs]="breadcrumbs">
      @if (employee(); as emp) {
        <hrms-status-chip [status]="emp.status ?? emp.recordState" />
        <a *hrmsCan="writePerm" matButton="outlined" [routerLink]="['/employees', emp.id, 'edit']">Edit</a>
        <a *hrmsCan="employmentPerm" matButton="outlined" [routerLink]="['/employees', emp.id, 'status']">
          Change status
        </a>
        <a *hrmsCan="docPerm" matButton="outlined" [routerLink]="['/employees', emp.id, 'documents']">
          Documents
        </a>
        @if (emp.recordState === 'DRAFT') {
          <button *hrmsCan="writePerm" matButton="outlined" type="button" (click)="discard()">
            Discard draft
          </button>
        }
      }
    </hrms-page-header>

    @if (loading()) {
      <p aria-busy="true">Loading employee...</p>
    } @else if (error(); as err) {
      <hrms-error-state [error]="err" (retry)="load()" />
    } @else if (employee(); as emp) {
      <div class="sections">
        <mat-card appearance="outlined">
          <mat-card-header><mat-card-title>Work profile</mat-card-title></mat-card-header>
          <mat-card-content>
            <dl class="grid">
              <div><dt>Staff number</dt><dd>{{ emp.staffNo }}</dd></div>
              <div><dt>External ID</dt><dd>{{ emp.externalId }}</dd></div>
              <div><dt>Work email</dt><dd><hrms-value [value]="emp.workEmail" /></dd></div>
              <div><dt>Unit</dt><dd><hrms-value [value]="emp.department?.name ?? null" /></dd></div>
              <div><dt>Position</dt><dd><hrms-value [value]="emp.position?.name ?? null" /></dd></div>
              <div><dt>Direct supervisor</dt><dd><hrms-value [value]="emp.supervisor?.name ?? null" /></dd></div>
              <div><dt>Status effective</dt><dd>{{ emp.statusEffectiveFrom | hrmsDate }}</dd></div>
              <div><dt>Published revision</dt><dd>{{ emp.revision }}</dd></div>
            </dl>
          </mat-card-content>
        </mat-card>

        @if (emp.privateProfileAccess === 'ALLOWED') {
          <mat-card appearance="outlined">
            <mat-card-header><mat-card-title>Private profile</mat-card-title></mat-card-header>
            <mat-card-content>
              @if (!privateLoaded()) {
                <button matButton="outlined" type="button" (click)="loadPrivate()">
                  Load private profile (audited)
                </button>
              } @else {
                <form [formGroup]="privateForm" (ngSubmit)="savePrivate()" class="hrms-form" novalidate>
                  <mat-form-field appearance="outline" class="hrms-form-wide">
                    <mat-label>Private contact</mat-label>
                    <input matInput formControlName="privateContact" />
                  </mat-form-field>
                  <mat-form-field appearance="outline" class="hrms-form-wide">
                    <mat-label>Internal note</mat-label>
                    <textarea matInput rows="3" formControlName="internalNote"></textarea>
                  </mat-form-field>
                  <div class="hrms-form-wide hrms-actions">
                    <button matButton="filled" type="submit" [disabled]="savingPrivate()">
                      Save private profile
                    </button>
                  </div>
                </form>
              }
            </mat-card-content>
          </mat-card>
        }

        <mat-card appearance="outlined">
          <mat-card-header><mat-card-title>History</mat-card-title></mat-card-header>
          <mat-card-content>
            @if (history().length === 0) {
              <p>No history recorded yet.</p>
            } @else {
              <ul class="history-list">
                @for (h of history(); track $index) {
                  <li>
                    <strong>{{ h.kind }}</strong> · {{ h.field }}: {{ h.after ?? 'Updated' }}
                    <span class="meta">({{ h.date | hrmsDate }} · {{ h.recordedAt | hrmsDateTime }})</span>
                    @if (h.reason) {
                      <p class="reason">{{ h.reason }}</p>
                    }
                  </li>
                }
              </ul>
            }
          </mat-card-content>
        </mat-card>
      </div>
    }
  `,
  styles: `
    .sections {
      display: grid;
      gap: var(--hrms-space-6);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
      gap: var(--hrms-space-4);
      margin: 0;
    }
    dt {
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-label-medium);
    }
    dd {
      margin: var(--hrms-space-1) 0 0;
    }
    .history-list {
      margin: 0;
      padding-left: 1.25rem;
      display: grid;
      gap: var(--hrms-space-2);
    }
    .meta,
    .reason {
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-body-small);
      margin: var(--hrms-space-1) 0 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeDetailPage implements OnInit {
  private readonly api = inject(EmployeeApi);
  private readonly route = inject(ActivatedRoute);
  private readonly dialogs = inject(Dialogs);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly breadcrumbs: readonly Breadcrumb[] = [{ label: 'Employees', path: '/employees' }];
  protected readonly writePerm = Permissions.EMPLOYEE_WRITE;
  protected readonly employmentPerm = Permissions.EMPLOYMENT_WRITE;
  protected readonly docPerm = Permissions.DOCUMENT_MANAGE;

  protected readonly loading = signal(true);
  protected readonly error = signal<unknown>(null);
  protected readonly employee = signal<EmployeeResponse | null>(null);
  protected readonly history = signal<readonly HistoryEntry[]>([]);
  protected readonly privateLoaded = signal(false);
  protected readonly savingPrivate = signal(false);
  private privateVersion: number | null = null;
  private employeeId = '';

  protected readonly privateForm = new FormGroup({
    privateContact: new FormControl('', { nonNullable: true }),
    internalNote: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    this.employeeId = this.route.snapshot.paramMap.get('id') ?? '';
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .get(this.employeeId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (emp) => {
          this.employee.set(emp);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.error.set(err);
          this.loading.set(false);
        },
      });
    this.api
      .history(this.employeeId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (list) => this.history.set(list) });
  }

  protected loadPrivate(): void {
    this.api
      .getPrivateProfile(this.employeeId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (p: PrivateProfileDto) => {
          this.privateVersion = p.version;
          this.privateForm.reset({
            privateContact: p.privateContact ?? '',
            internalNote: p.internalNote ?? '',
          });
          this.privateLoaded.set(true);
        },
      });
  }

  protected savePrivate(): void {
    this.savingPrivate.set(true);
    const v = this.privateForm.getRawValue();
    this.api
      .updatePrivateProfile(this.employeeId, {
        privateContact: v.privateContact.trim() || null,
        internalNote: v.internalNote.trim() || null,
        version: this.privateVersion,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.privateVersion = updated.version;
          this.savingPrivate.set(false);
          this.snackBar.open('Private profile updated.', 'Close', { duration: 3000 });
        },
        error: (err: unknown) => {
          this.savingPrivate.set(false);
          this.snackBar.open(err instanceof ApiError ? err.message : 'Save failed.', 'Close');
        },
      });
  }

  protected discard(): void {
    this.dialogs
      .askReason({
        heading: 'Discard draft employee?',
        message: 'Discarded drafts cannot be edited or registered later.',
        action: 'Discard draft',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((reason) => {
        if (!reason) return;
        this.api
          .discard(this.employeeId, reason)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({
            next: () => {
              this.snackBar.open('Draft discarded.', 'Close', { duration: 3000 });
              this.load();
            },
            error: (err: unknown) =>
              this.snackBar.open(err instanceof ApiError ? err.message : 'Discard failed.', 'Close'),
          });
      });
  }
}
