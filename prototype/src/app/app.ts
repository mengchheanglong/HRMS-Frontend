import { Component } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { Toaster } from "./ui/toast";

@Component({
  selector: "hr-root",
  imports: [RouterOutlet, Toaster],
  template: `<router-outlet /><hr-toaster />`,
})
export class App {}
