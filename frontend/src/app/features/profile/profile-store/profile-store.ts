import { Service, effect, inject, signal, untracked } from '@angular/core';
import { Profile } from '../../../core/profile/profile';
import { ProfileApi } from '../../../core/profile/profile-api';
import { toProblem } from '../../../core/http/api-problem';
import { loader } from '../../../core/http/loader';
import { I18n } from '../../../core/i18n/i18n';
import { Toaster } from '../../../core/toast/toaster';

@Service({ autoProvided: false })
export class ProfileStore {
  readonly #toaster = inject(Toaster);
  readonly #i18n = inject(I18n);
  readonly #api = inject(ProfileApi);
  readonly #remote = loader({ stream: () => this.#api.me() });
  readonly #profile = signal<Profile | null>(null);
  readonly profile = this.#profile.asReadonly();

  constructor() {
    effect(() => {
      const value = this.#remote.value();
      if (value && untracked(this.#profile) === null) {
        this.#profile.set(value);
      }
    });
  }

  set(profile: Profile): void {
    this.#profile.set(profile);
  }

  saved(): void {
    this.#toaster.success(this.#i18n.t('common.saved'));
  }

  fail(error: unknown): void {
    const problem = toProblem(error);
    this.#toaster.error(this.#i18n.error(problem.code, problem.title));
  }
}
