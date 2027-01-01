import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'hrms-auth-layout',
  imports: [RouterOutlet],
  template: `
    <main>
      <header>
        <div class="brand">
          <img src="assets/kith.png" alt="KiTH" width="48" height="74" />
          Kirirom Institute of<br />Technology Hub
        </div>
        <p>Human Resources<br />Management System</p>
      </header>
      <div class="panel">
        <div class="form">
          <div class="eyebrow">Staff portal</div>
          <router-outlet />
        </div>
      </div>
    </main>
  `,
  styleUrl: './auth.layout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthLayout {}
