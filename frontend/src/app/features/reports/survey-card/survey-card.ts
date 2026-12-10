import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { LocalDatePipe } from '../../../core/format/local-date-pipe';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { BarChart } from '../../../ui/charts/bar-chart';
import { DonutChart } from '../../../ui/charts/donut-chart';
import { NumberRoll } from '../../../ui/number-roll/number-roll';
import { Stars } from '../../../ui/stars/stars';
import { SurveyReport } from '../reports-api';

@Component({
  selector: 'app-survey-card',
  template: `
    @if (report(); as r) {
      <div class="grid grid-cols-3 gap-2">
        <div class="rounded-2xl bg-sunken p-3.5">
          <p class="text-[12px] text-ink-2">
            {{ 'reports.responses' | t: { count: r.responses } }}
          </p>
          <p class="mt-1 text-[26px] font-semibold tracking-tight">
            <app-number-roll [value]="r.responses" [locale]="i18n.locale()" />
          </p>
        </div>
        <div class="rounded-2xl bg-sunken p-3.5">
          <p class="text-[12px] text-ink-2">{{ 'reports.averageOverall' | t }}</p>
          <p class="mt-1 text-[26px] font-semibold tracking-tight">
            <app-number-roll [value]="r.averageOverall" [decimals]="1" [locale]="i18n.locale()" />
          </p>
          <app-stars [value]="round(r.averageOverall)" [readonly]="true" [size]="13" />
        </div>
        <div class="rounded-2xl bg-sunken p-3.5">
          <p class="text-[12px] text-ink-2">{{ 'reports.averageRecommend' | t }}</p>
          <p class="mt-1 text-[26px] font-semibold tracking-tight">
            <app-number-roll
              [value]="r.averageRecommend"
              [decimals]="1"
              [locale]="i18n.locale()"
            /><span class="text-[15px] text-ink-3">/10</span>
          </p>
        </div>
      </div>
      <div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <app-donut-chart #donut [points]="overall()" [caption]="'reports.averageOverall' | t" />
        <div class="space-y-6">
          <app-bar-chart [points]="punctuality()" color="var(--sky)" />
          <app-bar-chart [points]="highlights()" color="var(--success)" />
        </div>
      </div>
      @if (r.comments.length) {
        <h3 class="eyebrow mt-6 mb-2">{{ 'reports.recentComments' | t }}</h3>
        <ul class="grid grid-cols-1 gap-2 sm:grid-cols-2">
          @for (c of r.comments.slice(0, 6); track c.at) {
            <li class="rounded-2xl bg-sunken p-3.5 text-[14px]">
              <app-stars [value]="c.overall" [readonly]="true" [size]="13" />
              <p class="mt-1">“{{ c.comment }}”</p>
              <p class="mt-1 text-[12px] text-ink-3">
                {{ c.specialistName }} · {{ c.at | localDate: 'date' }}
              </p>
            </li>
          }
        </ul>
      }
    }
  `,
  imports: [BarChart, DonutChart, LocalDatePipe, NumberRoll, Stars, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SurveyCard {
  protected readonly i18n = inject(I18n);
  readonly report = input<SurveyReport | undefined>();
  protected readonly overall = computed(() =>
    [...(this.report()?.overall ?? [])]
      .reverse()
      .map((p) => ({ label: '★'.repeat(Number(p.label)), value: p.value })),
  );
  protected readonly punctuality = computed(() =>
    (this.report()?.punctuality ?? []).map((p) => ({
      label: this.i18n.t('punctuality.' + p.label),
      value: p.value,
    })),
  );
  protected readonly highlights = computed(() =>
    (this.report()?.highlights ?? []).map((p) => ({
      label: this.i18n.t('highlights.' + p.label),
      value: p.value,
    })),
  );

  protected round(value: number): number {
    return Math.round(value);
  }
}
