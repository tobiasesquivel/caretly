import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { loader } from '../../../core/http/loader';
import { HttpClient } from '@angular/common/http';
import { Clinic } from '../../../core/clinic/clinic';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { BarChart } from '../../../ui/charts/bar-chart';
import { ChartPoint } from '../../../ui/charts/chart-point';
import { DatePoint } from '../../../ui/charts/date-point';
import { DonutChart } from '../../../ui/charts/donut-chart';
import { LineChart } from '../../../ui/charts/line-chart';
import { NumberRoll } from '../../../ui/number-roll/number-roll';
import { PageHeader } from '../../../ui/page-header/page-header';
import { SegmentOption } from '../../../ui/segmented/segment-option';
import { Segmented } from '../../../ui/segmented/segmented';
import { LoginsCard } from '../logins-card/logins-card';
import { ReportCard } from '../report-card/report-card';
import { Range, ReportsApi } from '../reports-api';
import { SurveyCard } from '../survey-card/survey-card';

type Preset = '7' | '30' | '90' | 'custom';

const STATUS_COLORS: Record<string, string> = {
  pending: 'var(--warning)',
  accepted: 'var(--brand)',
  completed: 'var(--success)',
  cancelled: 'var(--ink-3)',
  rejected: 'var(--danger)',
  noShow: 'var(--warning)',
};

@Component({
  selector: 'app-reports-page',
  templateUrl: './reports-page.html',
  imports: [
    BarChart,
    DonutChart,
    LineChart,
    LoginsCard,
    NumberRoll,
    PageHeader,
    ReportCard,
    Segmented,
    SurveyCard,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportsPage {
  readonly #api = inject(ReportsApi);
  readonly #http = inject(HttpClient);
  readonly #clinic = inject(Clinic);
  protected readonly i18n = inject(I18n);

  protected readonly byDayChart = viewChild<LineChart>('byDayChart');
  protected readonly bySpecialtyChart = viewChild<BarChart>('bySpecialtyChart');
  protected readonly byStatusChart = viewChild<DonutChart>('byStatusChart');
  protected readonly visitsChart = viewChild<LineChart>('visitsChart');
  protected readonly patientsChart = viewChild<BarChart>('patientsChart');
  protected readonly requestedChart = viewChild<BarChart>('requestedChart');
  protected readonly completedChart = viewChild<BarChart>('completedChart');
  protected readonly specialistsChart = viewChild<BarChart>('specialistsChart');
  protected readonly preset = signal<Preset>('30');
  protected readonly customFrom = signal(this.#daysAgo(29));
  protected readonly customTo = signal(this.#daysAgo(0));
  protected readonly presets = computed<SegmentOption<Preset>[]>(() => [
    { value: '7', label: this.i18n.t('reports.last7') },
    { value: '30', label: this.i18n.t('reports.last30') },
    { value: '90', label: this.i18n.t('reports.last90') },
    { value: 'custom', label: this.i18n.t('reports.custom') },
  ]);
  protected readonly range = computed<Range>(() => {
    const preset = this.preset();
    if (preset === 'custom') {
      const from = this.customFrom();
      const to = this.customTo();
      return from <= to ? { from, to } : { from: to, to: from };
    }
    return { from: this.#daysAgo(Number(preset) - 1), to: this.#daysAgo(0) };
  });

  protected readonly byDay = this.#days('appointments-by-day');
  protected readonly visits = this.#days('visits');
  protected readonly bySpecialty = this.#points('appointments-by-specialty');
  protected readonly byStatus = this.#points('appointments-by-status');
  protected readonly requested = this.#points('requested-by-specialist');
  protected readonly completed = this.#points('completed-by-specialist');
  protected readonly patients = this.#points('patients-by-specialty');
  protected readonly specialists = loader({
    stream: () => this.#http.get<ChartPoint[]>('/api/v1/reports/specialists-by-specialty'),
  });
  protected readonly survey = loader({
    params: () => this.range(),
    stream: ({ params }) => this.#api.survey(params),
  });

  protected readonly statusPoints = computed(() =>
    (this.byStatus.value() ?? []).map((p) => ({
      label: this.i18n.t('status.' + p.label),
      value: p.value,
    })),
  );
  protected readonly statusColors = computed(() =>
    (this.byStatus.value() ?? []).map((p) => STATUS_COLORS[p.label] ?? 'var(--ink-3)'),
  );
  protected readonly totalAppointments = computed(() => this.#sum(this.byDay.value()));
  protected readonly totalVisits = computed(() => this.#sum(this.visits.value()));
  protected readonly cancelRate = computed(() => {
    const points = this.byStatus.value() ?? [];
    const total = points.reduce((s, p) => s + p.value, 0);
    const cancelled = points
      .filter((p) => p.label === 'cancelled' || p.label === 'rejected')
      .reduce((s, p) => s + p.value, 0);
    return total ? Math.round((cancelled / total) * 100) : 0;
  });

  protected rows(points: ChartPoint[] | DatePoint[] | undefined): [string, string][] {
    return (points ?? []).map((p) => ['label' in p ? p.label : p.date, String(p.value)]);
  }

  #points(kind: string) {
    return loader({
      params: () => this.range(),
      stream: ({ params }) => this.#api.points(kind, params),
    });
  }

  #days(kind: string) {
    return loader({
      params: () => this.range(),
      stream: ({ params }) => this.#api.days(kind, params),
    });
  }

  #sum(points: DatePoint[] | undefined): number {
    return (points ?? []).reduce((s, p) => s + p.value, 0);
  }

  #daysAgo(days: number): string {
    const now = new Date(Date.now() - days * 86_400_000);
    return new Intl.DateTimeFormat('en-CA', { timeZone: this.#clinic.timeZone() }).format(now);
  }
}
