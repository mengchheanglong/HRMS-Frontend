import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { CsvExportButtonComponent } from '../../../shared/components/csv-export-button.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { Breadcrumb, PageHeaderComponent } from '../../../shared/components/page-header.component';
import { HrmsDateTimePipe } from '../../../shared/pipes/display.pipes';

/** Shared shell for headcount, attendance and leave reports (docs/features/report.md). */
@Component({
  selector: 'hrms-report-shell',
  imports: [CsvExportButtonComponent, ErrorStateComponent, PageHeaderComponent, HrmsDateTimePipe],
  template: `
    <hrms-page-header [heading]="heading()" [breadcrumbs]="breadcrumbs">
      @if (exportPath(); as path) {
        <hrms-csv-export-button
          [path]="path"
          [filters]="exportFilters()"
          [fileName]="exportFileName()"
        />
      }
    </hrms-page-header>

    <ng-content select="[reportFilters]" />

    @if (label() || generatedAt()) {
      <p class="report-meta">
        @if (label()) {
          <span>{{ label() }}</span>
        }
        @if (generatedAt(); as ts) {
          <span>Generated {{ ts | hrmsDateTime }}</span>
        }
      </p>
    }

    @if (suppressed()) {
      <p class="suppressed-note" role="status">Hidden: small group</p>
    }

    @if (loading()) {
      <div class="skeleton" aria-busy="true" aria-label="Loading report"></div>
    } @else if (error(); as err) {
      <hrms-error-state [error]="err" [heading]="errorHeading()" (retry)="retry.emit()" />
    } @else {
      <ng-content />
    }
  `,
  styles: `
    .report-meta {
      display: flex;
      flex-wrap: wrap;
      gap: var(--hrms-space-4);
      margin: 0 0 var(--hrms-space-4);
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-body-small);
    }
    .suppressed-note {
      margin: 0 0 var(--hrms-space-4);
      padding: var(--hrms-space-3) var(--hrms-space-4);
      border-radius: 0.5rem;
      background: var(--hrms-neutral-surface);
      color: var(--hrms-neutral);
      font: var(--mat-sys-body-medium);
    }
    .skeleton {
      height: 16rem;
      border-radius: 0.75rem;
      background: var(--mat-sys-surface-container-highest);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportShellComponent {
  readonly heading = input.required<string>();
  readonly exportPath = input<string | null>(null);
  readonly exportFilters = input<Record<string, string>>({});
  readonly exportFileName = input('report.csv');
  readonly label = input<string | null>(null);
  readonly generatedAt = input<string | null>(null);
  readonly suppressed = input(false);
  readonly loading = input(false);
  readonly error = input<unknown>(null);
  readonly errorHeading = input('This report could not be loaded');

  readonly retry = output();

  protected readonly breadcrumbs: readonly Breadcrumb[] = [{ label: 'Reports', path: '/reports' }];
}
