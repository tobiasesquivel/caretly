import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormField, email, form, required, submit } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { toProblem } from '../../../core/http/api-problem';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Autofocus } from '../../../core/motion/autofocus';
import { Toaster } from '../../../core/toast/toaster';
import { Button } from '../../../ui/button/button';
import { Field } from '../../../ui/field/field';
import { Icon } from '../../../ui/icon/icon';
import { AuthApi } from '../api/auth-api';

@Component({
  selector: 'app-forgot-page',
  template: `
    <div class="card appear p-6 shadow-raised sm:p-8">
      <span class="grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand"
        ><app-icon name="key" [size]="22"
      /></span>
      <h1 class="mt-5 text-[26px] font-semibold tracking-[-0.022em]">
        {{ 'auth.forgotTitle' | t }}
      </h1>
      <p class="mt-1.5 text-ink-2">{{ 'auth.forgotSubtitle' | t }}</p>
      <form class="mt-6" (submit)="onSubmit($event)" novalidate>
        <app-field [label]="'auth.email' | t" for="f-email" [control]="form.email">
          <input
            id="f-email"
            type="email"
            class="input"
            autocomplete="email"
            appAutofocus
            [formField]="form.email"
            [attr.aria-invalid]="form.email().touched() && form.email().invalid()"
          />
        </app-field>
        <button appButton type="submit" size="lg" [block]="true" [pending]="pending()">
          {{ 'auth.sendCode' | t }}
        </button>
      </form>
    </div>
    <p class="mt-5 text-center text-sm">
      <a routerLink="/ingresar" class="font-medium text-ink-2 hover:text-ink">{{
        'auth.backToLogin' | t
      }}</a>
    </p>
  `,
  imports: [Autofocus, Button, Field, FormField, Icon, RouterLink, TranslatePipe],
  host: { class: 'block w-full max-w-[420px]' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForgotPage {
  readonly #api = inject(AuthApi);
  readonly #router = inject(Router);
  readonly #toaster = inject(Toaster);
  readonly #i18n = inject(I18n);
  protected readonly model = signal({ email: '' });
  protected readonly form = form(this.model, (p) => {
    required(p.email, { message: 'validation.required' });
    email(p.email, { message: 'validation.email' });
  });
  protected readonly pending = signal(false);

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    await submit(this.form, async () => {
      this.pending.set(true);
      try {
        await firstValueFrom(this.#api.forgot(this.model().email.trim()));
        await this.#router.navigate(['/restablecer'], {
          queryParams: { email: this.model().email.trim() },
        });
      } catch (error) {
        const problem = toProblem(error);
        this.#toaster.error(this.#i18n.error(problem.code, problem.title));
      } finally {
        this.pending.set(false);
      }
    });
  }
}
