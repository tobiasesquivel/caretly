import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormField, email, form, required, submit } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Clinic } from '../../../core/clinic/clinic';
import { toProblem } from '../../../core/http/api-problem';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Autofocus } from '../../../core/motion/autofocus';
import { Session } from '../../../core/session/session';
import { Avatar } from '../../../ui/avatar/avatar';
import { Button } from '../../../ui/button/button';
import { Field } from '../../../ui/field/field';
import { Icon } from '../../../ui/icon/icon';
import { Spinner } from '../../../ui/spinner/spinner';
import { AuthApi } from '../api/auth-api';
import { DemoAccount } from '../api/demo-account';

@Component({
  selector: 'app-login-page',
  templateUrl: './login-page.html',
  imports: [Autofocus, Avatar, Button, Field, FormField, Icon, RouterLink, Spinner, TranslatePipe],
  host: { class: 'block w-full max-w-[420px]' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPage {
  readonly #api = inject(AuthApi);
  readonly #router = inject(Router);
  readonly #i18n = inject(I18n);
  protected readonly session = inject(Session);
  protected readonly clinic = inject(Clinic);
  readonly volver = input<string>();

  protected readonly model = signal({ email: '', password: '' });
  protected readonly form = form(this.model, (p) => {
    required(p.email, { message: 'validation.required' });
    email(p.email, { message: 'validation.email' });
    required(p.password, { message: 'validation.required' });
  });
  protected readonly showPassword = signal(false);
  protected readonly pending = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly shake = signal(0);
  protected readonly quickPending = signal<string | null>(null);

  protected readonly demo = rxResource({
    stream: () => this.#api.demoAccounts().pipe(catchError(() => of([] as DemoAccount[]))),
  });

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    await submit(this.form, async () => {
      await this.#signIn(this.model().email, this.model().password);
    });
  }

  protected async quick(account: DemoAccount): Promise<void> {
    if (this.quickPending()) {
      return;
    }
    this.quickPending.set(account.email);
    this.model.set({ email: account.email, password: account.password });
    await this.#signIn(account.email, account.password);
    this.quickPending.set(null);
  }

  async #signIn(emailValue: string, password: string): Promise<void> {
    this.pending.set(true);
    this.error.set(null);
    try {
      const me = await firstValueFrom(this.#api.login(emailValue.trim(), password));
      this.session.signIn(me);
      const back = this.volver();
      await this.#router.navigateByUrl(back && back.startsWith('/app') ? back : '/app');
    } catch (error) {
      const problem = toProblem(error);
      if (problem.code === 'Auth.EmailNotVerified') {
        await this.#router.navigate(['/verificar'], { queryParams: { email: emailValue.trim() } });
        return;
      }
      this.error.set(this.#i18n.error(problem.code, problem.title));
      this.shake.update((n) => n + 1);
    } finally {
      this.pending.set(false);
    }
  }
}
