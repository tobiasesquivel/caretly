import { Service, computed, effect, inject, signal, untracked } from '@angular/core';
import { form, max, min, pattern, required, validate } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { Clinic } from '../../../core/clinic/clinic';
import { ClinicSettings } from '../../../core/clinic/clinic-settings';
import { OpeningDay } from '../../../core/clinic/opening-day';
import { resizeImage } from '../../../core/files/resize-image';
import { toProblem } from '../../../core/http/api-problem';
import { loader } from '../../../core/http/loader';
import { I18n } from '../../../core/i18n/i18n';
import { Toaster } from '../../../core/toast/toaster';
import { SettingsApi } from '../settings-api';

const EMPTY: ClinicSettings = {
  name: '',
  tagline: null,
  logoUrl: null,
  brandColor: '#0A6CF1',
  address: null,
  phone: null,
  email: null,
  website: null,
  timeZone: 'America/Argentina/Buenos_Aires',
  defaultLanguage: 'es',
  openingHours: [],
  minAppointmentMinutes: 30,
  bookingWindowDays: 15,
  cancellationNoticeHours: 24,
  reminderHours: 24,
  allowPatientRegistration: true,
  allowSpecialistRegistration: true,
  requireEmailVerification: true,
  requireSpecialistApproval: true,
  captchaEnabled: true,
  demoEnabled: false,
  version: 0,
};

type Editable = Omit<ClinicSettings, 'logoUrl' | 'demoEnabled' | 'version'>;

@Service({ autoProvided: false })
export class ClinicDraft {
  readonly #api = inject(SettingsApi);
  readonly #clinic = inject(Clinic);
  readonly #toaster = inject(Toaster);
  readonly #i18n = inject(I18n);

  readonly #remote = loader({ stream: () => this.#api.clinic() });
  readonly #saved = signal('');
  readonly loaded = signal(false);
  readonly model = signal<ClinicSettings>(EMPTY);
  readonly saving = signal(false);
  readonly logoBusy = signal(false);
  readonly form = form(this.model, (p) => {
    required(p.name, { message: 'validation.required' });
    pattern(p.brandColor, /^#[0-9A-Fa-f]{6}$/, { message: 'validation.pattern' });
    validate(p.email, ({ value }) =>
      !value() || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value()!)
        ? undefined
        : { kind: 'email', message: 'validation.email' },
    );
    min(p.minAppointmentMinutes, 5);
    max(p.minAppointmentMinutes, 240);
    min(p.bookingWindowDays, 1);
    max(p.bookingWindowDays, 120);
    min(p.cancellationNoticeHours, 0);
    max(p.cancellationNoticeHours, 168);
    min(p.reminderHours, 0);
    max(p.reminderHours, 168);
  });
  readonly dirty = computed(
    () => this.loaded() && JSON.stringify(this.#editable(this.model())) !== this.#saved(),
  );

  constructor() {
    effect(() => {
      const value = this.#remote.value();
      if (value && !untracked(this.loaded)) {
        this.#reset(value);
      }
    });
  }

  patch(changes: Partial<ClinicSettings>): void {
    this.model.update((m) => ({ ...m, ...changes }));
  }

  setDay(day: number, changes: Partial<OpeningDay>): void {
    this.model.update((m) => ({
      ...m,
      openingHours: m.openingHours.map((h) => (h.day === day ? { ...h, ...changes } : h)),
    }));
  }

  discard(): void {
    const value = this.#remote.value();
    if (value) this.#reset(value);
  }

  async save(): Promise<void> {
    const m = this.model();
    if (this.form().invalid()) {
      this.form().markAsTouched();
      return;
    }
    this.saving.set(true);
    try {
      const saved = await firstValueFrom(
        this.#api.saveClinic({ ...this.#editable(m), version: m.version }),
      );
      this.#clinic.set(saved);
      this.#remote.set(saved);
      this.#reset(saved);
      this.#toaster.success(this.#i18n.t('common.saved'));
    } catch (error) {
      this.#fail(error);
    } finally {
      this.saving.set(false);
    }
  }

  async uploadLogo(file: File): Promise<void> {
    await this.#logo(async () =>
      firstValueFrom(this.#api.uploadLogo(await resizeImage(file, 256))),
    );
  }

  async removeLogo(): Promise<void> {
    await this.#logo(() => firstValueFrom(this.#api.removeLogo()));
  }

  async #logo(call: () => Promise<ClinicSettings>): Promise<void> {
    this.logoBusy.set(true);
    try {
      const updated = await call();
      this.#clinic.set(updated);
      this.model.update((m) => ({ ...m, logoUrl: updated.logoUrl, version: updated.version }));
      this.#remote.set(updated);
    } catch (error) {
      this.#fail(error);
    } finally {
      this.logoBusy.set(false);
    }
  }

  #fail(error: unknown): void {
    const problem = toProblem(error);
    this.#toaster.error(this.#i18n.error(problem.code, problem.title));
  }

  #reset(value: ClinicSettings): void {
    const copy: ClinicSettings = {
      ...value,
      openingHours: value.openingHours.map((h) => ({ ...h })),
    };
    this.model.set(copy);
    this.loaded.set(true);
    this.#saved.set(JSON.stringify(this.#editable(copy)));
  }

  #editable(m: ClinicSettings): Editable {
    return {
      name: m.name,
      tagline: m.tagline,
      brandColor: m.brandColor,
      address: m.address,
      phone: m.phone,
      email: m.email,
      website: m.website,
      timeZone: m.timeZone,
      defaultLanguage: m.defaultLanguage,
      openingHours: [...m.openingHours].sort((a, b) => a.day - b.day),
      minAppointmentMinutes: Number(m.minAppointmentMinutes),
      bookingWindowDays: Number(m.bookingWindowDays),
      cancellationNoticeHours: Number(m.cancellationNoticeHours),
      reminderHours: Number(m.reminderHours),
      allowPatientRegistration: m.allowPatientRegistration,
      allowSpecialistRegistration: m.allowSpecialistRegistration,
      requireEmailVerification: m.requireEmailVerification,
      requireSpecialistApproval: m.requireSpecialistApproval,
      captchaEnabled: m.captchaEnabled,
    };
  }
}
