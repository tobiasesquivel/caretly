import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Page } from '../../core/http/page';
import { ChartPoint } from '../../ui/charts/chart-point';
import { DatePoint } from '../../ui/charts/date-point';

export interface Range {
  from: string;
  to: string;
}

export interface SurveyReport {
  responses: number;
  averageOverall: number;
  averageRecommend: number;
  overall: ChartPoint[];
  punctuality: ChartPoint[];
  highlights: ChartPoint[];
  comments: { at: string; comment: string; specialistName: string; overall: number }[];
}

export interface LoginEvent {
  id: string;
  occurredAt: string;
  email: string;
  fullName: string | null;
  role: string | null;
  succeeded: boolean;
  failureCode: string | null;
  ipAddress: string | null;
  userAgent: string | null;
}

@Service()
export class ReportsApi {
  readonly #http = inject(HttpClient);

  points(kind: string, range: Range) {
    return this.#http.get<ChartPoint[]>(`/api/v1/reports/${kind}`, { params: { ...range } });
  }

  days(kind: string, range: Range) {
    return this.#http.get<DatePoint[]>(`/api/v1/reports/${kind}`, { params: { ...range } });
  }

  survey(range: Range) {
    return this.#http.get<SurveyReport>('/api/v1/reports/survey', { params: { ...range } });
  }

  logins(range: Range, cursor: string | null) {
    return this.#http.get<Page<LoginEvent>>('/api/v1/reports/logins', {
      params: { ...range, limit: 12, ...(cursor ? { cursor } : {}) },
    });
  }

  excel(path: string, range: Range | null) {
    return this.#http.get(`/api/v1/${path}`, {
      params: { ...(range ?? {}), format: 'xlsx' },
      responseType: 'blob',
    });
  }
}
