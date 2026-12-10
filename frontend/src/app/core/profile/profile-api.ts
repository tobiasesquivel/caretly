import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Profile, ProfileOffering } from './profile';

@Service()
export class ProfileApi {
  readonly #http = inject(HttpClient);

  me() {
    return this.#http.get<Profile>('/api/v1/people/me');
  }

  update(body: {
    firstName: string;
    lastName: string;
    phone: string | null;
    birthDate: string;
    insuranceId: string | null;
    insuranceNumber: string | null;
    bio: string | null;
    version: number;
  }) {
    return this.#http.put<Profile>('/api/v1/people/me', body);
  }

  image(slot: 'avatar' | 'second', file: File) {
    const data = new FormData();
    data.set('file', file);
    return this.#http.put<Profile>(`/api/v1/people/me/images/${slot}`, data);
  }

  offerings(items: { specialtyId: string | null; name?: string; minutes: number | null }[]) {
    return this.#http.put<ProfileOffering[]>('/api/v1/specialists/me/specialties', { items });
  }

  password(currentPassword: string, newPassword: string) {
    return this.#http.put<void>('/api/v1/auth/me/password', { currentPassword, newPassword });
  }

  user(id: string) {
    return this.#http.get<Profile>(`/api/v1/users/${id}`);
  }
}
