import { ApplicationConfig, inject, Injectable, provideBrowserGlobalErrorListeners } from "@angular/core";
import { Title } from "@angular/platform-browser";
import { provideRouter, RouterStateSnapshot, TitleStrategy, withComponentInputBinding } from "@angular/router";
import { routes } from "./app.routes";

/** "Page · KIT HRMS" document titles. */
@Injectable({ providedIn: "root" })
class HrTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  override updateTitle(snapshot: RouterStateSnapshot) {
    const page = this.buildTitle(snapshot);
    this.title.setTitle(page ? `${page} · KIT HRMS` : "KIT HRMS");
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    { provide: TitleStrategy, useClass: HrTitleStrategy },
  ],
};
