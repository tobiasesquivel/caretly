import { inject } from '@angular/core';
import { Loader, loader } from '../../../core/http/loader';
import { ChartPoint } from '../../../ui/charts/chart-point';
import { DatePoint } from '../../../ui/charts/date-point';
import { ReportsApi } from '../reports-api';
import { ReportRange } from './report-range';

export function reportPoints(kind: string): Loader<ChartPoint[]> {
  const api = inject(ReportsApi);
  const range = inject(ReportRange);
  return loader({
    params: () => range.range(),
    stream: ({ params }) => api.points(kind, params),
    keepPrevious: true,
  });
}

export function reportDays(kind: string): Loader<DatePoint[]> {
  const api = inject(ReportsApi);
  const range = inject(ReportRange);
  return loader({
    params: () => range.range(),
    stream: ({ params }) => api.days(kind, params),
    keepPrevious: true,
  });
}

export function reportRows(points: ChartPoint[] | DatePoint[] | undefined): [string, string][] {
  return (points ?? []).map((p) => ['label' in p ? p.label : p.date, String(p.value)]);
}

export function sumPoints(points: DatePoint[] | undefined): number {
  return (points ?? []).reduce((s, p) => s + p.value, 0);
}
