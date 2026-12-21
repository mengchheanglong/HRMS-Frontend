import { BreakpointObserver } from '@angular/cdk/layout';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { NAVIGATION } from '../core/config/navigation';
import { AuthService } from '../core/services/auth.service';
import { NotificationCountStore } from '../core/services/notification-count.store';
import { SessionStore } from '../core/services/session.store';

/** Navigation, account menu and content for every signed-in page. */
@Component({
  selector: 'hrms-workspace-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatBadgeModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatMenuModule,
    MatSidenavModule,
    MatToolbarModule,
  ],
  templateUrl: './workspace.layout.html',
  styleUrl: './workspace.layout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorkspaceLayout {
  private readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationCountStore);
  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');

  protected readonly session = inject(SessionStore);
  protected readonly unread = this.notifications.count;
  protected readonly isWide = toSignal(
    inject(BreakpointObserver)
      .observe('(min-width: 1024px)')
      .pipe(map(({ matches }) => matches)),
    { initialValue: true },
  );

  protected readonly groups = computed(() =>
    NAVIGATION.map((group) => ({
      label: group.label,
      items: group.items.filter(
        (item) =>
          this.session.hasAny(item.permissions) &&
          (!item.employeeOnly || this.session.isEmployee()),
      ),
    })).filter((group) => group.items.length > 0),
  );

  /** An href would not work here, because the base address of the app is "/". */
  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.content().nativeElement.focus();
  }

  protected signOut(): void {
    this.notifications.clear();
    this.auth.signOut();
  }
}
