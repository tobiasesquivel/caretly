import { Service, computed, inject, signal } from '@angular/core';
import { Clinic } from '../../../core/clinic/clinic';
import { I18n } from '../../../core/i18n/i18n';
import { SegmentOption } from '../../../ui/segmented/segment-option';
import { Range } from '../reports-api';

export type RangePreset = '7' | '30' | '90' | 'custom';

@Service({ autoProvided: false })
export class ReportRange {
  readonly #clinic = inject(Clinic);
  readonly #i18n = inject(I18n);

  readonly preset = signal<RangePreset>('30');
  readonly customFrom = signal(this.#daysAgo(29));
  readonly customTo = signal(this.#daysAgo(0));
  readonly presets = computed<SegmentOption<RangePreset>[]>(() => [
    { value: '7', label: this.#i18n.t('reports.last7') },
    { value: '30', label: this.#i18n.t('reports.last30') },
    { value: '90', label: this.#i18n.t('reports.last90') },
    { value: 'custom', label: this.#i18n.t('reports.custom') },
  ]);
  readonly range = computed<Range>(() => {
    const preset = this.preset();
    if (preset === 'custom') {
      const from = this.customFrom();
      const to = this.customTo();
      return from <= to ? { from, to } : { from: to, to: from };
    }
    return { from: this.#daysAgo(Number(preset) - 1), to: this.#daysAgo(0) };
  });

  #daysAgo(days: number): string {
    const now = new Date(Date.now() - days * 86_400_000);
    return new Intl.DateTimeFormat('en-CA', { timeZone: this.#clinic.timeZone() }).format(now);
  }
}
