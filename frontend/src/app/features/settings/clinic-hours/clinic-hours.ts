import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Switch } from '../../../ui/switch/switch';
import { TimeSelect } from '../../../ui/time-select/time-select';
import { ClinicDraft } from '../clinic-draft/clinic-draft';

const ORDER = [1, 2, 3, 4, 5, 6, 0];

@Component({
  selector: 'app-clinic-hours',
  template: `
    @if (draft.loaded()) {
      <section class="card max-w-2xl p-5 sm:p-6">
        <h2 class="title mb-1">{{ 'settings.hours' | t }}</h2>
        <p class="mb-3 text-[13.5px] text-ink-2">{{ 'settings.hoursHint' | t }}</p>
        <ul class="divide-y divide-line">
          @for (d of days(); track d.day) {
            <li class="flex flex-wrap items-center gap-3 py-2.5">
              <span class="w-28 font-medium">{{ d.name }}</span>
              <app-switch
                [checked]="d.hours.isOpen"
                (checkedChange)="draft.setDay(d.day, { isOpen: $event })"
                [label]="d.name"
              />
              <span
                class="flex flex-1 items-center justify-end gap-2 transition-opacity"
                [class.opacity-35]="!d.hours.isOpen"
              >
                <app-time-select
                  [value]="d.hours.opens"
                  [disabled]="!d.hours.isOpen"
                  (valueChange)="draft.setDay(d.day, { opens: $event })"
                />
                <span class="text-ink-3">–</span>
                <app-time-select
                  [value]="d.hours.closes"
                  [disabled]="!d.hours.isOpen"
                  (valueChange)="draft.setDay(d.day, { closes: $event })"
                />
              </span>
            </li>
          }
        </ul>
      </section>
    } @else {
      <div class="card h-[520px] max-w-2xl p-6">
        <div class="skeleton h-5 w-40"></div>
        @for (n of [1, 2, 3, 4, 5, 6, 7]; track n) {
          <div class="skeleton mt-5 h-9 w-full"></div>
        }
      </div>
    }
  `,
  imports: [Switch, TimeSelect, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClinicHours {
  readonly #i18n = inject(I18n);
  protected readonly draft = inject(ClinicDraft);
  protected readonly days = computed(() => {
    const format = new Intl.DateTimeFormat(this.#i18n.locale(), {
      weekday: 'long',
      timeZone: 'UTC',
    });
    const hours = this.draft.model().openingHours;
    return ORDER.map((day) => {
      const name = format.format(new Date(Date.UTC(2024, 0, 7 + day)));
      return {
        day,
        name: name.charAt(0).toUpperCase() + name.slice(1),
        hours: hours.find((h) => h.day === day)!,
      };
    });
  });
}
