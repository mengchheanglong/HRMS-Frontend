import { computed, inject, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

export const PAGE_SIZES = [20, 50, 100];

export interface ListQuery {
  page: Signal<number>;
  size: Signal<number>;
  /** API form, such as "fullName,desc". */
  sort: Signal<string>;
  /** For the table's pageChange. */
  setPage(change: { page: number; size: number }): void;
  /** For the table's sortChange. Goes back to the first page. */
  setSort(sort: string): void;
}

/**
 * Page, size and sort of a list, kept in the URL so reload and back work. Call it in a field initializer.
 * hrms-filter-bar does the same for filters and returns to the first page when one changes.
 */
export function injectListQuery(defaultSort = ''): ListQuery {
  const router = inject(Router);
  const route = inject(ActivatedRoute);
  const query = toSignal(route.queryParamMap, { initialValue: route.snapshot.queryParamMap });
  const update = (queryParams: Record<string, string | number | null>) =>
    void router.navigate([], { relativeTo: route, queryParams, queryParamsHandling: 'merge' });

  return {
    page: computed(() => {
      const page = query().get('page') ?? '';
      return /^\d{1,6}$/.test(page) ? +page : 0;
    }),
    size: computed(() => {
      const size = +(query().get('size') ?? '');
      return PAGE_SIZES.includes(size) ? size : PAGE_SIZES[0];
    }),
    sort: computed(() => query().get('sort') ?? defaultSort),
    // Default values stay out of the address.
    setPage: ({ page, size }) =>
      update({ page: page || null, size: size === PAGE_SIZES[0] ? null : size }),
    setSort: (sort) => update({ sort: sort || null, page: null }),
  };
}
