import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormField, form, required, submit, validate } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { toProblem } from '../../../core/http/api-problem';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { ProfileApi } from '../../../core/profile/profile-api';
import { Toaster } from '../../../core/toast/toaster';
import { Button } from '../../../ui/button/button';
import { Field } from '../../../ui/field/field';
import { Icon } from '../../../ui/icon/icon';

@Component({
  selector: 'app-profile-security',
  templateUrl: './profile-security.html',
  imports: [Button, Field, FormField, Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileSecurity {
  readonly #api = inject(ProfileApi);
  readonly #toaster = inject(Toaster);
  readonly #i18n = inject(I18n);
  protected readonly model = signal({ current: '', next: '' });
  protected readonly form = form(this.model, (p) => {
    required(p.current, { message: 'validation.required' });
    validate(p.next, ({ value }) =>
      /^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(value())
        ? undefined
        : { kind: 'password', message: 'validation.password' },
    );
  });
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    await submit(this.form, async () => {
      this.saving.set(true);
      this.error.set(null);
      try {
        await firstValueFrom(this.#api.password(this.model().current, this.model().next));
        this.model.set({ current: '', next: '' });
        this.form().reset();
        this.#toaster.success(this.#i18n.t('profile.passwordChanged'));
      } catch (error) {
        const problem = toProblem(error);
        this.error.set(this.#i18n.error(problem.code, problem.title));
      } finally {
        this.saving.set(false);
      }
    });
  }
}
