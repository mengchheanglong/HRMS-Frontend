import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { ChecklistResponse } from '../models/lifecycle.model';
import { LifecycleApi } from '../services/lifecycle.api';

@Component({
  selector: 'hrms-checklist-detail-page',
  standalone: true,
  imports: [
    MatButtonModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatTableModule,
    PageHeaderComponent,
    StatusChipComponent,
    ErrorStateComponent,
  ],
  template: `
    @if (loading()) {
      <div class="loading"><mat-spinner diameter="36" /></div>
    } @else if (error()) {
      <hrms-error-state [message]="error() ?? 'Failed to load checklist.'" (retry)="load()" />
    } @else if (checklist(); as cl) {
      <hrms-page-header
        [title]="cl.employee.fullName + ' — ' + cl.type"
        backLink="/lifecycle/checklists"
        backLabel="Back to checklists"
      >
        <hrms-status-chip [status]="cl.status" />
      </hrms-page-header>

      <table mat-table [dataSource]="cl.tasks" class="full-width">
        <ng-container matColumnDef="title">
          <th mat-header-cell *matHeaderCellDef>Task</th>
          <td mat-cell *matCellDef="let t">{{ t.title }}</td>
        </ng-container>
        <ng-container matColumnDef="category">
          <th mat-header-cell *matHeaderCellDef>Category</th>
          <td mat-cell *matCellDef="let t">{{ t.category }}</td>
        </ng-container>
        <ng-container matColumnDef="assignee">
          <th mat-header-cell *matHeaderCellDef>Assignee</th>
          <td mat-cell *matCellDef="let t">{{ t.assignee?.name ?? 'Unassigned' }}</td>
        </ng-container>
        <ng-container matColumnDef="dueDate">
          <th mat-header-cell *matHeaderCellDef>Due</th>
          <td mat-cell *matCellDef="let t">{{ t.dueDate }}{{ t.overdue ? ' (Overdue)' : '' }}</td>
        </ng-container>
        <ng-container matColumnDef="status">
          <th mat-header-cell *matHeaderCellDef>Status</th>
          <td mat-cell *matCellDef="let t"><hrms-status-chip [status]="t.status" /></td>
        </ng-container>
        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let t">
            @if (t.status === 'PENDING') {
              <button mat-button color="primary" type="button" (click)="complete(t.id)">Complete</button>
              <button mat-button type="button" (click)="waive(t.id)">Waive</button>
            } @else {
              <button mat-button type="button" (click)="reopen(t.id)">Reopen</button>
            }
          </td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="cols"></tr>
        <tr mat-row *matRowDef="let row; columns: cols"></tr>
      </table>
    }
  `,
  styles: `
    .loading { display: flex; justify-content: center; padding: 2rem; }
    .full-width { width: 100%; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChecklistDetailPage implements OnInit {
  readonly id = input.required<string>();

  private readonly api = inject(LifecycleApi);
  private readonly snack = inject(MatSnackBar);

  readonly cols = ['title', 'category', 'assignee', 'dueDate', 'status', 'actions'];
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly checklist = signal<ChecklistResponse | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getChecklist(this.id()).subscribe({
      next: (cl) => {
        this.checklist.set(cl);
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  complete(id: string): void {
    this.api.completeTask(id).subscribe({
      next: () => {
        this.snack.open('Task completed.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }

  waive(id: string): void {
    const reason = window.prompt('Reason for waiving task:')?.trim();
    if (!reason) return;
    this.api.waiveTask(id, reason).subscribe({
      next: () => {
        this.snack.open('Task waived.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }

  reopen(id: string): void {
    const reason = window.prompt('Reason for reopening task:')?.trim();
    if (!reason) return;
    this.api.reopenTask(id, reason).subscribe({
      next: () => {
        this.snack.open('Task reopened.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (err: ApiError) => this.snack.open(err.message, 'Dismiss', { duration: 5000 }),
    });
  }
}
