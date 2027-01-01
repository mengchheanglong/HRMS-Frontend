import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ApiError } from '../../../shared/models/api.model';
import { ChecklistType } from '../models/lifecycle.model';
import { LifecycleApi } from '../services/lifecycle.api';

@Component({
  selector: 'hrms-template-form-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSnackBarModule,
    PageHeaderComponent,
  ],
  template: `
    <hrms-page-header
      [title]="id() === 'new' ? 'New checklist template' : 'Edit checklist template'"
      backLink="/lifecycle/templates"
      backLabel="Back to templates"
    />

    <mat-card class="card">
      <form [formGroup]="form" (ngSubmit)="save()" class="stack">
        <mat-form-field>
          <mat-label>Template name</mat-label>
          <input matInput formControlName="name" maxlength="160" />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Type</mat-label>
          <mat-select formControlName="type">
            <mat-option value="ONBOARDING">ONBOARDING</mat-option>
            <mat-option value="OFFBOARDING">OFFBOARDING</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-checkbox formControlName="isDefault">Set as default for this type</mat-checkbox>
        <mat-checkbox formControlName="active">Active</mat-checkbox>
        <mat-form-field>
          <mat-label>Default task title</mat-label>
          <input matInput formControlName="firstItemTitle" maxlength="160" />
        </mat-form-field>
        <button mat-flat-button color="primary" type="submit" [disabled]="saving()">Save template</button>
      </form>
    </mat-card>
  `,
  styles: `
    .card { padding: 1.5rem; max-width: 640px; }
    .stack { display: flex; flex-direction: column; gap: 0.75rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TemplateFormPage implements OnInit {
  readonly id = input.required<string>();

  private readonly api = inject(LifecycleApi);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly router = inject(Router);
  private readonly snack = inject(MatSnackBar);

  readonly saving = signal(false);
  private version: number | null = null;
  private existingItems: { title: string; category: string; defaultAssignee: string; dueOffsetDays: number }[] = [];

  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(160)]],
    type: ['ONBOARDING' as ChecklistType, Validators.required],
    isDefault: [false],
    active: [true],
    firstItemTitle: ['Complete orientation', [Validators.required, Validators.maxLength(160)]],
  });

  ngOnInit(): void {
    if (this.id() !== 'new') {
      this.api.getTemplate(this.id()).subscribe((t) => {
        this.version = t.version;
        this.existingItems = t.items.map((i) => ({
          title: i.title,
          category: i.category,
          defaultAssignee: i.defaultAssignee,
          dueOffsetDays: i.dueOffsetDays,
        }));
        this.form.patchValue({
          name: t.name,
          type: t.type,
          isDefault: t.isDefault,
          active: t.active,
          firstItemTitle: t.items[0]?.title ?? 'Complete orientation',
        });
      });
    }
  }

  save(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.getRawValue();
    const items =
      this.existingItems.length > 0
        ? this.existingItems.map((item, idx) => (idx === 0 ? { ...item, title: v.firstItemTitle } : item))
        : [{ title: v.firstItemTitle, category: 'ORIENTATION', defaultAssignee: 'HR', dueOffsetDays: 3 }];
    const body = {
      name: v.name,
      type: v.type,
      isDefault: v.isDefault,
      active: v.active,
      items,
      version: this.version,
    };
    const obs = this.id() === 'new' ? this.api.createTemplate(body) : this.api.updateTemplate(this.id(), body);
    obs.subscribe({
      next: () => {
        this.saving.set(false);
        this.snack.open('Template saved.', 'Dismiss', { duration: 3000 });
        void this.router.navigate(['/lifecycle/templates']);
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.snack.open(err.message, 'Dismiss', { duration: 5000 });
      },
    });
  }
}
