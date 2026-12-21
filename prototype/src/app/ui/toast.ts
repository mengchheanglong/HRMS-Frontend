import { Component, inject, Injectable, signal } from "@angular/core";
import { LucideCircleAlert, LucideCircleCheck, LucideDynamicIcon, LucideX } from "@lucide/angular";

interface Toast {
  id: number;
  kind: "success" | "error";
  title: string;
  description?: string;
}

/** Brief confirmation messages (replaces sonner). Announced politely to screen readers. */
@Injectable({ providedIn: "root" })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private seq = 0;

  success(title: string, opts?: { description?: string }) {
    this.push("success", title, opts?.description);
  }
  error(title: string, opts?: { description?: string }) {
    this.push("error", title, opts?.description);
  }
  dismiss(id: number) {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
  private push(kind: Toast["kind"], title: string, description?: string) {
    const id = ++this.seq;
    this.toasts.update((list) => [...list.slice(-2), { id, kind, title, description }]);
    setTimeout(() => this.dismiss(id), 4500);
  }
}

@Component({
  selector: "hr-toaster",
  imports: [LucideDynamicIcon],
  host: { class: "pointer-events-none fixed right-4 bottom-4 z-[60] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2" },
  template: `
    <div aria-live="polite" class="contents">
      @for (t of toast.toasts(); track t.id) {
        <div class="pointer-events-auto flex animate-dialog-in items-start gap-3 rounded-xl border bg-popover p-3.5 text-sm shadow-lg" [attr.role]="t.kind === 'error' ? 'alert' : 'status'">
          <svg [lucideIcon]="t.kind === 'error' ? Alert : Check" class="mt-0.5 size-4 shrink-0" [class]="t.kind === 'error' ? 'text-error-fg' : 'text-success-fg'"></svg>
          <div class="min-w-0 flex-1">
            <p class="font-medium">{{ t.title }}</p>
            @if (t.description) {
              <p class="mt-0.5 text-xs text-muted-foreground">{{ t.description }}</p>
            }
          </div>
          <button type="button" (click)="toast.dismiss(t.id)" class="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Dismiss"><svg [lucideIcon]="X" class="size-3.5"></svg></button>
        </div>
      }
    </div>
  `,
})
export class Toaster {
  protected readonly toast = inject(ToastService);
  protected readonly Check = LucideCircleCheck;
  protected readonly Alert = LucideCircleAlert;
  protected readonly X = LucideX;
}
