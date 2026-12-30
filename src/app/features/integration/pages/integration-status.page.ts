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
import { RouterLink } from '@angular/router';
import { Permissions } from '../../../core/config/permissions';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { CanDirective } from '../../../shared/directives/can.directive';
import { ConsumerCardComponent } from '../components/consumer-card.component';
import { ConsumerStatus } from '../models/integration.model';
import { IntegrationApi } from '../services/integration.api';

@Component({
  selector: 'hrms-integration-status-page',
  imports: [
    MatButtonModule,
    RouterLink,
    CanDirective,
    ConsumerCardComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
  ],
  template: `
    <hrms-page-header heading="Service integration">
      <a *hrmsCan="logPermission" matButton="outlined" routerLink="/admin/integration/log">
        View access log
      </a>
      <button matButton="outlined" type="button" (click)="load()" [disabled]="loading()">
        Refresh
      </button>
    </hrms-page-header>

    @if (loading()) {
      <div class="grid" aria-busy="true" aria-label="Loading integration status">
        <div class="skeleton-card"></div>
        <div class="skeleton-card"></div>
      </div>
    } @else if (error(); as err) {
      <hrms-error-state [error]="err" (retry)="load()" />
    } @else if (consumers().length === 0) {
      <hrms-empty-state
        heading="No consumers configured"
        message="Service API consumer status will appear here once configured."
      />
    } @else {
      <div class="grid">
        @for (consumer of consumers(); track consumer.consumer) {
          <hrms-consumer-card [status]="consumer" />
        }
      </div>
    }
  `,
  styleUrl: './integration-status.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IntegrationStatusPage implements OnInit {
  private readonly api = inject(IntegrationApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly logPermission = Permissions.INTEGRATION_READ_LOG;
  protected readonly loading = signal(true);
  protected readonly error = signal<unknown>(null);
  protected readonly consumers = signal<readonly ConsumerStatus[]>([]);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .status()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.consumers.set(response.consumers);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.error.set(err);
          this.loading.set(false);
        },
      });
  }
}
