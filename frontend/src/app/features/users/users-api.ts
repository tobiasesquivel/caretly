import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { idempotent } from '../../core/http/idempotency';
import { Page } from '../../core/http/page';
import { AccountStatus, Role } from '../../core/session/me';

export interface UserRow {
  id: string;
  role: Role;
  status: AccountStatus;
  fullName: string;
  email: string;
  nationalId: string;
  avatarUrl: string | null;
  createdAt: string;
  lastLoginAt: string | null;
  specialties: string[];
  insurance: string | null;
}

export interface UsersQuery {
  role: string;
  status: string;
  q: string;
}

@Service()
export class UsersApi {
  readonly #http = inject(HttpClient);

  list(query: UsersQuery, cursor: string | null) {
    return this.#http.get<Page<UserRow>>('/api/v1/users', { params: this.#params(query, cursor) });
  }

  export(query: UsersQuery) {
    return this.#http.get('/api/v1/users', {
      params: this.#params(query, null).set('format', 'xlsx'),
      responseType: 'blob',
    });
  }

  setStatus(id: string, status: 'active' | 'disabled') {
    return this.#http.put<UserRow>(`/api/v1/users/${id}/status`, { status });
  }

  create(form: FormData) {
    return this.#http.post<UserRow>('/api/v1/users', form, idempotent());
  }

  #params(query: UsersQuery, cursor: string | null): HttpParams {
    let params = new HttpParams().set('limit', 25);
    if (query.role !== 'all') params = params.set('role', query.role);
    if (query.status !== 'all') params = params.set('status', query.status);
    if (query.q) params = params.set('q', query.q);
    if (cursor) params = params.set('cursor', cursor);
    return params;
  }
}
