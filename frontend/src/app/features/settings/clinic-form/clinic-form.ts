import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { loader } from '../../../core/http/loader';
import { FormField, form, max, min, pattern, required, validate } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { Clinic } from '../../../core/clinic/clinic';
import { ClinicSettings } from '../../../core/clinic/clinic-settings';
import { OpeningDay } from '../../../core/clinic/opening-day';
import { resizeImage } from '../../../core/files/resize-image';
import { toProblem } from '../../../core/http/api-problem';
import { I18n } from '../../../core/i18n/i18n';
import { LANGUAGES } from '../../../core/i18n/language';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { TimeSelect } from '../../../ui/time-select/time-select';
import { Toaster } from '../../../core/toast/toaster';
import { Button } from '../../../ui/button/button';
import { Field } from '../../../ui/field/field';
import { Icon } from '../../../ui/icon/icon';
import { SegmentOption } from '../../../ui/segmented/segment-option';
import { Segmented } from '../../../ui/segmented/segmented';
import { Switch } from '../../../ui/switch/switch';
import { SettingsApi } from '../settings-api';

const SWATCHES = [
  '#0A6CF1',
  '#0EA5E9',
  '#0F766E',
  '#12A150',
  '#7C3AED',
  '#DB2777',
  '#EA580C',
  '#1E293B',
];
const ORDER = [1, 2, 3, 4, 5, 6, 0];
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

const RULES = [
  'allowPatientRegistration',
  'allowSpecialistRegistration',
  'requireEmailVerification',
  'requireSpecialistApproval',
  'captchaEnabled',
] as const;

@Component({
  selector: 'app-clinic-form',
  templateUrl: './clinic-form.html',
  imports: [Button, Field, FormField, Icon, Segmented, Switch, TimeSelect, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClinicForm {
  readonly #api = inject(SettingsApi);
  readonly #clinic = inject(Clinic);
  readonly #toaster = inject(Toaster);
  protected readonly i18n = inject(I18n);

  protected readonly remote = loader({ stream: () => this.#api.clinic() });
  protected readonly loaded = signal(false);
  protected readonly model = signal<ClinicSettings>(EMPTY);
  protected readonly saved = signal('');
  protected readonly saving = signal(false);
  protected readonly logoBusy = signal(false);
  protected readonly swatches = SWATCHES;
  protected readonly rules = RULES;
  readonly #supportedZones =
    typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];
  protected readonly zones = computed(() => {
    const current = this.model().timeZone;
    return this.#supportedZones.includes(current)
      ? this.#supportedZones
      : [...this.#supportedZones, current].sort();
  });
  protected readonly languages: SegmentOption[] = LANGUAGES.map((l) => ({
    value: l.code,
    label: l.label,
  }));
  protected readonly form = form(this.model, (p) => {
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
  protected readonly dirty = computed(() => {
    const m = this.model();
    return this.loaded() && JSON.stringify(this.#editable(m)) !== this.saved();
  });
  protected readonly days = computed(() => {
    const format = new Intl.DateTimeFormat(this.i18n.locale(), {
      weekday: 'long',
      timeZone: 'UTC',
    });
    const hours = this.model()?.openingHours ?? [];
    return ORDER.map((day) => {
      const name = format.format(new Date(Date.UTC(2024, 0, 7 + day)));
      return {
        day,
        name: name.charAt(0).toUpperCase() + name.slice(1),
        hours: hours.find((h) => h.day === day)!,
      };
    });
  });

  constructor() {
    effect(() => {
      const value = this.remote.value();
      if (value && !untracked(this.loaded)) {
        this.#reset(value);
      }
    });
  }

  protected setDay(day: number, changes: Partial<OpeningDay>): void {
    this.model.update((m) => ({
      ...m,
      openingHours: m.openingHours.map((h) => (h.day === day ? { ...h, ...changes } : h)),
    }));
  }

  protected setRule(rule: (typeof RULES)[number], value: boolean): void {
    this.model.update((m) => ({ ...m, [rule]: value }));
  }

  protected setColor(color: string): void {
    this.model.update((m) => ({ ...m, brandColor: color.toUpperCase() }));
  }

  protected discard(): void {
    const value = this.remote.value();
    if (value) this.#reset(value);
  }

  protected async save(): Promise<void> {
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
      this.#apply(saved);
      this.#toaster.success(this.i18n.t('common.saved'));
    } catch (error) {
      const problem = toProblem(error);
      this.#toaster.error(this.i18n.error(problem.code, problem.title));
    } finally {
      this.saving.set(false);
    }
  }

  protected async uploadLogo(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    await this.#logo(async () =>
      firstValueFrom(this.#api.uploadLogo(await resizeImage(file, 256))),
    );
  }

  protected async removeLogo(): Promise<void> {
    await this.#logo(() => firstValueFrom(this.#api.removeLogo()));
  }

  async #logo(call: () => Promise<ClinicSettings>): Promise<void> {
    this.logoBusy.set(true);
    try {
      const updated = await call();
      this.#clinic.set(updated);
      this.model.update((m) => ({ ...m, logoUrl: updated.logoUrl, version: updated.version }));
      this.remote.set(updated);
    } catch (error) {
      const problem = toProblem(error);
      this.#toaster.error(this.i18n.error(problem.code, problem.title));
    } finally {
      this.logoBusy.set(false);
    }
  }

  #apply(saved: ClinicSettings): void {
    this.#clinic.set(saved);
    this.remote.set(saved);
    this.#reset(saved);
  }

  #reset(value: ClinicSettings): void {
    const copy: ClinicSettings = {
      ...value,
      openingHours: value.openingHours.map((h) => ({ ...h })),
    };
    this.model.set(copy);
    this.loaded.set(true);
    this.saved.set(JSON.stringify(this.#editable(copy)));
  }

  #editable(m: ClinicSettings): Omit<ClinicSettings, 'logoUrl' | 'demoEnabled' | 'version'> {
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
