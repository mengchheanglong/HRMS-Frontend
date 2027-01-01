import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { DepartureResponse } from '../models/lifecycle.model';
import { LifecycleApi } from '../services/lifecycle.api';

@Component({
  selector: 'hrms-departure-detail-page',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    PageHeaderComponent,
    StatusChipComponent,
    ErrorStateComponent,
  ],
  template: `
    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load departure.'" (retry)="load()" />
    } @else if (dep(); as d) {
      <hrms-page-header
        [title]="d.employee.fullName + ' — ' + d.type"
        backLink="/lifecycle/departures"
        backLabel="Back to departures"
      >
        <hrms-status-chip [status]="d.status" />
        <hrms-status-chip [status]="d.clearanceStatus" />
        @if (d.clearanceStatus === 'PENDING' && d.status !== 'CANCELLED') {
          <button mat-flat-button color="primary" type="button" (click)="clear()">Confirm exit clearance</button>
        }
        @if (d.status === 'PLANNED') {
          <button mat-stroked-button color="warn" type="button" (click)="cancel()">Cancel departure</button>
        }
      </hrms-page-header>

      <mat-card class="card">
        <p>Last day of work: <strong>{{ d.departureDate }}</strong></p>
        <p>Reason: {{ d.reason }}</p>
        <p>Outstanding equipment items: <strong>{{ d.equipmentOutstanding }}</strong> (<a routerLink="/lifecycle/equipment">Manage equipment</a>)</p>
        @if (d.checklist) {
          <p>
            Offboarding checklist:
            <a [routerLink]="['/lifecycle/checklists', d.checklist.id]">
              {{ d.checklist.progress.completed + d.checklist.progress.waived }} / {{ d.checklist.progress.total }} tasks finished
            </a>
          </p>
        }
      </mat-card>
    }
  `,
  styles: `
    .loading { display: flex; justify-content: center; padding: 2rem; }
    .card { padding: 1.5rem; max-width: 680px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DepartureDetailPage implements OnInit {
  readonly id = input.required<string>();

  private readonly api = inject(LifecycleApi);
  private readonly snack = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly dep = signal<DepartureResponse | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getDeparture(this.id()).subscribe({
      next: (d) => {
        this.dep.set(d);
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  clear(): void {
    this.api.clearDeparture(this.id()).subscribe({
      next: () => {
        this.snack.open('Exit clearance confirmed.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }

  cancel(): void {
    const reason = window.prompt('Reason for cancelling departure:')?.trim();
    if (!reason) return;
    this.api.cancelDeparture(this.id(), reason).subscribe({
      next: () => {
        this.snack.open('Departure cancelled.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }
}
