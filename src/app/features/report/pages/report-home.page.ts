import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { RouterLink } from '@angular/router';
import { Permissions } from '../../../core/config/permissions';
import { SessionStore } from '../../../core/services/session.store';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { codeLabel } from '../../../shared/utils/labels';
import { AttentionListComponent } from '../components/attention-list.component';
import { StatTileComponent } from '../components/stat-tile.component';
import { AttentionItemResponse, DashboardCount } from '../models/report.model';
import { ReportApi } from '../services/report.api';

@Component({
  selector: 'hrms-report-home-page',
  imports: [
    MatButtonModule,
    MatCardModule,
    RouterLink,
    AttentionListComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    StatTileComponent,
  ],
  template: `
    <hrms-page-header heading="Dashboard and reports">
      <button matButton="outlined" type="button" (click)="load()" [disabled]="loading()">
        Refresh
      </button>
    </hrms-page-header>

    @if (loading()) {
      <div class="tiles" aria-busy="true" aria-label="Loading dashboard">
        <div class="skeleton"></div>
        <div class="skeleton"></div>
        <div class="skeleton"></div>
      </div>
    } @else if (error(); as err) {
      <hrms-error-state [error]="err" (retry)="load()" />
    } @else {
      @if (counts().length === 0) {
        <hrms-empty-state
          heading="No summary figures available"
          message="Summary counts will appear once records exist."
        />
      } @else {
        <section aria-label="Key counts" class="section">
          <div class="tiles">
            @for (item of counts(); track item.kind) {
              <hrms-stat-tile
                [label]="formatKind(item.kind)"
                [value]="item.count"
                [linkPath]="item.linkPath"
              />
            }
          </div>
        </section>
      }

      <section aria-label="Available reports" class="section">
        <h2>Reports</h2>
        <div class="report-links">
          <mat-card appearance="outlined">
            <mat-card-content>
              <h3>Headcount</h3>
              <p>Registered staff by organizational unit and status.</p>
              <a matButton="outlined" routerLink="/reports/headcount">Open headcount report</a>
            </mat-card-content>
          </mat-card>
          <mat-card appearance="outlined">
            <mat-card-content>
              <h3>Attendance</h3>
              <p>Scheduled days, completion, late days and work minutes.</p>
              <a matButton="outlined" routerLink="/reports/attendance">Open attendance report</a>
            </mat-card-content>
          </mat-card>
          <mat-card appearance="outlined">
            <mat-card-content>
              <h3>Leave</h3>
              <p>Used leave days and cancelled requests by year.</p>
              <a matButton="outlined" routerLink="/reports/leave">Open leave report</a>
            </mat-card-content>
          </mat-card>
        </div>
      </section>

      @if (isHr()) {
        <section aria-label="Matters needing attention" class="section">
          <h2>Matters needing attention</h2>
          <hrms-attention-list [items]="attention()" />
        </section>
      }
    }
  `,
  styles: `
    .section {
      margin-bottom: var(--hrms-space-8);
    }
    h2 {
      margin: 0 0 var(--hrms-space-4);
      font: var(--mat-sys-title-large);
    }
    h3 {
      margin: 0 0 var(--hrms-space-2);
      font: var(--mat-sys-title-medium);
    }
    .tiles,
    .report-links {
      display: grid;
      gap: var(--hrms-space-4);
      grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
    }
    .skeleton {
      height: 8rem;
      border-radius: 0.75rem;
      background: var(--mat-sys-surface-container-highest);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportHomePage implements OnInit {
  private readonly api = inject(ReportApi);
  private readonly session = inject(SessionStore);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isHr = computed(() => this.session.hasAny([Permissions.REPORT_HR]));
  protected readonly loading = signal(true);
  protected readonly error = signal<unknown>(null);
  protected readonly counts = signal<readonly DashboardCount[]>([]);
  protected readonly attention = signal<readonly AttentionItemResponse[]>([]);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .dashboard()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.counts.set(response.counts);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.error.set(err);
          this.loading.set(false);
        },
      });

    if (this.isHr()) {
      this.api
        .attention()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (items) => this.attention.set(items),
          error: () => this.attention.set([]),
        });
    }
  }

  protected formatKind(kind: string): string {
    return codeLabel(kind);
  }
}
