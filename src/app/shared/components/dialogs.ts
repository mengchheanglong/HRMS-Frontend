import { ChangeDetectionStrategy, Component, inject, Injectable } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { map, Observable } from 'rxjs';
import { FormFieldErrorsComponent } from './form-field-errors.component';

export interface DialogText {
  heading: string;
  /** Says what happens, such as "Amounts cannot be edited afterwards." */
  message: string;
  /** Names the result, such as "Approve leave". Never "OK". */
  action: string;
}

@Component({
  selector: 'hrms-confirm-dialog',
  imports: [MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>{{ text.heading }}</h2>
    <mat-dialog-content>{{ text.message }}</mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton type="button" [mat-dialog-close]="false">Go back</button>
      <button matButton="filled" type="button" [mat-dialog-close]="true">{{ text.action }}</button>
    </mat-dialog-actions>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
  protected readonly text = inject<DialogText>(MAT_DIALOG_DATA);
}

@Component({
  selector: 'hrms-reason-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    FormFieldErrorsComponent,
  ],
  template: `
    <h2 mat-dialog-title>{{ text.heading }}</h2>
    <form (submit)="submit($event)">
      <mat-dialog-content>
        <p>{{ text.message }}</p>
        <mat-form-field>
          <mat-label>Reason</mat-label>
          <textarea #area matInput rows="3" required [formControl]="reason"></textarea>
          <mat-error>
            <hrms-form-field-errors
              [control]="reason"
              [messages]="{ required: 'Enter a reason.', pattern: 'Enter a reason.' }"
            />
          </mat-error>
        </mat-form-field>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button matButton type="button" mat-dialog-close>Go back</button>
        <button matButton="filled" type="submit" (click)="reason.invalid && area.focus()">
          {{ text.action }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    mat-form-field {
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReasonDialogComponent {
  private readonly dialog = inject<MatDialogRef<ReasonDialogComponent, string>>(MatDialogRef);
  protected readonly text = inject<DialogText>(MAT_DIALOG_DATA);
  protected readonly reason = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(500)],
  });

  protected submit(event: Event): void {
    event.preventDefault();
    this.reason.markAsTouched();
    if (this.reason.valid) {
      this.dialog.close(this.reason.value.trim());
    }
  }
}

/** Opens the two standard dialogs. */
@Injectable({ providedIn: 'root' })
export class Dialogs {
  private readonly dialog = inject(MatDialog);

  confirm(text: DialogText): Observable<boolean> {
    return this.dialog
      .open<ConfirmDialogComponent, DialogText, boolean>(ConfirmDialogComponent, {
        data: text,
        maxWidth: '32rem',
      })
      .afterClosed()
      .pipe(map((confirmed) => confirmed === true));
  }

  /** Emits the reason, or null when the user goes back. */
  askReason(text: DialogText): Observable<string | null> {
    return this.dialog
      .open<ReasonDialogComponent, DialogText, string>(ReasonDialogComponent, {
        data: text,
        width: '32rem',
      })
      .afterClosed()
      .pipe(map((reason) => reason || null));
  }
}
