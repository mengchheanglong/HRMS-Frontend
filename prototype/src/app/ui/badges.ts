import { Component, computed, input } from "@angular/core";
import { LucideDynamicIcon, LucideFlaskConical } from "@lucide/angular";

export type Tone = "success" | "pending" | "error" | "info" | "neutral";

const tones: Record<Tone, string> = {
  success: "bg-success-bg text-success-fg",
  pending: "bg-pending-bg text-pending-fg",
  error: "bg-error-bg text-error-fg",
  info: "bg-info-bg text-info-fg",
  neutral: "bg-muted text-muted-foreground",
};

/** Status colour is always paired with a text label (design system rule). */
@Component({
  selector: "hr-status",
  host: { "[class]": "classes()" },
  template: `<span aria-hidden="true" class="size-1.5 rounded-full bg-current opacity-70"></span><ng-content />`,
})
export class StatusBadge {
  readonly tone = input<Tone>("neutral");
  protected readonly classes = computed(() => `inline-flex h-5 w-fit shrink-0 items-center gap-1.5 rounded-full px-2 text-xs font-medium whitespace-nowrap ${tones[this.tone()]}`);
}

@Component({
  selector: "hr-employment-status",
  imports: [StatusBadge],
  template: `<hr-status [tone]="status() === 'active' ? 'success' : 'neutral'">{{ status() === "active" ? "Active" : "Inactive" }}</hr-status>`,
})
export class EmploymentStatusBadge {
  readonly status = input.required<"active" | "inactive">();
}

const REQUEST: Record<string, { tone: Tone; label: string }> = {
  pending: { tone: "pending", label: "Pending" },
  applied: { tone: "info", label: "Applied" },
  approved: { tone: "success", label: "Approved" },
  rejected: { tone: "error", label: "Rejected" },
  cancelled: { tone: "neutral", label: "Cancelled" },
  fulfilled: { tone: "success", label: "Fulfilled" },
  open: { tone: "info", label: "Open" },
  in_progress: { tone: "pending", label: "In progress" },
  completed: { tone: "success", label: "Completed" },
  closed: { tone: "neutral", label: "Closed" },
  draft: { tone: "neutral", label: "Draft" },
  published: { tone: "success", label: "Published" },
  active: { tone: "success", label: "Active" },
  ended: { tone: "neutral", label: "Ended" },
  archived: { tone: "neutral", label: "Archived" },
  waived: { tone: "neutral", label: "Waived" },
  done: { tone: "success", label: "Done" },
};

/** One consistent label + colour for workflow statuses across modules. */
@Component({
  selector: "hr-request-status",
  imports: [StatusBadge],
  template: `<hr-status [tone]="meta().tone">{{ label() ?? meta().label }}</hr-status>`,
})
export class RequestStatus {
  readonly status = input.required<string>();
  readonly label = input<string | undefined>(undefined);
  protected readonly meta = computed(() => REQUEST[this.status()] ?? { tone: "neutral" as Tone, label: this.status() });
}

/** Labels fictional data / simulated behaviour so the preview is never mistaken for live records. */
@Component({
  selector: "hr-demo-tag",
  imports: [LucideDynamicIcon],
  host: { class: "inline-flex h-5 w-fit items-center gap-1 rounded-full border border-dashed border-slate-300 px-2 text-[11px] font-medium text-muted-foreground" },
  template: `<svg [lucideIcon]="Flask" class="size-3"></svg>{{ text() }}`,
})
export class DemoTag {
  readonly text = input("Demo data");
  protected readonly Flask = LucideFlaskConical;
}
