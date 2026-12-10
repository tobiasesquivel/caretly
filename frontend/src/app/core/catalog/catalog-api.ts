import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Insurance } from './insurance';
import { Specialty } from './specialty';

@Service()
export class CatalogApi {
  readonly #http = inject(HttpClient);

  specialties(includeInactive = false) {
    return this.#http.get<Specialty[]>('/api/v1/specialties', {
      params: includeInactive ? { includeInactive } : {},
    });
  }

  insurances(includeInactive = false) {
    return this.#http.get<Insurance[]>('/api/v1/insurances', {
      params: includeInactive ? { includeInactive } : {},
    });
  }
}
