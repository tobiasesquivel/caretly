import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, viewChild } from '@angular/core';
import { loader } from '../../../core/http/loader';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { BarChart } from '../../../ui/charts/bar-chart';
import { ChartPoint } from '../../../ui/charts/chart-point';
import { ReportCard } from '../report-card/report-card';
import { reportPoints, reportRows } from '../report-range/report-loaders';
import { ReportRange } from '../report-range/report-range';

@Component({
  selector: 'app-specialists-report',
  template: `
    <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <app-report-card
        [heading]="'reports.requestedBySpecialist' | t"
        path="reports/requested-by-specialist"
        [range]="range.range()"
        [rows]="rows(requested.value())"
        [chart]="requestedChart()"
        [empty]="!requested.value()?.length"
        [stale]="requested.stale()"
      >
        @if (requested.value(); as points) {
          <app-bar-chart #requestedChart [points]="points" />
        } @else {
          <div class="skeleton h-56 w-full rounded-2xl"></div>
        }
      </app-report-card>

      <app-report-card
        [heading]="'reports.completedBySpecialist' | t"
        path="reports/completed-by-specialist"
        [range]="range.range()"
        [rows]="rows(completed.value())"
        [chart]="completedChart()"
        [empty]="!completed.value()?.length"
        [stale]="completed.stale()"
      >
        @if (completed.value(); as points) {
          <app-bar-chart #completedChart [points]="points" color="var(--success)" />
        } @else {
          <div class="skeleton h-56 w-full rounded-2xl"></div>
        }
      </app-report-card>

      <app-report-card
        [heading]="'reports.specialistsBySpecialty' | t"
        path="reports/specialists-by-specialty"
        [rows]="rows(specialists.value())"
        [chart]="specialistsChart()"
        [empty]="!specialists.value()?.length"
      >
        @if (specialists.value(); as points) {
          <app-bar-chart #specialistsChart [points]="points" color="var(--sky)" />
        } @else {
          <div class="skeleton h-56 w-full rounded-2xl"></div>
        }
      </app-report-card>
    </div>
  `,
  imports: [BarChart, ReportCard, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpecialistsReport {
  readonly #http = inject(HttpClient);
  protected readonly range = inject(ReportRange);
  protected readonly requestedChart = viewChild<BarChart>('requestedChart');
  protected readonly completedChart = viewChild<BarChart>('completedChart');
  protected readonly specialistsChart = viewChild<BarChart>('specialistsChart');
  protected readonly requested = reportPoints('requested-by-specialist');
  protected readonly completed = reportPoints('completed-by-specialist');
  protected readonly specialists = loader({
    stream: () => this.#http.get<ChartPoint[]>('/api/v1/reports/specialists-by-specialty'),
  });
  protected readonly rows = reportRows;
}
