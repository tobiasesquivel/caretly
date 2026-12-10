import { Service, computed, effect, inject, signal, untracked } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Clinic } from '../../../core/clinic/clinic';
import { toProblem } from '../../../core/http/api-problem';
import { loader } from '../../../core/http/loader';
import { I18n } from '../../../core/i18n/i18n';
import { ProfileOffering } from '../../../core/profile/profile';
import { ProfileApi } from '../../../core/profile/profile-api';
import { Toaster } from '../../../core/toast/toaster';
import { Schedule, ScheduleApi, ScheduleWindow, TimeOff } from '../schedule-api';

@Service({ autoProvided: false })
export class ScheduleDraft {
  readonly #api = inject(ScheduleApi);
  readonly #profileApi = inject(ProfileApi);
  readonly #toaster = inject(Toaster);
  readonly #i18n = inject(I18n);
  readonly #clinic = inject(Clinic);

  readonly #remote = loader({ stream: () => this.#api.mine() });
  readonly #profile = loader({ stream: () => this.#profileApi.me() });
  readonly #saved = signal('');
  readonly value = signal<Schedule | null>(null);
  readonly saving = signal(false);
  readonly offerings = signal<ProfileOffering[]>([]);
  readonly offeringsLoaded = computed(() => this.#profile.hasValue());
  readonly savingOfferings = signal<string | null>(null);

  readonly dirty = computed(() => {
    const draft = this.value();
    return draft !== null && this.#key(draft) !== this.#saved();
  });
  readonly minuteOptions = computed(() => {
    const min = this.#clinic.settings()?.minAppointmentMinutes ?? 15;
    const options: number[] = [];
    for (let m = Math.ceil(min / 5) * 5; m <= 120; m += 5) {
      options.push(m);
    }
    return options;
  });

  constructor() {
    effect(() => {
      const value = this.#remote.value();
      if (value && untracked(this.value) === null) {
        this.#reset(value);
      }
    });
    effect(() => {
      const profile = this.#profile.value();
      if (profile) {
        this.offerings.set(profile.specialties);
      }
    });
  }

  addWindow(day: number): void {
    const hours = this.#clinic.settings()?.openingHours.find((h) => h.day === day);
    const specialty = this.offerings()[0]?.specialtyId;
    if (!hours?.isOpen || !specialty) {
      return;
    }
    const existing = (this.value()?.windows ?? [])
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

  setWindow(index: number, changes: Partial<ScheduleWindow>): void {
    this.#update((d) => ({
      ...d,
      windows: d.windows.map((w, i) => (i === index ? { ...w, ...changes } : w)),
    }));
  }

  removeWindow(index: number): void {
    this.#update((d) => ({ ...d, windows: d.windows.filter((_, i) => i !== index) }));
  }

  addTimeOff(off: TimeOff): void {
    const to = off.to && off.to >= off.from ? off.to : off.from;
    this.#update((d) => ({
      ...d,
      timeOff: [...d.timeOff, { from: off.from, to, note: off.note?.trim() || null }],
    }));
  }

  removeTimeOff(index: number): void {
    this.#update((d) => ({ ...d, timeOff: d.timeOff.filter((_, i) => i !== index) }));
  }

  discard(): void {
    const value = this.#remote.value();
    if (value) {
      this.#reset(value);
    }
  }

  async save(): Promise<void> {
    const draft = this.value();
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
      this.#toaster.success(this.#i18n.t('schedule.saved'));
    } catch (error) {
      this.#fail(error);
    } finally {
      this.saving.set(false);
    }
  }

  async setMinutes(offering: ProfileOffering, minutes: number): Promise<void> {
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
      this.#toaster.success(this.#i18n.t('common.saved'));
    } catch (error) {
      this.offerings.set(previous);
      this.#fail(error);
    } finally {
      this.savingOfferings.set(null);
    }
  }

  specialtyName(id: string): string {
    return this.offerings().find((o) => o.specialtyId === id)?.name ?? '';
  }

  #fail(error: unknown): void {
    const problem = toProblem(error);
    this.#toaster.error(this.#i18n.error(problem.code, problem.title));
  }

  #reset(value: Schedule): void {
    const copy: Schedule = {
      windows: value.windows.map((w) => ({ ...w })),
      timeOff: value.timeOff.map((t) => ({ ...t })),
      version: value.version,
    };
    this.value.set(copy);
    this.#saved.set(this.#key(copy));
  }

  #update(change: (draft: Schedule) => Schedule): void {
    this.value.update((d) => (d ? change(d) : d));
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
