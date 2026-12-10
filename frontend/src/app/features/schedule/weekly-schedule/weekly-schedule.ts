import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Clinic } from '../../../core/clinic/clinic';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Icon } from '../../../ui/icon/icon';
import { TimeSelect } from '../../../ui/time-select/time-select';
import { ScheduleDraft } from '../schedule-draft/schedule-draft';

const ORDER = [1, 2, 3, 4, 5, 6, 0];

@Component({
  selector: 'app-weekly-schedule',
  templateUrl: './weekly-schedule.html',
  imports: [Icon, TimeSelect, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WeeklySchedule {
  readonly #i18n = inject(I18n);
  readonly #clinic = inject(Clinic);
  protected readonly draft = inject(ScheduleDraft);
  protected readonly days = computed(() => {
    const format = new Intl.DateTimeFormat(this.#i18n.locale(), {
      weekday: 'long',
      timeZone: 'UTC',
    });
    const hours = this.#clinic.settings()?.openingHours ?? [];
    const windows = this.draft.value()?.windows ?? [];
    return ORDER.map((day) => {
      const name = format.format(new Date(Date.UTC(2024, 0, 7 + day)));
      return {
        day,
        name: name.charAt(0).toUpperCase() + name.slice(1),
        hours: hours.find((h) => h.day === day) ?? null,
        windows: windows.map((w, index) => ({ w, index })).filter((x) => x.w.day === day),
      };
    });
  });
}
