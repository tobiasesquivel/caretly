import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { LANGUAGES } from '../../../core/i18n/language';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Field } from '../../../ui/field/field';
import { SegmentOption } from '../../../ui/segmented/segment-option';
import { Segmented } from '../../../ui/segmented/segmented';
import { ClinicDraft } from '../clinic-draft/clinic-draft';

const ZONES =
  typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];

@Component({
  selector: 'app-clinic-region',
  template: `
    @if (draft.loaded()) {
      <section class="card max-w-2xl p-5 sm:p-6">
        <h2 class="title mb-1">{{ 'settings.locale' | t }}</h2>
        <p class="mb-5 text-[13.5px] text-ink-2">{{ 'settings.localeHint' | t }}</p>
        <app-field [label]="'settings.timeZone' | t" for="c-zone">
          <select
            id="c-zone"
            class="input"
            [value]="draft.model().timeZone"
            (change)="draft.patch({ timeZone: $any($event.target).value })"
          >
            @for (zone of zones(); track zone) {
              <option [value]="zone" [selected]="zone === draft.model().timeZone">
                {{ zone.replaceAll('_', ' ') }}
              </option>
            }
          </select>
        </app-field>
        <p class="mb-2 text-[13px] font-medium text-ink-2">{{ 'settings.defaultLanguage' | t }}</p>
        <app-segmented
          [options]="languages"
          [value]="draft.model().defaultLanguage"
          (valueChange)="draft.patch({ defaultLanguage: $event })"
          [label]="'settings.defaultLanguage' | t"
          size="sm"
        />
      </section>
    } @else {
      <div class="card h-[252px] max-w-2xl p-6">
        <div class="skeleton h-5 w-32"></div>
        <div class="skeleton mt-6 h-11 w-full"></div>
        <div class="skeleton mt-6 h-8 w-56"></div>
      </div>
    }
  `,
  imports: [Field, Segmented, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClinicRegion {
  protected readonly draft = inject(ClinicDraft);
  protected readonly languages: SegmentOption[] = LANGUAGES.map((l) => ({
    value: l.code,
    label: l.label,
  }));
  protected readonly zones = computed(() => {
    const current = this.draft.model().timeZone;
    return ZONES.includes(current) ? ZONES : [...ZONES, current].sort();
  });
}
