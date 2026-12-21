import { afterNextRender, Component, computed, ElementRef, input, output, signal, viewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { LucideDynamicIcon, LucideX } from "@lucide/angular";
import { Btn } from "./button";
import { FormField } from "./form-field";
import { HrTextarea } from "./form-controls";

let uid = 0;
export const nextId = (prefix: string) => `${prefix}-${++uid}`;

/**
 * Modal built on the native <dialog> element: focus trap, Esc to close and an
 * inert page come from the browser. It opens when rendered, so wrap it in
 * @if and reset state on (closed); each open starts fresh.
 */
@Component({
  selector: "hr-dialog",
  // The native <dialog> already closes on Escape; the click only handles its backdrop.
  template: `
    <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <dialog
      #el
      [class]="panelClass()"
      [attr.aria-labelledby]="labelledBy()"
      [attr.aria-describedby]="describedBy()"
      (close)="closed.emit()"
      (mousedown)="onMouseDown($event)"
      (click)="onClick($event)"
    >
      <ng-content />
    </dialog>
  `,
})
export class HrDialog {
  readonly kind = input<"sm" | "md" | "lg" | "sheet-right" | "sheet-left">("md");
  readonly labelledBy = input<string | null>(null);
  readonly describedBy = input<string | null>(null);
  readonly closed = output<void>();
  protected downOnBackdrop = false;
  private readonly el = viewChild.required<ElementRef<HTMLDialogElement>>("el");

  protected readonly panelClass = computed(() => {
    const k = this.kind();
    const common = "bg-popover text-sm text-popover-foreground shadow-lg backdrop:bg-slate-900/30 backdrop:backdrop-blur-[2px]";
    if (k === "sheet-right")
      return `${common} fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-full border-l sm:max-w-xl open:flex flex-col animate-sheet-right`;
    if (k === "sheet-left") return `${common} fixed inset-y-0 left-0 right-auto m-0 h-dvh max-h-dvh w-[280px] max-w-[85vw] border-r open:flex flex-col animate-sheet-left`;
    const width = k === "lg" ? "sm:max-w-2xl" : k === "sm" ? "sm:max-w-md" : "sm:max-w-lg";
    return `${common} m-auto max-h-[90dvh] w-full max-w-[calc(100%-2rem)] overflow-y-auto rounded-xl ring-1 ring-foreground/10 animate-dialog-in ${width}`;
  });

  constructor() {
    afterNextRender(() => this.el().nativeElement.showModal());
  }

  close() {
    this.el().nativeElement.close();
  }

  // Handlers return nothing: a listener that returns false makes Angular call preventDefault().
  protected onMouseDown(e: MouseEvent): void {
    this.downOnBackdrop = e.target === this.el().nativeElement;
  }

  /** Clicking the backdrop (the dialog box itself, outside its content) closes it. */
  protected onClick(e: MouseEvent): void {
    if (e.target === this.el().nativeElement && this.downOnBackdrop) this.close();
  }
}

/** Dialog with a form body and a consistent Cancel / primary footer. */
@Component({
  selector: "hr-form-dialog",
  imports: [HrDialog, Btn],
  template: `
    <hr-dialog #dlg [kind]="size()" [labelledBy]="id + '-title'" [describedBy]="description() ? id + '-desc' : null" (closed)="closed.emit()">
      <form novalidate (submit)="$event.preventDefault(); submitted.emit()" class="flex flex-col gap-4 p-4">
        <header class="flex flex-col gap-1.5 pr-6">
          <h2 [id]="id + '-title'" class="text-base leading-snug font-medium">{{ title() }}</h2>
          @if (description()) {
            <p [id]="id + '-desc'" class="text-sm text-muted-foreground">{{ description() }}</p>
          }
        </header>
        <div class="grid gap-4 sm:grid-cols-2"><ng-content /></div>
        <footer class="-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end">
          @if (!hideCancel()) {
            <button hrBtn variant="outline" type="button" (click)="dlg.close()">Cancel</button>
          }
          <button hrBtn type="submit" [variant]="destructive() ? 'destructive' : 'default'">{{ submitLabel() }}</button>
        </footer>
      </form>
    </hr-dialog>
  `,
})
export class FormDialog {
  readonly title = input.required<string>();
  readonly description = input<string | null | undefined>();
  readonly submitLabel = input.required<string>();
  readonly destructive = input(false);
  readonly hideCancel = input(false);
  readonly size = input<"sm" | "md" | "lg">("md");
  readonly submitted = output<void>();
  readonly closed = output<void>();
  protected readonly id = nextId("dlg");
}

@Component({
  selector: "hr-confirm-dialog",
  imports: [HrDialog, Btn],
  template: `
    <hr-dialog #dlg kind="sm" [labelledBy]="id + '-t'" [describedBy]="id + '-d'" (closed)="closed.emit()">
      <div class="flex flex-col gap-4 p-4">
        <header class="flex flex-col gap-1.5">
          <h2 [id]="id + '-t'" class="text-base leading-snug font-medium">{{ title() }}</h2>
          <p [id]="id + '-d'" class="text-sm text-muted-foreground">{{ description() }}</p>
        </header>
        <footer class="-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end">
          <button hrBtn variant="outline" type="button" (click)="dlg.close()">{{ cancelLabel() }}</button>
          <button hrBtn type="button" [variant]="destructive() ? 'destructive' : 'default'" (click)="confirmed.emit()">{{ confirmLabel() }}</button>
        </footer>
      </div>
    </hr-dialog>
  `,
})
export class ConfirmDialog {
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly confirmLabel = input.required<string>();
  readonly cancelLabel = input("Cancel");
  readonly destructive = input(false);
  readonly confirmed = output<void>();
  readonly closed = output<void>();
  protected readonly id = nextId("cfm");
}

/** Approve / reject / cancel confirmation with an optional or required reason. */
@Component({
  selector: "hr-reason-dialog",
  imports: [FormDialog, FormField, HrTextarea, FormsModule],
  template: `
    <hr-form-dialog [title]="title()" [description]="description()" [submitLabel]="submitLabel()" [destructive]="destructive()" (submitted)="submit()" (closed)="closed.emit()">
      <hr-field class="sm:col-span-2" [fieldId]="id" [label]="reasonLabel()" [required]="reasonRequired()" [error]="error()">
        <textarea hrInput [id]="id" rows="3" [(ngModel)]="reason" [attr.aria-invalid]="error() ? true : null"></textarea>
      </hr-field>
    </hr-form-dialog>
  `,
})
export class ReasonDialog {
  readonly title = input.required<string>();
  readonly description = input<string | null>();
  readonly submitLabel = input.required<string>();
  /** Rejections, cancellations and corrections require a reason in the SRS. */
  readonly reasonRequired = input(false);
  readonly reasonLabel = input("Reason");
  readonly destructive = input(false);
  readonly confirmed = output<string>();
  readonly closed = output<void>();
  protected readonly reason = signal("");
  protected readonly error = signal<string | null>(null);
  protected readonly id = nextId("reason");

  protected submit() {
    if (this.reasonRequired() && this.reason().trim().length < 3) {
      this.error.set("Enter a reason (at least 3 characters)");
      return;
    }
    this.confirmed.emit(this.reason().trim());
  }
}

/** Right-hand panel for record details without leaving the list. */
@Component({
  selector: "hr-detail-sheet",
  imports: [HrDialog, Btn, LucideDynamicIcon],
  template: `
    <hr-dialog #dlg kind="sheet-right" [labelledBy]="id" (closed)="closed.emit()">
      <header class="relative border-b px-5 py-4">
        <h2 [id]="id" class="pr-8 text-base font-medium">{{ title() }}</h2>
        @if (description()) {
          <p class="mt-1 text-sm text-muted-foreground">{{ description() }}</p>
        }
        <button hrBtn variant="ghost" size="icon-sm" class="absolute top-3 right-3" (click)="dlg.close()" aria-label="Close"><svg [lucideIcon]="X"></svg></button>
      </header>
      <div class="flex-1 overflow-y-auto px-5 py-4"><ng-content /></div>
      <footer class="flex flex-wrap items-center justify-end gap-2 border-t bg-muted/30 px-5 py-3 empty:hidden"><ng-content select="[footer]" /></footer>
    </hr-dialog>
  `,
})
export class DetailSheet {
  readonly title = input.required<string>();
  readonly description = input<string | null>();
  readonly closed = output<void>();
  protected readonly id = nextId("sheet");
  protected readonly X = LucideX;
}
