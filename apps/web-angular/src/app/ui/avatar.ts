import { Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { fullName, initials } from "@/lib/format";
import type { Employee } from "@/lib/types";

const sizes = { sm: "size-8 text-xs", md: "size-10 text-sm", lg: "size-16 text-xl" };
// Neutral, low-saturation fills so avatars never compete with status colours.
const fills = ["bg-slate-100 text-slate-700", "bg-emerald-50 text-emerald-800", "bg-stone-100 text-stone-700", "bg-sky-50 text-sky-800", "bg-amber-50 text-amber-800"];

/** Initials avatar. No staff photos are used in the prototype. */
@Component({
  selector: "hr-avatar",
  host: { "aria-hidden": "true", "[class]": "classes()" },
  template: `{{ text() }}`,
})
export class EmployeeAvatar {
  readonly person = input.required<{ id: string; firstName: string; lastName: string }>();
  readonly size = input<keyof typeof sizes>("sm");
  protected readonly text = computed(() => initials(this.person()));
  protected readonly classes = computed(
    () => `inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${sizes[this.size()]} ${fills[Number(this.person().id.replace(/\D/g, "")) % fills.length]}`,
  );
}

/** Avatar + name (+ optional subtitle) used in every people-related table. */
@Component({
  selector: "hr-person",
  imports: [EmployeeAvatar, RouterLink],
  template: `
    @if (employee(); as e) {
      <div class="flex min-w-0 items-center gap-3">
        <hr-avatar [person]="e" />
        <div class="min-w-0">
          @if (link()) {
            <a [routerLink]="['/people/employees', e.id]" class="block truncate font-medium hover:text-primary hover:underline">{{ name() }}</a>
          } @else {
            <p class="truncate font-medium">{{ name() }}</p>
          }
          @if (sub()) {
            <p class="truncate text-xs text-muted-foreground">{{ sub() }}</p>
          }
        </div>
      </div>
    } @else {
      <span class="text-muted-foreground">Unknown</span>
    }
  `,
})
export class PersonCell {
  readonly employee = input<Employee | undefined>(undefined);
  readonly sub = input<string | null | undefined>(undefined);
  readonly link = input(true);
  protected readonly name = computed(() => (this.employee() ? fullName(this.employee()!) : ""));
}
