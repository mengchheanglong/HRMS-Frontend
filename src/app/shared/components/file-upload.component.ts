import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { FormControlBase } from './form-control.base';

let nextId = 0;

/** Chooses one file and checks its type and size for a quick answer. The server checks the content. */
@Component({
  selector: 'hrms-file-upload',
  imports: [MatButtonModule, MatProgressBarModule],
  template: `
    <label [for]="id">{{ label() }}{{ required ? ' (required)' : '' }}</label>
    <input
      #file
      type="file"
      [id]="id"
      [accept]="accept()"
      [disabled]="disabled()"
      [attr.aria-describedby]="id + '-help'"
      [attr.aria-invalid]="!!(problem() || error)"
      (change)="choose(file)"
      (blur)="onTouched()"
    />
    @if (value(); as chosen) {
      <p>
        {{ chosen.name }}
        <button matButton type="button" [disabled]="disabled()" (click)="remove(file)">
          Remove
        </button>
      </p>
    }
    @if (progress() !== null) {
      <mat-progress-bar
        mode="determinate"
        [value]="progress()"
        [attr.aria-label]="'Uploading ' + label()"
      />
    }
    <p [id]="id + '-help'">
      <span>{{ accept().replaceAll(',', ', ') }}, up to {{ maxMegabytes() }} MB.</span>
      <strong role="alert">{{ problem() || error }}</strong>
    </p>
  `,
  styles: `
    :host,
    label {
      display: block;
    }
    label {
      margin-bottom: var(--hrms-space-1);
      font: var(--mat-sys-label-large);
    }
    p {
      margin: var(--hrms-space-1) 0;
    }
    strong {
      display: block;
      color: var(--mat-sys-error);
      font-weight: 500;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FileUploadComponent extends FormControlBase<File> {
  protected readonly id = `hrms-file-${nextId++}`;

  /** File endings. The default is what every required upload allows. */
  readonly accept = input('.pdf,.png,.jpg,.jpeg,.txt');
  readonly maxMegabytes = input(5);
  /** 0 to 100 while uploading, otherwise null. */
  readonly progress = input<number | null>(null);

  protected readonly problem = signal('');
  private readonly endings = computed(() => this.accept().toLowerCase().split(','));

  protected choose(element: HTMLInputElement): void {
    const file = element.files?.[0];
    if (!file) {
      return;
    }
    const name = file.name.toLowerCase();
    this.problem.set(
      !this.endings().some((ending) => name.endsWith(ending.trim()))
        ? `Choose a file of type ${this.accept().replaceAll(',', ', ')}.`
        : file.size > this.maxMegabytes() * 1024 * 1024
          ? `Choose a file of up to ${this.maxMegabytes()} MB.`
          : file.size === 0
            ? 'This file is empty.'
            : '',
    );
    this.change(this.problem() ? null : file);
    // Lets the user choose the same file again after correcting it.
    element.value = '';
  }

  protected remove(element: HTMLInputElement): void {
    this.problem.set('');
    this.change(null);
    element.focus();
  }
}
