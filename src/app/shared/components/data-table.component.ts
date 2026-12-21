import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  Directive,
  inject,
  input,
  output,
  TemplateRef,
} from '@angular/core';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSortModule, Sort } from '@angular/material/sort';
import { PageMeta } from '../models/api.model';
import { EmptyStateComponent } from './empty-state.component';
import { PAGE_SIZES } from '../utils/list-query';
import { ErrorStateComponent } from './error-state.component';
import { ValueComponent } from './value.component';

export interface TableColumn<T> {
  /** Unique name. It is also the API sort field when `sortable` is true. */
  key: string;
  label: string;
  /** Text of the cell. Use a template with hrmsCell for anything richer. */
  value?: (row: T) => string | number | null;
  sortable?: boolean;
  align?: 'end';
}

/** `<ng-template hrmsCell="status" let-row>...</ng-template>` inside hrms-data-table. */
@Directive({ selector: 'ng-template[hrmsCell]' })
export class CellDirective {
  readonly hrmsCell = input.required<string>();
  readonly template = inject<TemplateRef<{ $implicit: unknown }>>(TemplateRef);
}

/** A server-paged table. Shows cards on small screens, and the loading, empty and error states. */
@Component({
  selector: 'hrms-data-table',
  imports: [
    NgTemplateOutlet,
    MatPaginatorModule,
    MatSortModule,
    EmptyStateComponent,
    ErrorStateComponent,
    ValueComponent,
  ],
  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DataTableComponent<T extends { id: string }> {
  /** Read by screen readers. */
  readonly caption = input.required<string>();
  readonly columns = input.required<readonly TableColumn<T>[]>();
  readonly rows = input.required<readonly T[]>();
  readonly loading = input(false);
  readonly error = input<unknown>(null);
  /** Leave out for lists without paging. */
  readonly meta = input<PageMeta>();
  /** The current sort in API form, such as "fullName,desc". */
  readonly sort = input<string>('');
  readonly emptyHeading = input('Nothing to show');
  readonly emptyMessage = input<string>();

  readonly pageChange = output<{ page: number; size: number }>();
  readonly sortChange = output<string>();
  readonly retry = output();

  protected readonly pageSizes = PAGE_SIZES;
  protected readonly skeleton = [1, 2, 3, 4, 5];
  private readonly cells = contentChildren(CellDirective);
  protected readonly templates = computed(
    () => new Map(this.cells().map((cell) => [cell.hrmsCell(), cell.template])),
  );
  protected readonly sortKey = computed(() => this.sort().split(',')[0]);
  protected readonly sortDirection = computed(() =>
    !this.sort() ? '' : this.sort().endsWith(',desc') ? 'desc' : 'asc',
  );

  protected onPage({ pageIndex, pageSize }: PageEvent): void {
    const sizeChanged = pageSize !== this.meta()?.size;
    this.pageChange.emit({ page: sizeChanged ? 0 : pageIndex, size: pageSize });
  }

  protected onSort({ active, direction }: Sort): void {
    this.sortChange.emit(direction ? `${active},${direction}` : '');
  }
}
