import { ChangeDetectionStrategy, Component, computed, inject, viewChild } from '@angular/core';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { BarChart } from '../../../ui/charts/bar-chart';
import { DonutChart } from '../../../ui/charts/donut-chart';
import { ReportCard } from '../report-card/report-card';
import { reportPoints, reportRows } from '../report-range/report-loaders';
import { ReportRange } from '../report-range/report-range';

const STATUS_COLORS: Record<string, string> = {
  pending: 'var(--warning)',
  accepted: 'var(--brand)',
  completed: 'var(--success)',
  cancelled: 'var(--ink-3)',
  rejected: 'var(--danger)',
  noShow: 'var(--warning)',
};

@Component({
  selector: 'app-appointments-report',
  template: `
    <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <app-report-card
        [heading]="'reports.bySpecialty' | t"
        path="reports/appointments-by-specialty"
        [range]="range.range()"
        [rows]="rows(bySpecialty.value())"
        [chart]="bySpecialtyChart()"
        [empty]="!bySpecialty.value()?.length"
        [stale]="bySpecialty.stale()"
      >
        @if (bySpecialty.value(); as points) {
          @if (points.length) {
            <app-bar-chart #bySpecialtyChart [points]="points" />
          } @else {
            <p class="py-10 text-center text-ink-3">{{ 'reports.noData' | t }}</p>
          }
        } @else {
          <div class="skeleton h-56 w-full rounded-2xl"></div>
        }
      </app-report-card>

      <app-report-card
        [heading]="'reports.byStatus' | t"
        path="reports/appointments-by-status"
        [range]="range.range()"
        [rows]="rows(statusPoints())"
        [chart]="byStatusChart()"
        [empty]="!statusPoints().length"
        [stale]="byStatus.stale()"
      >
        @if (byStatus.value()) {
          <app-donut-chart
            #byStatusChart
            [points]="statusPoints()"
            [caption]="'reports.total' | t"
            [colors]="statusColors()"
          />
        } @else {
          <div class="skeleton h-48 w-full rounded-2xl"></div>
        }
      </app-report-card>
    </div>
  `,
  imports: [BarChart, DonutChart, ReportCard, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppointmentsReport {
  readonly #i18n = inject(I18n);
  protected readonly range = inject(ReportRange);
  protected readonly bySpecialtyChart = viewChild<BarChart>('bySpecialtyChart');
  protected readonly byStatusChart = viewChild<DonutChart>('byStatusChart');
  protected readonly bySpecialty = reportPoints('appointments-by-specialty');
  protected readonly byStatus = reportPoints('appointments-by-status');
  protected readonly rows = reportRows;
  protected readonly statusPoints = computed(() =>
    (this.byStatus.value() ?? []).map((p) => ({
      label: this.#i18n.t('status.' + p.label),
      value: p.value,
    })),
  );
  protected readonly statusColors = computed(() =>
    (this.byStatus.value() ?? []).map((p) => STATUS_COLORS[p.label] ?? 'var(--ink-3)'),
  );
}
