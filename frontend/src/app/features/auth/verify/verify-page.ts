import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Haptics } from '../../../core/haptics/haptics';
import { toProblem } from '../../../core/http/api-problem';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Session } from '../../../core/session/session';
import { Toaster } from '../../../core/toast/toaster';
import { Button } from '../../../ui/button/button';
import { Icon } from '../../../ui/icon/icon';
import { OtpInput } from '../../../ui/otp-input/otp-input';
import { AuthApi } from '../api/auth-api';

const COOLDOWN = 30;

@Component({
  selector: 'app-verify-page',
  template: `
    <div class="card appear p-6 text-center shadow-raised sm:p-9">
      <span class="inline-flex text-brand">
        <app-icon name="mail" [size]="26" />
      </span>
      <h1 class="mt-5 text-[26px] font-semibold tracking-[-0.022em]">
        {{ 'auth.verifyTitle' | t }}
      </h1>
      <p class="mx-auto mt-2 max-w-sm text-ink-2">
        {{ 'auth.verifySubtitle' | t: { email: email() ?? '' } }}
      </p>

      <div
        class="mt-8"
        [style.animation]="shake() ? 'shake 420ms var(--ease-out-soft)' : null"
        (animationend)="shake.set(false)"
      >
        <app-otp-input
          [(value)]="code"
          (completed)="confirm()"
          [invalid]="!!error()"
          [label]="'auth.verifyCode' | t"
        />
      </div>
      <p class="mt-3 min-h-5 text-sm text-danger" aria-live="polite">{{ error() }}</p>

      <button
        appButton
        type="button"
        size="lg"
        [block]="true"
        class="mt-3"
        [pending]="pending()"
        [disabled]="code().length < 6"
        (click)="confirm()"
      >
        {{ 'auth.verify' | t }}
      </button>

      <button
        type="button"
        class="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-brand transition-opacity disabled:text-ink-3"
        [disabled]="cooldown() > 0 || resending()"
        (click)="resend()"
      >
        @if (cooldown() > 0) {
          <span class="tabular">{{ 'auth.resendIn' | t: { seconds: cooldown() } }}</span>
        } @else {
          <app-icon name="refresh" [size]="16" />{{ 'auth.resend' | t }}
        }
      </button>
    </div>
    <p class="mt-5 text-center text-sm">
      <a routerLink="/ingresar" class="font-medium text-ink-2 hover:text-ink">{{
        'auth.backToLogin' | t
      }}</a>
    </p>
  `,
  imports: [Button, Icon, OtpInput, RouterLink, TranslatePipe],
  host: { class: 'block w-full max-w-[440px]' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VerifyPage {
  readonly #api = inject(AuthApi);
  readonly #router = inject(Router);
  readonly #session = inject(Session);
  readonly #i18n = inject(I18n);
  readonly #toaster = inject(Toaster);
  readonly #haptics = inject(Haptics);
  readonly email = input<string>();

  protected readonly code = signal('');
  protected readonly pending = signal(false);
  protected readonly resending = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly shake = signal(false);
  protected readonly cooldown = signal(COOLDOWN);
  #timer = setInterval(() => this.cooldown.update((s) => Math.max(0, s - 1)), 1000);

  constructor() {
    inject(DestroyRef).onDestroy(() => clearInterval(this.#timer));
  }

  protected async confirm(): Promise<void> {
    const email = this.email();
    if (!email || this.code().length < 6 || this.pending()) {
      return;
    }
    this.pending.set(true);
    this.error.set(null);
    try {
      const result = await firstValueFrom(this.#api.confirm(email, this.code()));
      this.#haptics.play('codeAccepted');
      if (result.status === 'active' && result.me) {
        this.#session.signIn(result.me);
        await this.#router.navigateByUrl('/app');
      } else {
        await this.#router.navigateByUrl('/cuenta-en-revision');
      }
    } catch (error) {
      const problem = toProblem(error);
      this.error.set(this.#i18n.error(problem.code, problem.title));
      this.shake.set(true);
      this.#haptics.play('codeRejected');
      this.code.set('');
    } finally {
      this.pending.set(false);
    }
  }

  protected async resend(): Promise<void> {
    const email = this.email();
    if (!email) {
      return;
    }
    this.resending.set(true);
    try {
      await firstValueFrom(this.#api.resend(email));
      this.#toaster.success(this.#i18n.t('auth.resent'));
      this.cooldown.set(COOLDOWN);
    } catch (error) {
      const problem = toProblem(error);
      this.#toaster.error(this.#i18n.error(problem.code, problem.title));
    } finally {
      this.resending.set(false);
    }
  }
}
