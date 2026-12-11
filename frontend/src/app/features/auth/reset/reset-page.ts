import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormField, form, required, submit, validate } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { toProblem } from '../../../core/http/api-problem';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Toaster } from '../../../core/toast/toaster';
import { Button } from '../../../ui/button/button';
import { Field } from '../../../ui/field/field';
import { Icon } from '../../../ui/icon/icon';
import { OtpInput } from '../../../ui/otp-input/otp-input';
import { AuthApi } from '../api/auth-api';

@Component({
  selector: 'app-reset-page',
  template: `
    <div class="card appear p-6 shadow-raised sm:p-8">
      <h1 class="text-[26px] font-semibold tracking-[-0.022em]">{{ 'auth.resetTitle' | t }}</h1>
      <p class="mt-1.5 text-ink-2">{{ 'auth.resetSubtitle' | t: { email: email() ?? '' } }}</p>
      <form class="mt-7" (submit)="onSubmit($event)" novalidate>
        <p class="mb-3 text-[13px] font-medium text-ink-2">{{ 'auth.verifyCode' | t }}</p>
        <app-otp-input [(value)]="code" [label]="'auth.verifyCode' | t" [invalid]="!!error()" />
        <app-field
          [label]="'auth.newPassword' | t"
          for="reset-password"
          [hint]="'auth.passwordHint' | t"
          [control]="form.password"
          class="mt-6"
        >
          <input
            id="reset-password"
            type="password"
            class="input"
            autocomplete="new-password"
            [formField]="form.password"
            [attr.aria-invalid]="form.password().touched() && form.password().invalid()"
          />
        </app-field>
        @if (error(); as message) {
          <p
            class="appear mb-4 flex items-start gap-2 rounded-xl bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
            animate.leave="banner-leave"
            role="alert"
          >
            <app-icon name="alert" [size]="18" class="mt-px" />{{ message }}
          </p>
        }
        <button
          appButton
          type="submit"
          size="lg"
          [block]="true"
          [pending]="pending()"
          [disabled]="code().length < 6"
        >
          {{ 'common.save' | t }}
        </button>
      </form>
    </div>
    <p class="mt-5 text-center text-sm">
      <a routerLink="/ingresar" class="font-medium text-ink-2 hover:text-ink">{{
        'auth.backToLogin' | t
      }}</a>
    </p>
  `,
  imports: [Button, Field, FormField, Icon, OtpInput, RouterLink, TranslatePipe],
  host: { class: 'block w-full max-w-[440px]' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResetPage {
  readonly #api = inject(AuthApi);
  readonly #router = inject(Router);
  readonly #toaster = inject(Toaster);
  readonly #i18n = inject(I18n);
  readonly email = input<string>();
  protected readonly code = signal('');
  protected readonly model = signal({ password: '' });
  protected readonly form = form(this.model, (p) => {
    required(p.password, { message: 'validation.required' });
    validate(p.password, ({ value }) =>
      /^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(value())
        ? undefined
        : { kind: 'password', message: 'validation.password' },
    );
  });
  protected readonly pending = signal(false);
  protected readonly error = signal<string | null>(null);

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    await submit(this.form, async () => {
      this.pending.set(true);
      this.error.set(null);
      try {
        await firstValueFrom(
          this.#api.reset(this.email() ?? '', this.code(), this.model().password),
        );
        this.#toaster.success(this.#i18n.t('auth.resetDone'));
        await this.#router.navigateByUrl('/ingresar');
      } catch (error) {
        const problem = toProblem(error);
        this.error.set(this.#i18n.error(problem.code, problem.title));
      } finally {
        this.pending.set(false);
      }
    });
  }
}
