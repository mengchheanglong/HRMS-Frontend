import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { FormFieldErrorsComponent } from '../../../shared/components/form-field-errors.component';
import { codeLabel } from '../../../shared/utils/labels';
import { RoleResponse } from '../models/user-admin.model';

const HR_ADD_ONS = new Set(['HR_CONTRACT', 'HR_RESTRICTED', 'HR_SETUP']);

@Component({
  selector: 'hrms-role-picker',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatSelectModule, FormFieldErrorsComponent],
  template: `
    <mat-form-field>
      <mat-label>Roles</mat-label>
      <mat-select multiple [required]="required()" [formControl]="control()">
        @for (role of roles(); track role.code) {
          <mat-option [value]="role.code" [disabled]="roleUnavailable(role.code)">
            {{ role.name }}
          </mat-option>
        }
      </mat-select>
      <mat-error>
        <hrms-form-field-errors
          [control]="control()"
          [messages]="{ required: 'Choose at least one role.' }"
        />
      </mat-error>
    </mat-form-field>
    <p>HR add-on roles require the HR officer role.</p>
    @if (roles().length) {
      <details>
        <summary>Role permissions</summary>
        <dl>
          @for (role of roleDetails(); track role.code) {
            <dt>{{ role.name }}</dt>
            <dd>
              <p>{{ role.description }}</p>
              <ul>
                @for (permission of role.permissions; track permission) {
                  <li>{{ permission }}</li>
                }
              </ul>
            </dd>
          }
        </dl>
      </details>
    }
  `,
  styles: `
    mat-form-field {
      width: 100%;
    }
    details {
      margin-block-end: var(--hrms-space-4);
    }
    dt {
      font-weight: 600;
    }
    dd {
      margin-inline-start: var(--hrms-space-4);
    }
    ul {
      padding-inline-start: var(--hrms-space-5);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RolePickerComponent {
  readonly roles = input.required<RoleResponse[]>();
  readonly control = input.required<FormControl<string[]>>();
  readonly required = input(false);
  protected readonly roleDetails = computed(() =>
    this.roles().map((role) => ({
      ...role,
      permissions: role.permissions.map((permission) =>
        permission.split(':').map(codeLabel).join(' · '),
      ),
    })),
  );

  protected roleUnavailable(code: string): boolean {
    const roles = this.control().value;
    if (code === 'HR_OFFICER') {
      return roles.includes(code) && roles.some((role) => HR_ADD_ONS.has(role));
    }
    return HR_ADD_ONS.has(code) && !roles.includes(code) && !roles.includes('HR_OFFICER');
  }
}
