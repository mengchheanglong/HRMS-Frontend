import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute } from '@angular/router';
import { Dialogs } from '../../../shared/components/dialogs';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { Breadcrumb, PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ValueComponent } from '../../../shared/components/value.component';
import { ApiError } from '../../../shared/models/api.model';
import { HrmsDatePipe } from '../../../shared/pipes/display.pipes';
import { AppointmentResponse } from '../models/employment.model';
import { EmploymentApi } from '../services/employment.api';

@Component({
  selector: 'hrms-appointment-detail-page',
  imports: [
    MatButtonModule,
    MatCardModule,
    ErrorStateComponent,
    HrmsDatePipe,
    PageHeaderComponent,
    StatusChipComponent,
    ValueComponent,
  ],
  template: `
    <hrms-page-header [heading]="appt()?.employee?.fullName ?? 'Appointment'" [breadcrumbs]="breadcrumbs">
      @if (appt(); as a) {
        <hrms-status-chip [status]="a.state" />
        @if (a.state === 'PLANNED') {
          <button matButton="filled" type="button" (click)="apply()">Apply appointment</button>
          <button matButton="outlined" type="button" (click)="cancel()">Cancel</button>
        }
      }
    </hrms-page-header>

    @if (loading()) {
      <p aria-busy="true">Loading appointment...</p>
    } @else if (error(); as err) {
      <hrms-error-state [error]="err" (retry)="load()" />
    } @else if (appt(); as a) {
      <mat-card appearance="outlined">
        <mat-card-content>
          <dl class="grid">
            <div><dt>Employee</dt><dd>{{ a.employee.fullName }} ({{ a.employee.staffNo }})</dd></div>
            <div><dt>Type</dt><dd>{{ a.appointmentType }}</dd></div>
            <div><dt>Position</dt><dd>{{ a.position.name }}</dd></div>
            <div><dt>Unit</dt><dd><hrms-value [value]="a.department?.name ?? null" /></dd></div>
            <div><dt>Start date</dt><dd>{{ a.startDate | hrmsDate }}</dd></div>
            <div><dt>End date</dt><dd>{{ a.endDate | hrmsDate }}</dd></div>
            <div><dt>Probation end</dt><dd>{{ a.probationEndDate | hrmsDate }}</dd></div>
            <div><dt>Reason</dt><dd><hrms-value [value]="a.reason" /></dd></div>
          </dl>
        </mat-card-content>
      </mat-card>
    }
  `,
  styles: `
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
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppointmentDetailPage implements OnInit {
  private readonly api = inject(EmploymentApi);
  private readonly route = inject(ActivatedRoute);
  private readonly dialogs = inject(Dialogs);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly breadcrumbs: readonly Breadcrumb[] = [
    { label: 'Appointments', path: '/appointments' },
  ];
  protected readonly loading = signal(true);
  protected readonly error = signal<unknown>(null);
  protected readonly appt = signal<AppointmentResponse | null>(null);
  private id = '';

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') ?? '';
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .get(this.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (a) => {
          this.appt.set(a);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.error.set(err);
          this.loading.set(false);
        },
      });
  }

  protected apply(): void {
    this.dialogs
      .confirm({
        heading: 'Apply this appointment?',
        message: 'This makes the appointment current and updates the employee record immediately.',
        action: 'Apply appointment',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ok) => {
        if (!ok) return;
        this.api
          .apply(this.id)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({
            next: (a) => {
              this.appt.set(a);
              this.snackBar.open('Appointment applied.', 'Close', { duration: 3000 });
            },
            error: (err: unknown) =>
              this.snackBar.open(err instanceof ApiError ? err.message : 'Could not apply.', 'Close'),
          });
      });
  }

  protected cancel(): void {
    this.dialogs
      .askReason({
        heading: 'Cancel planned appointment?',
        message: 'The planned appointment will be marked cancelled.',
        action: 'Cancel appointment',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((reason) => {
        if (!reason) return;
        this.api
          .cancel(this.id, reason)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({
            next: (a) => {
              this.appt.set(a);
              this.snackBar.open('Appointment cancelled.', 'Close', { duration: 3000 });
            },
          });
      });
  }
}
