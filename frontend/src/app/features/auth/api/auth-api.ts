import { HttpClient, HttpContext } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { SKIP_SESSION } from '../../../core/http/skip-session';
import { Me } from '../../../core/session/me';
import { DemoAccount } from './demo-account';
import { RegistrationResponse } from './registration-response';

const anonymous = { context: new HttpContext().set(SKIP_SESSION, true) };

@Service()
export class AuthApi {
  readonly #http = inject(HttpClient);

  login(email: string, password: string) {
    return this.#http.post<Me>('/api/v1/auth/login', { email, password }, anonymous);
  }

  register(form: FormData) {
    return this.#http.post<RegistrationResponse>('/api/v1/auth/register', form, anonymous);
  }

  confirm(email: string, code: string) {
    return this.#http.post<RegistrationResponse>(
      '/api/v1/auth/verification/confirm',
      { email, code },
      anonymous,
    );
  }

  resend(email: string) {
    return this.#http.post<void>('/api/v1/auth/verification/resend', { email }, anonymous);
  }

  forgot(email: string) {
    return this.#http.post<void>('/api/v1/auth/password/forgot', { email }, anonymous);
  }

  reset(email: string, code: string, newPassword: string) {
    return this.#http.post<void>(
      '/api/v1/auth/password/reset',
      { email, code, newPassword },
      anonymous,
    );
  }

  demoAccounts() {
    return this.#http.get<DemoAccount[]>('/api/v1/auth/demo-accounts', anonymous);
  }
}
