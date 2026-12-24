import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { HasUnsavedChanges } from '../../../core/guards/unsaved-changes.guard';
import { LookupService } from '../../../core/services/lookup.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ApiError } from '../../../shared/models/api.model';
import { AnnouncementFormComponent } from '../components/announcement-form.component';
import { AnnouncementRequest } from '../models/notification.model';
import { NotificationApi } from '../services/notification.api';

@Component({
  selector: 'hrms-announcement-form-page',
  imports: [MatButtonModule, RouterLink, PageHeaderComponent, AnnouncementFormComponent],
  template: `
    <hrms-page-header
      heading="New announcement"
      [breadcrumbs]="[{ label: 'Announcements', path: '/announcements' }]"
    />
    <hrms-announcement-form
      [departments]="departmentOptions()"
      [departmentsFailed]="!!departments.error()"
      [saving]="saving()"
      [error]="error()"
      (save)="create($event)"
    >
      <a matButton routerLink="/announcements">Go back</a>
    </hrms-announcement-form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AnnouncementFormPage implements HasUnsavedChanges {
  private readonly api = inject(NotificationApi);
  private readonly lookup = inject(LookupService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly editor = viewChild.required(AnnouncementFormComponent);

  protected readonly departments = rxResource({ stream: () => this.lookup.departments() });
  protected readonly departmentOptions = computed(() =>
    this.departments.hasValue() ? this.departments.value() : [],
  );
  protected readonly saving = signal(false);
  protected readonly error = signal<ApiError | null>(null);

  hasUnsavedChanges(): boolean {
    return this.editor().form.dirty;
  }

  protected create(request: AnnouncementRequest): void {
    this.saving.set(true);
    this.error.set(null);
    this.api
      .create(request)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: ({ id }) => {
          this.editor().form.markAsPristine();
          this.snackBar.open('Draft saved.', undefined, { duration: 4000 });
          void this.router.navigate(['/announcements', id]);
        },
        error: (error: unknown) => this.error.set(error instanceof ApiError ? error : null),
      });
  }
}
