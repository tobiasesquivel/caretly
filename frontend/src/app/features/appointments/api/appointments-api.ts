import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { idempotent } from '../../../core/http/idempotency';
import { Page } from '../../../core/http/page';
import {
  Appointment,
  AppointmentSummary,
  AppointmentsQuery,
  CompleteBody,
  RecordField,
  Survey,
} from './appointment';

const base = '/api/v1/appointments';

@Service()
export class AppointmentsApi {
  readonly #http = inject(HttpClient);

  list(query: AppointmentsQuery) {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return this.#http.get<Page<Appointment>>(base, { params });
  }

  summary() {
    return this.#http.get<AppointmentSummary>(`${base}/summary`);
  }

  get(id: string) {
    return this.#http.get<Appointment>(`${base}/${id}`);
  }

  accept(a: Appointment) {
    return this.#http.post<Appointment>(`${base}/${a.id}/accept`, { version: a.version });
  }

  reject(a: Appointment, reason: string) {
    return this.#http.post<Appointment>(`${base}/${a.id}/reject`, { reason, version: a.version });
  }

  cancel(a: Appointment, reason: string) {
    return this.#http.post<Appointment>(`${base}/${a.id}/cancel`, { reason, version: a.version });
  }

  complete(a: Appointment, body: Omit<CompleteBody, 'version'>) {
    return this.#http.post<Appointment>(`${base}/${a.id}/complete`, {
      ...body,
      version: a.version,
    });
  }

  confirm(a: Appointment) {
    return this.#http.post<Appointment>(`${base}/${a.id}/confirm`, { version: a.version });
  }

  checkIn(a: Appointment) {
    return this.#http.post<Appointment>(`${base}/${a.id}/check-in`, { version: a.version });
  }

  noShow(a: Appointment) {
    return this.#http.post<Appointment>(`${base}/${a.id}/no-show`, { version: a.version });
  }

  rate(a: Appointment, stars: number, comment: string | null) {
    return this.#http.post<Appointment>(`${base}/${a.id}/rating`, {
      stars,
      comment,
      version: a.version,
    });
  }

  survey(a: Appointment, survey: Omit<Survey, 'at'>) {
    return this.#http.post<Appointment>(`${base}/${a.id}/survey`, { survey, version: a.version });
  }

  book(body: {
    specialistId: string;
    specialtyId: string;
    startsAt: string;
    patientId?: string | null;
    captcha?: { token: string; answer: string } | null;
  }) {
    return this.#http.post<Appointment>(base, body, idempotent());
  }

  recordFields(includeInactive = false) {
    return this.#http.get<RecordField[]>('/api/v1/record-fields', {
      params: includeInactive ? { includeInactive } : {},
    });
  }
}
