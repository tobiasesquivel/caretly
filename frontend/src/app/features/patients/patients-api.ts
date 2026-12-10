import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Page } from '../../core/http/page';
import { ClinicalRecord, PersonRef, SpecialtyRef } from '../appointments';

export interface PatientSummary {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  visits: number;
  lastVisitAt: string;
  recent: { appointmentId: string; startsAt: string; specialtyName: string }[];
}

export interface HistoryEntry {
  appointmentId: string;
  startsAt: string;
  specialty: SpecialtyRef;
  specialist: PersonRef;
  review: string | null;
  record: ClinicalRecord | null;
}

export interface ClinicalHistory {
  patient: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
    nationalId: string;
    birthDate: string;
    insurance: string | null;
    insuranceNumber: string | null;
  };
  entries: HistoryEntry[];
}

@Service()
export class PatientsApi {
  readonly #http = inject(HttpClient);

  list(q: string, cursor: string | null) {
    const params: Record<string, string> = { limit: '24' };
    if (q) params['q'] = q;
    if (cursor) params['cursor'] = cursor;
    return this.#http.get<Page<PatientSummary>>('/api/v1/patients', { params });
  }

  history(id: string | null) {
    return this.#http.get<ClinicalHistory>(
      id ? `/api/v1/patients/${id}/history` : '/api/v1/patients/me/history',
    );
  }
}
