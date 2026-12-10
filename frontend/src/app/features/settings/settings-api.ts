import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Insurance } from '../../core/catalog/insurance';
import { Specialty } from '../../core/catalog/specialty';
import { ClinicSettings } from '../../core/clinic/clinic-settings';
import { idempotent } from '../../core/http/idempotency';
import { RecordField } from '../appointments';

@Service()
export class SettingsApi {
  readonly #http = inject(HttpClient);

  clinic() {
    return this.#http.get<ClinicSettings>('/api/v1/clinic');
  }

  saveClinic(settings: Omit<ClinicSettings, 'logoUrl' | 'demoEnabled'>) {
    return this.#http.put<ClinicSettings>('/api/v1/clinic', settings);
  }

  uploadLogo(file: File) {
    const data = new FormData();
    data.set('file', file);
    return this.#http.put<ClinicSettings>('/api/v1/clinic/logo', data);
  }

  removeLogo() {
    return this.#http.delete<ClinicSettings>('/api/v1/clinic/logo');
  }

  createSpecialty(body: Pick<Specialty, 'name' | 'description' | 'icon' | 'defaultMinutes'>) {
    return this.#http.post<Specialty>('/api/v1/specialties', body, idempotent());
  }

  updateSpecialty(s: Specialty) {
    return this.#http.put<Specialty>(`/api/v1/specialties/${s.id}`, s);
  }

  createInsurance(name: string) {
    return this.#http.post<Insurance>('/api/v1/insurances', { name }, idempotent());
  }

  updateInsurance(i: Insurance) {
    return this.#http.put<Insurance>(`/api/v1/insurances/${i.id}`, i);
  }

  createField(body: Pick<RecordField, 'label' | 'kind' | 'min' | 'max' | 'unit'>) {
    return this.#http.post<RecordField>('/api/v1/record-fields', body, idempotent());
  }

  updateField(f: RecordField) {
    return this.#http.put<RecordField>(`/api/v1/record-fields/${f.id}`, f);
  }
}
