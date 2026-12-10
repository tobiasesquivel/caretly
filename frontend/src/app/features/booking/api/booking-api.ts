import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { Page } from '../../../core/http/page';
import { PatientOption, Slots, SpecialistCard } from './booking-models';

@Service()
export class BookingApi {
  readonly #http = inject(HttpClient);

  specialists(specialtyId: string) {
    return this.#http.get<SpecialistCard[]>('/api/v1/specialists', { params: { specialtyId } });
  }

  slots(specialistId: string, specialtyId: string) {
    return this.#http.get<Slots>(`/api/v1/specialists/${specialistId}/slots`, {
      params: { specialtyId },
    });
  }

  patients(q: string) {
    return this.#http
      .get<Page<PatientOption>>('/api/v1/users', {
        params: { role: 'patient', status: 'active', q, limit: 8 },
      })
      .pipe(map((page) => page.items));
  }
}
