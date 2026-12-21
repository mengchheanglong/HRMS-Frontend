import { DOCUMENT } from '@angular/common';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, tap } from 'rxjs';

/** Downloads with the access token, which a plain link cannot send. */
@Injectable({ providedIn: 'root' })
export class FileDownloadService {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);

  download(url: string, fallbackName: string, params?: HttpParams): Observable<void> {
    return this.http.get(url, { params, responseType: 'blob', observe: 'response' }).pipe(
      tap((response) => this.save(response, fallbackName)),
      map(() => undefined),
    );
  }

  private save(response: HttpResponse<Blob>, fallbackName: string): void {
    if (!response.body) {
      return;
    }
    const url = URL.createObjectURL(response.body);
    const link = this.document.createElement('a');
    link.href = url;
    link.download = fileName(response.headers.get('Content-Disposition')) ?? fallbackName;
    link.click();
    // Some browsers read the address after click() returns.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

/** Reads the file name, preferring the encoded form that supports Khmer. */
export function fileName(header: string | null): string | null {
  const encoded = header?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  if (encoded) {
    try {
      return decodeURIComponent(encoded);
    } catch {
      return null;
    }
  }
  return header?.match(/filename="([^"]+)"/i)?.[1] ?? null;
}
