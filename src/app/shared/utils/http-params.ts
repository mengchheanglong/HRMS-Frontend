import { HttpParams } from '@angular/common/http';

type QueryValue = string | number | boolean | null | undefined;

/** Leaves out empty values and repeats the name for lists, as the API expects. */
export function toHttpParams(
  query: Record<string, QueryValue | readonly QueryValue[]>,
): HttpParams {
  let params = new HttpParams();
  for (const [name, value] of Object.entries(query)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== null && item !== undefined && item !== '') {
        params = params.append(name, String(item));
      }
    }
  }
  return params;
}
