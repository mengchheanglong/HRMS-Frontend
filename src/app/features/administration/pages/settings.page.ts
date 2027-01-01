import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusChipComponent } from '../../../shared/components/status-chip.component';
import { ApiError } from '../../../shared/models/api.model';
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';
import { SettingResponse } from '../models/administration.model';
import { AdministrationApi } from '../services/administration.api';

@Component({
  selector: 'hrms-settings-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    EmptyStateComponent,
    ErrorStateComponent,
    HrmsDateTimePipe,
    PageHeaderComponent,
    StatusChipComponent,
  ],
  template: `
    <hrms-page-header heading="Policy settings" />

    <p class="note">
      Changes apply to future actions only. Past records, approved leave quantities and attendance
      days are never recalculated.
    </p>

    @if (loading()) {
      <p aria-busy="true">Loading settings...</p>
    } @else if (error(); as err) {
      <hrms-error-state [error]="err" (retry)="load()" />
    } @else if (settings().length === 0) {
      <hrms-empty-state heading="No settings available" />
    } @else {
      <div class="list">
        @for (setting of settings(); track setting.key) {
          <mat-card appearance="outlined">
            <mat-card-content class="row">
              <div class="info">
                <div class="title-line">
                  <strong>{{ setting.key }}</strong>
                  <hrms-status-chip [status]="setting.category" />
                </div>
                <p class="desc">{{ setting.description }}</p>
                <p class="meta">Last updated {{ setting.updatedAt | hrmsDateTime }}</p>
              </div>
              <div class="control">
                @if (setting.valueType === 'BOOLEAN') {
                  <mat-form-field appearance="outline">
                    <mat-label>Value</mat-label>
                    <mat-select [formControl]="controlFor(setting.key)">
                      <mat-option value="true">True</mat-option>
                      <mat-option value="false">False</mat-option>
                    </mat-select>
                  </mat-form-field>
                } @else {
                  <mat-form-field appearance="outline">
                    <mat-label>Value</mat-label>
                    <input
                      matInput
                      [type]="setting.valueType === 'INTEGER' ? 'number' : 'text'"
                      [formControl]="controlFor(setting.key)"
                    />
                  </mat-form-field>
                }
                <button
                  matButton="filled"
                  type="button"
                  [disabled]="savingKey() === setting.key"
                  (click)="save(setting)"
                >
                  Save
                </button>
              </div>
            </mat-card-content>
          </mat-card>
        }
      </div>
    }
  `,
  styles: `
    .note {
      margin: 0 0 var(--hrms-space-6);
      color: var(--mat-sys-on-surface-variant);
    }
    .list {
      display: grid;
      gap: var(--hrms-space-4);
    }
    .row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--hrms-space-4);
    }
    .title-line {
      display: flex;
      align-items: center;
      gap: var(--hrms-space-2);
    }
    .desc,
    .meta {
      margin: var(--hrms-space-1) 0 0;
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-body-small);
    }
    .control {
      display: flex;
      align-items: center;
      gap: var(--hrms-space-2);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPage implements OnInit {
  private readonly api = inject(AdministrationApi);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal(true);
  protected readonly error = signal<unknown>(null);
  protected readonly settings = signal<readonly SettingResponse[]>([]);
  protected readonly savingKey = signal<string | null>(null);
  private readonly controls = new Map<string, FormControl<string>>();

  ngOnInit(): void {
    this.load();
  }

  protected controlFor(key: string): FormControl<string> {
    let ctrl = this.controls.get(key);
    if (!ctrl) {
      ctrl = new FormControl('', { nonNullable: true });
      this.controls.set(key, ctrl);
    }
    return ctrl;
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .listSettings()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          for (const s of list) {
            this.controlFor(s.key).setValue(s.value);
          }
          this.settings.set(list);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.error.set(err);
          this.loading.set(false);
        },
      });
  }

  protected save(setting: SettingResponse): void {
    const value = this.controlFor(setting.key).value.trim();
    this.savingKey.set(setting.key);
    this.api
      .updateSetting(setting.key, value, setting.version)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.settings.update((list) =>
            list.map((item) => (item.key === updated.key ? updated : item)),
          );
          this.savingKey.set(null);
          this.snackBar.open(`Updated ${updated.key}.`, 'Close', { duration: 3000 });
        },
        error: (err: unknown) => {
          this.savingKey.set(null);
          this.snackBar.open(
            err instanceof ApiError ? err.message : 'Could not update setting.',
            'Close',
            { duration: 4000 },
          );
        },
      });
  }
}
