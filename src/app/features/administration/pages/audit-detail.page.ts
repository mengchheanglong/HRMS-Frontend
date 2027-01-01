import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatCardModule } from '@angular/material/card';
import { ActivatedRoute } from '@angular/router';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { Breadcrumb, PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ValueComponent } from '../../../shared/components/value.component';
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { AuditEventResponse } from '../models/administration.model';
import { AdministrationApi } from '../services/administration.api';

@Component({
  selector: 'hrms-audit-detail-page',
  imports: [
    MatCardModule,
    ErrorStateComponent,
    HrmsDateTimePipe,
    PageHeaderComponent,
    StatusChipComponent,
    ValueComponent,
  ],
  template: `
    <hrms-page-header [heading]="event()?.action ?? 'Audit event'" [breadcrumbs]="breadcrumbs">
      @if (event(); as ev) {
        <hrms-status-chip [status]="ev.outcome" />
      }
    </hrms-page-header>

    @if (loading()) {
      <p aria-busy="true">Loading audit event...</p>
    } @else if (error(); as err) {
      <hrms-error-state [error]="err" (retry)="load()" />
    } @else if (event(); as ev) {
      <mat-card appearance="outlined" class="card">
        <mat-card-content>
          <dl class="meta-grid">
            <div><dt>Occurred</dt><dd>{{ ev.occurredAt | hrmsDateTime }}</dd></div>
            <div><dt>Actor</dt><dd><hrms-value [value]="ev.actor?.name ?? ev.service" /></dd></div>
            <div><dt>Category</dt><dd>{{ ev.category }}</dd></div>
            <div><dt>Record</dt><dd>{{ ev.recordType }} ({{ ev.recordId }})</dd></div>
            <div><dt>Subject</dt><dd><hrms-value [value]="ev.subjectEmployee?.name ?? null" /></dd></div>
            <div><dt>Correlation ID</dt><dd><hrms-value [value]="ev.correlationId" /></dd></div>
          </dl>
        </mat-card-content>
      </mat-card>

      <mat-card appearance="outlined" class="card">
        <mat-card-header><mat-card-title>Changes</mat-card-title></mat-card-header>
        <mat-card-content>
          @if (ev.changes.length === 0) {
            <p>No field changes recorded.</p>
          } @else {
            <table class="changes-table">
              <thead>
                <tr><th>Field</th><th>Before</th><th>After</th></tr>
              </thead>
              <tbody>
                @for (change of ev.changes; track change.field) {
                  <tr>
                    <td>{{ change.field }}</td>
                    <td>{{ formatChange(change.before, change.after) }}</td>
                    <td>{{ formatValue(change.after) }}</td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </mat-card-content>
      </mat-card>
    }
  `,
  styles: `
    .card {
      margin-bottom: var(--hrms-space-6);
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
      gap: var(--hrms-space-4);
      margin: 0;
    }
    dt {
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-label-medium);
    }
    dd {
      margin: var(--hrms-space-1) 0 0;
      overflow-wrap: anywhere;
    }
    .changes-table {
      width: 100%;
      border-collapse: collapse;
    }
    th,
    td {
      text-align: left;
      padding: var(--hrms-space-2);
      border-bottom: 1px solid var(--mat-sys-outline-variant);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuditDetailPage implements OnInit {
  private readonly api = inject(AdministrationApi);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly breadcrumbs: readonly Breadcrumb[] = [
    { label: 'Audit log', path: '/admin/audit' },
  ];
  protected readonly loading = signal(true);
  protected readonly error = signal<unknown>(null);
  protected readonly event = signal<AuditEventResponse | null>(null);
  private eventId = '';

  ngOnInit(): void {
    this.eventId = this.route.snapshot.paramMap.get('id') ?? '';
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .getAudit(this.eventId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (ev) => {
          this.event.set(ev);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.error.set(err);
          this.loading.set(false);
        },
      });
  }

  protected formatChange(before: unknown, after: unknown): string {
    if (before === null && after === null) {
      return 'Values are not recorded here.';
    }
    return this.formatValue(before);
  }

  protected formatValue(val: unknown): string {
    if (val === null || val === undefined) {
      return '—';
    }
    return typeof val === 'object' ? JSON.stringify(val) : String(val);
  }
}
