import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { EmptyStateComponent } from './empty-state.component';
import { PageHeaderComponent } from './page-header.component';

/** Stands in for a page that its feature owner has not built yet. */
@Component({
  selector: 'hrms-placeholder-page',
  imports: [EmptyStateComponent, PageHeaderComponent],
  template: `
    <hrms-page-header [heading]="heading" />
    <hrms-empty-state
      icon="construction"
      heading="This page is not built yet"
      [message]="placeholder() + ' is described in docs/features/' + feature() + '.md.'"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlaceholderPage {
  protected readonly heading = inject(ActivatedRoute).snapshot.title ?? '';
  readonly placeholder = input.required<string>();
  readonly feature = input.required<string>();
}
