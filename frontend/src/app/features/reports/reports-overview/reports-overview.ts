import { ChangeDetectionStrategy, Component, computed, inject, viewChild } from '@angular/core';
import { loader } from '../../../core/http/loader';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { LineChart } from '../../../ui/charts/line-chart';
import { NumberRoll } from '../../../ui/number-roll/number-roll';
import { ReportCard } from '../report-card/report-card';
import { reportDays, reportPoints, reportRows, sumPoints } from '../report-range/report-loaders';
import { ReportRange } from '../report-range/report-range';
import { ReportsApi } from '../reports-api';

@Component({
  selector: 'app-reports-overview',
  template: `
    <div class="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      @for (kpi of kpis(); track kpi.label; let i = $index) {
        <div class="card enter p-4 sm:p-5" [style.--i]="i">
          <p class="truncate text-[12.5px] text-ink-2">{{ kpi.label | t }}</p>
          <p class="mt-1 text-[28px] font-semibold tracking-tight">
            <app-number-roll
              [value]="kpi.value"
              [decimals]="kpi.decimals"
              [locale]="i18n.locale()"
            /><span class="text-[15px] text-ink-3">{{ kpi.suffix }}</span>
          </p>
        </div>
      }
    </div>
    <app-report-card
      [heading]="'reports.byDay' | t"
      path="reports/appointments-by-day"
      [range]="range.range()"
      [rows]="rows(byDay.value())"
      [chart]="byDayChart()"
      [empty]="!byDay.value()?.length"
      [stale]="byDay.stale()"
    >
      @if (byDay.value(); as points) {
        <app-line-chart #byDayChart [points]="points" [label]="'reports.byDay' | t" />
      } @else {
        <div class="skeleton h-[220px] w-full rounded-2xl"></div>
      }
    </app-report-card>
  `,
  imports: [LineChart, NumberRoll, ReportCard, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportsOverview {
  readonly #api = inject(ReportsApi);
  protected readonly i18n = inject(I18n);
  protected readonly range = inject(ReportRange);
  protected readonly byDayChart = viewChild<LineChart>('byDayChart');
  protected readonly byDay = reportDays('appointments-by-day');
  protected readonly visits = reportDays('visits');
  protected readonly byStatus = reportPoints('appointments-by-status');
  protected readonly survey = loader({
    params: () => this.range.range(),
    stream: ({ params }) => this.#api.survey(params),
    keepPrevious: true,
  });
  protected readonly rows = reportRows;

  protected readonly cancelRate = computed(() => {
    const points = this.byStatus.value() ?? [];
    const total = points.reduce((s, p) => s + p.value, 0);
    const cancelled = points
      .filter((p) => p.label === 'cancelled' || p.label === 'rejected')
      .reduce((s, p) => s + p.value, 0);
    return total ? Math.round((cancelled / total) * 100) : 0;
  });
  protected readonly kpis = computed(() => [
    { label: 'nav.appointments', value: sumPoints(this.byDay.value()), suffix: '', decimals: 0 },
    { label: 'reports.visits', value: sumPoints(this.visits.value()), suffix: '', decimals: 0 },
    {
      label: 'reports.averageOverall',
      value: this.survey.value()?.averageOverall ?? 0,
      suffix: '/5',
      decimals: 1,
    },
    { label: 'status.cancelled', value: this.cancelRate(), suffix: '%', decimals: 0 },
  ]);
}
