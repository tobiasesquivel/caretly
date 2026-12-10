import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { Clinic } from '../../../core/clinic/clinic';
import { LocalDatePipe } from '../../../core/format/local-date-pipe';
import { toProblem } from '../../../core/http/api-problem';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { TimeSelect } from '../../../ui/time-select/time-select';
import { ProfileOffering } from '../../../core/profile/profile';
import { ProfileApi } from '../../../core/profile/profile-api';
import { Toaster } from '../../../core/toast/toaster';
import { Button } from '../../../ui/button/button';
import { Icon } from '../../../ui/icon/icon';
import { PageHeader } from '../../../ui/page-header/page-header';
import { Schedule, ScheduleApi, ScheduleWindow, TimeOff } from '../schedule-api';

const ORDER = [1, 2, 3, 4, 5, 6, 0];

@Component({
  selector: 'app-schedule-page',
  templateUrl: './schedule-page.html',
  imports: [Button, Icon, LocalDatePipe, PageHeader, TimeSelect, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchedulePage {
  readonly #api = inject(ScheduleApi);
  readonly #profileApi = inject(ProfileApi);
  readonly #toaster = inject(Toaster);
  protected readonly i18n = inject(I18n);
  protected readonly clinic = inject(Clinic);

  protected readonly remote = rxResource({ stream: () => this.#api.mine() });
  protected readonly profile = rxResource({ stream: () => this.#profileApi.me() });
  protected readonly draft = signal<Schedule | null>(null);
  protected readonly saved = signal<string>('');
  protected readonly saving = signal(false);
  protected readonly offerings = signal<ProfileOffering[]>([]);
  protected readonly savingOfferings = signal<string | null>(null);
  protected readonly newOff = signal<TimeOff>({ from: '', to: '', note: '' });

  protected readonly dirty = computed(() => {
    const draft = this.draft();
    return draft !== null && this.#key(draft) !== this.saved();
  });
  protected readonly days = computed(() => {
    const format = new Intl.DateTimeFormat(this.i18n.locale(), {
      weekday: 'long',
      timeZone: 'UTC',
    });
    const hours = this.clinic.settings()?.openingHours ?? [];
    const windows = this.draft()?.windows ?? [];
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
  protected readonly minuteOptions = computed(() => {
    const min = this.clinic.settings()?.minAppointmentMinutes ?? 15;
    const options: number[] = [];
    for (let m = Math.ceil(min / 5) * 5; m <= 120; m += 5) {
      options.push(m);
    }
    return options;
  });

  constructor() {
    effect(() => {
      const value = this.remote.value();
      if (value && untracked(this.draft) === null) {
        this.#reset(value);
      }
    });
    effect(() => {
      const profile = this.profile.value();
      if (profile) {
        this.offerings.set(profile.specialties);
      }
    });
  }

  protected addWindow(day: number): void {
    const hours = this.clinic.settings()?.openingHours.find((h) => h.day === day);
    const specialty = this.offerings()[0]?.specialtyId;
    if (!hours?.isOpen || !specialty) {
      return;
    }
    const existing = (this.draft()?.windows ?? [])
      .filter((w) => w.day === day)
      .sort((a, b) => a.ends.localeCompare(b.ends));
    const starts = existing.length ? existing[existing.length - 1].ends : hours.opens;
    const ends =
      this.#addMinutes(starts, 240) > hours.closes ? hours.closes : this.#addMinutes(starts, 240);
    if (starts >= hours.closes) {
      return;
    }
    this.#update((d) => ({
      ...d,
      windows: [...d.windows, { day, starts, ends, specialtyId: specialty }],
    }));
  }

  protected setWindow(index: number, changes: Partial<ScheduleWindow>): void {
    this.#update((d) => ({
      ...d,
      windows: d.windows.map((w, i) => (i === index ? { ...w, ...changes } : w)),
    }));
  }

  protected removeWindow(index: number): void {
    this.#update((d) => ({ ...d, windows: d.windows.filter((_, i) => i !== index) }));
  }

  protected addTimeOff(): void {
    const off = this.newOff();
    if (!off.from) {
      return;
    }
    const to = off.to && off.to >= off.from ? off.to : off.from;
    this.#update((d) => ({
      ...d,
      timeOff: [...d.timeOff, { from: off.from, to, note: off.note?.trim() || null }],
    }));
    this.newOff.set({ from: '', to: '', note: '' });
  }

  protected removeTimeOff(index: number): void {
    this.#update((d) => ({ ...d, timeOff: d.timeOff.filter((_, i) => i !== index) }));
  }

  protected discard(): void {
    const value = this.remote.value();
    if (value) {
      this.#reset(value);
    }
  }

  protected async save(): Promise<void> {
    const draft = this.draft();
    if (!draft) {
      return;
    }
    this.saving.set(true);
    try {
      const saved = await firstValueFrom(
        this.#api.save({
          windows: draft.windows.map(({ day, starts, ends, specialtyId }) => ({
            day,
            starts,
            ends,
            specialtyId,
          })),
          timeOff: draft.timeOff.map(({ from, to, note }) => ({ from, to, note })),
          version: draft.version,
        }),
      );
      this.#reset(saved);
      this.#toaster.success(this.i18n.t('schedule.saved'));
    } catch (error) {
      const problem = toProblem(error);
      this.#toaster.error(this.i18n.error(problem.code, problem.title));
    } finally {
      this.saving.set(false);
    }
  }

  protected async setMinutes(offering: ProfileOffering, minutes: number): Promise<void> {
    const previous = this.offerings();
    const next = previous.map((o) =>
      o.specialtyId === offering.specialtyId ? { ...o, minutes } : o,
    );
    this.offerings.set(next);
    this.savingOfferings.set(offering.specialtyId);
    try {
      this.offerings.set(
        await firstValueFrom(
          this.#profileApi.offerings(
            next.map((o) => ({ specialtyId: o.specialtyId, minutes: o.minutes })),
          ),
        ),
      );
      this.#toaster.success(this.i18n.t('common.saved'));
    } catch (error) {
      this.offerings.set(previous);
      const problem = toProblem(error);
      this.#toaster.error(this.i18n.error(problem.code, problem.title));
    } finally {
      this.savingOfferings.set(null);
    }
  }

  protected specialtyName(id: string): string {
    return this.offerings().find((o) => o.specialtyId === id)?.name ?? '';
  }

  #reset(value: Schedule): void {
    const copy: Schedule = {
      windows: value.windows.map((w) => ({ ...w })),
      timeOff: value.timeOff.map((t) => ({ ...t })),
      version: value.version,
    };
    this.draft.set(copy);
    this.saved.set(this.#key(copy));
  }

  #update(change: (draft: Schedule) => Schedule): void {
    this.draft.update((d) => (d ? change(d) : d));
  }

  #key(schedule: Schedule): string {
    return JSON.stringify({
      w: schedule.windows.map(({ day, starts, ends, specialtyId }) => [
        day,
        starts,
        ends,
        specialtyId,
      ]),
      t: schedule.timeOff.map(({ from, to, note }) => [from, to, note ?? null]),
    });
  }

  #addMinutes(time: string, minutes: number): string {
    const [h, m] = time.split(':').map(Number);
    const total = Math.min(h * 60 + m + minutes, 23 * 60 + 59);
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  }
}
