import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Button } from '../../../ui/button/button';
import { Icon } from '../../../ui/icon/icon';
import { SegmentOption } from '../../../ui/segmented/segment-option';
import { Segmented } from '../../../ui/segmented/segmented';
import { Stars } from '../../../ui/stars/stars';
import { Punctuality, Survey } from '../api/appointment';

@Component({
  selector: 'app-survey-form',
  template: `
    <div class="appear space-y-6">
      <section>
        <p class="mb-2.5 text-[15px] font-medium">{{ 'appointments.surveyOverall' | t }}</p>
        <app-stars [(value)]="overall" [size]="32" />
      </section>
      <section>
        <p class="mb-2.5 text-[15px] font-medium">{{ 'appointments.surveyPunctuality' | t }}</p>
        <app-segmented [options]="punctualityOptions()" [(value)]="punctuality" [stretch]="true" />
      </section>
      <section>
        <p class="mb-2.5 text-[15px] font-medium">{{ 'appointments.surveyHighlights' | t }}</p>
        <div class="flex flex-wrap gap-2">
          @for (option of highlightOptions; track option) {
            <button
              type="button"
              (click)="toggle(option)"
              [attr.aria-pressed]="highlights().includes(option)"
              class="pressable inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium ring-1 transition-colors"
              [class.bg-brand]="highlights().includes(option)"
              [class.text-brand-ink]="highlights().includes(option)"
              [class.ring-transparent]="highlights().includes(option)"
              [class.ring-line-strong]="!highlights().includes(option)"
            >
              @if (highlights().includes(option)) {
                <app-icon name="check" [size]="15" class="pop" />
              }
              {{ 'highlights.' + option | t }}
            </button>
          }
        </div>
      </section>
      <section>
        <div class="mb-2.5 flex items-baseline justify-between gap-3">
          <p class="text-[15px] font-medium">{{ 'appointments.surveyRecommend' | t }}</p>
          <span class="tabular text-2xl font-semibold text-brand">{{ recommend() }}</span>
        </div>
        <input
          type="range"
          min="0"
          max="10"
          step="1"
          [value]="recommend()"
          (input)="recommend.set(+$any($event.target).value)"
          class="w-full accent-[var(--brand)]"
          [attr.aria-label]="'appointments.surveyRecommend' | t"
        />
        <div class="tabular mt-1 flex justify-between text-[11px] text-ink-3">
          <span>0</span><span>5</span><span>10</span>
        </div>
      </section>
      <section>
        <p class="mb-2.5 text-[15px] font-medium">{{ 'appointments.surveyComment' | t }}</p>
        <textarea
          class="input"
          rows="3"
          maxlength="500"
          [value]="comment()"
          (input)="comment.set($any($event.target).value)"
          [attr.aria-label]="'appointments.surveyComment' | t"
        ></textarea>
      </section>
      <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button appButton type="button" variant="secondary" (click)="back.emit()">
          {{ 'common.back' | t }}
        </button>
        <button
          appButton
          type="button"
          [disabled]="overall() === 0"
          [pending]="pending()"
          (click)="send()"
        >
          {{ 'appointments.send' | t }}
        </button>
      </div>
    </div>
  `,
  imports: [Button, Icon, Segmented, Stars, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SurveyForm {
  readonly #i18n = inject(I18n);
  readonly pending = input(false);
  readonly confirmed = output<Omit<Survey, 'at'>>();
  readonly back = output<void>();

  protected readonly highlightOptions = [
    'kindness',
    'clarity',
    'cleanliness',
    'facilities',
    'punctuality',
  ];
  protected readonly overall = signal(0);
  protected readonly punctuality = signal<Punctuality>('onTime');
  protected readonly highlights = signal<string[]>([]);
  protected readonly recommend = signal(8);
  protected readonly comment = signal('');
  protected readonly punctualityOptions = computed<SegmentOption<Punctuality>[]>(() => [
    { value: 'early', label: this.#i18n.t('punctuality.early') },
    { value: 'onTime', label: this.#i18n.t('punctuality.onTime') },
    { value: 'late', label: this.#i18n.t('punctuality.late') },
  ]);

  protected toggle(option: string): void {
    this.highlights.update((list) =>
      list.includes(option) ? list.filter((h) => h !== option) : [...list, option],
    );
  }

  protected send(): void {
    this.confirmed.emit({
      overall: this.overall(),
      punctuality: this.punctuality(),
      highlights: this.highlights(),
      recommendScore: this.recommend(),
      comment: this.comment().trim() || null,
    });
  }
}
