import { Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";

/** Plain text wordmark until the team supplies an official KIT logo asset. */
@Component({
  selector: "hr-wordmark",
  imports: [RouterLink],
  template: `
    <a routerLink="/dashboard" class="flex items-center gap-2.5 rounded-lg" aria-label="KIT HRMS home">
      <span class="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-[11px] font-bold tracking-tight text-primary-foreground">KIT</span>
      @if (!compact()) {
        <span class="leading-tight">
          <span class="block text-sm font-semibold tracking-tight">KIT HRMS</span>
          <span class="block text-[11px] text-muted-foreground">Kirirom Institute of Technology</span>
        </span>
      }
    </a>
  `,
})
export class Wordmark {
  readonly compact = input(false);
}
