import {
  ChangeDetectorRef,
  DestroyRef,
  Directive,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, NgControl, Validators } from '@angular/forms';
import { ErrorStateMatcher } from '@angular/material/core';
import { firstError } from '../utils/forms';

/** Shared behaviour of the custom form fields: value, touched, disabled, required and errors. */
@Directive()
export abstract class FormControlBase<T> implements ControlValueAccessor, OnInit {
  private readonly changes = inject(ChangeDetectorRef);
  protected readonly destroyRef = inject(DestroyRef);
  protected readonly ngControl = inject(NgControl, { self: true });

  readonly label = input.required<string>();

  protected readonly value = signal<T | null>(null);
  protected readonly disabled = signal(false);
  protected readonly matcher: ErrorStateMatcher = {
    isErrorState: () => !!this.ngControl.invalid && !!this.ngControl.touched,
  };

  private onChange: (value: T | null) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  constructor() {
    this.ngControl.valueAccessor = this;
  }

  ngOnInit(): void {
    this.ngControl.control?.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.changes.markForCheck());
  }

  protected get required(): boolean {
    return !!this.ngControl.control?.hasValidator(Validators.required);
  }

  protected get error(): string | null {
    return this.ngControl.touched ? firstError(this.ngControl.errors) : null;
  }

  protected change(value: T | null): void {
    this.value.set(value);
    this.onChange(value);
  }

  writeValue(value: T | null): void {
    this.value.set(value);
  }

  registerOnChange(onChange: (value: T | null) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }
}
