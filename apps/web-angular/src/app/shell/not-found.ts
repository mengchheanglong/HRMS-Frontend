import { Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { Btn } from "@/ui/button";

@Component({
  selector: "hr-not-found",
  imports: [RouterLink, Btn],
  template: `
    <div class="flex flex-col items-center justify-center px-6 text-center" [class]="embedded() ? 'py-20' : 'min-h-dvh bg-background'">
      <p class="text-sm font-medium text-primary">404</p>
      <h1 class="mt-2 text-2xl font-semibold tracking-tight">Page not found</h1>
      <p class="mt-2 max-w-sm text-sm text-muted-foreground">This page doesn't exist or may have moved. Check the address or return to your overview.</p>
      <a hrBtn class="mt-6" routerLink="/dashboard">Back to overview</a>
    </div>
  `,
})
export class NotFoundPage {
  readonly embedded = input(false);
}
