import { Directive, effect, inject, input, TemplateRef, ViewContainerRef } from '@angular/core';
import { Permission } from '../../core/config/permissions';
import { SessionStore } from '../../core/services/session.store';

/** `*hrmsCan="Permissions.LEAVE_TYPE_MANAGE"`, or a list of which any one is enough. */
@Directive({ selector: '[hrmsCan]' })
export class CanDirective {
  private readonly session = inject(SessionStore);
  private readonly template = inject(TemplateRef);
  private readonly container = inject(ViewContainerRef);

  readonly hrmsCan = input.required<Permission | readonly Permission[]>();

  constructor() {
    let shown = false;
    effect(() => {
      const required = this.hrmsCan();
      const allowed = this.session.hasAny(typeof required === 'string' ? [required] : required);
      if (allowed !== shown) {
        shown = allowed;
        this.container.clear();
        if (allowed) {
          this.container.createEmbeddedView(this.template);
        }
      }
    });
  }
}
