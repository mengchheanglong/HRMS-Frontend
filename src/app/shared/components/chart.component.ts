import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { BarChart, LineChart, PieChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import * as echarts from 'echarts/core';
import type { EChartsCoreOption } from 'echarts/core';
import { SVGRenderer } from 'echarts/renderers';

echarts.use([
  BarChart,
  LineChart,
  PieChart,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  SVGRenderer,
]);

/** An ECharts chart. The summary is required, because a screen reader cannot read the drawing. */
@Component({
  selector: 'hrms-chart',
  template: `
    <figure>
      <div #canvas aria-hidden="true"></div>
      <figcaption>{{ summary() }}</figcaption>
    </figure>
  `,
  styles: `
    figure {
      margin: 0;
    }
    div {
      width: 100%;
      height: 20rem;
    }
    figcaption {
      color: var(--mat-sys-on-surface-variant);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChartComponent {
  readonly options = input.required<EChartsCoreOption>();
  readonly summary = input.required<string>();

  private readonly canvas = viewChild.required<ElementRef<HTMLElement>>('canvas');
  private chart: echarts.ECharts | null = null;

  constructor() {
    let observer: ResizeObserver | null = null;
    afterRenderEffect(() => {
      const element = this.canvas().nativeElement;
      if (!this.chart) {
        this.chart = echarts.init(element);
        observer = new ResizeObserver(() => this.chart?.resize());
        observer.observe(element);
      }
      const style = getComputedStyle(element);
      this.chart.setOption(
        {
          color: [
            style.getPropertyValue('--mat-sys-primary'),
            style.getPropertyValue('--mat-sys-tertiary'),
            style.getPropertyValue('--mat-sys-secondary'),
          ],
          textStyle: { fontFamily: style.fontFamily },
          ...this.options(),
        },
        true,
      );
    });
    inject(DestroyRef).onDestroy(() => {
      observer?.disconnect();
      this.chart?.dispose();
    });
  }
}
