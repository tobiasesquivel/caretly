import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, input, model, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { TranslatePipe } from '../../core/i18n/translate-pipe';
import { Icon } from '../icon/icon';
import { CaptchaValue } from './captcha-value';

@Component({
  selector: 'app-captcha',
  template: `
    <div class="rounded-[14px] bg-sunken p-3.5">
      <div class="mb-2.5 flex items-center gap-2 text-[13px] font-medium text-ink-2">
        <app-icon name="shield" [size]="16" class="text-success" />
        {{ 'auth.captcha' | t }}
      </div>
      <div class="flex items-center gap-2.5">
        <label class="min-w-0 flex-1 text-[15px] font-medium" [attr.for]="id">
          @if (question(); as q) {
            <span class="appear inline-block">{{
              'auth.captchaQuestion' | t: { question: q }
            }}</span>
          } @else {
            <span class="skeleton inline-block h-5 w-36 align-middle"></span>
          }
        </label>
        <input
          [id]="id"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          maxlength="3"
          [value]="value().answer"
          (input)="onAnswer($event)"
          [attr.aria-invalid]="invalid() || null"
          class="input tabular h-10 w-20 bg-surface text-center font-semibold"
        />
        <button
          type="button"
          (click)="refresh()"
          class="pressable grid size-10 place-items-center rounded-control text-ink-2 hover:bg-surface hover:text-ink"
          [attr.aria-label]="'auth.captchaNew' | t"
        >
          <app-icon name="refresh" [size]="18" />
        </button>
      </div>
    </div>
  `,
  imports: [Icon, TranslatePipe],
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Captcha {
  readonly #http = inject(HttpClient);
  readonly value = model<CaptchaValue>({ token: '', answer: '' });
  readonly invalid = input(false);
  protected readonly question = signal<string | null>(null);
  protected readonly id = `captcha-${Math.random().toString(36).slice(2, 8)}`;

  constructor() {
    void this.refresh();
  }

  async refresh(): Promise<void> {
    this.question.set(null);
    try {
      const challenge = await firstValueFrom(
        this.#http.get<{ token: string; question: string }>('/api/v1/auth/captcha'),
      );
      this.question.set(challenge.question);
      this.value.set({ token: challenge.token, answer: '' });
    } catch {
      this.question.set('—');
    }
  }

  protected onAnswer(event: Event): void {
    this.value.update((v) => ({ ...v, answer: (event.target as HTMLInputElement).value.trim() }));
  }
}
