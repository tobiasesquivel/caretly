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
import { FormField, form, maxLength, required, submit, validate } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { CatalogApi } from '../../../core/catalog/catalog-api';
import { LocalDatePipe } from '../../../core/format/local-date-pipe';
import { toProblem } from '../../../core/http/api-problem';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Profile } from '../../../core/profile/profile';
import { ProfileApi } from '../../../core/profile/profile-api';
import { Session } from '../../../core/session/session';
import { Toaster } from '../../../core/toast/toaster';
import { AccountPanel } from '../../../layout/account-panel/account-panel';
import { Button } from '../../../ui/button/button';
import { Field } from '../../../ui/field/field';
import { Icon } from '../../../ui/icon/icon';
import { ImagePicker } from '../../../ui/image-picker/image-picker';
import { PageHeader } from '../../../ui/page-header/page-header';

interface PersonalModel {
  firstName: string;
  lastName: string;
  phone: string;
  birthDate: string;
  insuranceId: string;
  insuranceNumber: string;
  bio: string;
}

@Component({
  selector: 'app-profile-page',
  templateUrl: './profile-page.html',
  imports: [
    AccountPanel,
    Button,
    Field,
    FormField,
    Icon,
    ImagePicker,
    LocalDatePipe,
    PageHeader,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilePage {
  readonly #api = inject(ProfileApi);
  readonly #catalog = inject(CatalogApi);
  readonly #toaster = inject(Toaster);
  protected readonly i18n = inject(I18n);
  protected readonly session = inject(Session);

  protected readonly remote = rxResource({ stream: () => this.#api.me() });
  protected readonly profile = signal<Profile | null>(null);
  protected readonly insurances = rxResource({ stream: () => this.#catalog.insurances() });
  protected readonly specialties = rxResource({ stream: () => this.#catalog.specialties() });

  protected readonly model = signal<PersonalModel>({
    firstName: '',
    lastName: '',
    phone: '',
    birthDate: '',
    insuranceId: '',
    insuranceNumber: '',
    bio: '',
  });
  protected readonly form = form(this.model, (p) => {
    required(p.firstName, { message: 'validation.required' });
    required(p.lastName, { message: 'validation.required' });
    required(p.birthDate, { message: 'validation.required' });
    maxLength(p.bio, 500);
  });
  protected readonly savingPersonal = signal(false);
  protected readonly imageBusy = signal<string | null>(null);

  protected readonly passwordModel = signal({ current: '', next: '' });
  protected readonly passwordForm = form(this.passwordModel, (p) => {
    required(p.current, { message: 'validation.required' });
    validate(p.next, ({ value }) =>
      /^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(value())
        ? undefined
        : { kind: 'password', message: 'validation.password' },
    );
  });
  protected readonly savingPassword = signal(false);
  protected readonly passwordError = signal<string | null>(null);

  protected readonly chosen = signal<string[]>([]);
  protected readonly savingSpecialties = signal(false);
  protected readonly specialtiesDirty = computed(() => {
    const current = (this.profile()?.specialties ?? [])
      .map((s) => s.specialtyId)
      .sort()
      .join();
    return current !== [...this.chosen()].sort().join();
  });

  constructor() {
    effect(() => {
      const value = this.remote.value();
      if (value && untracked(this.profile) === null) {
        this.#load(value);
      }
    });
  }

  protected async replaceImage(slot: 'avatar' | 'second', file: File | null): Promise<void> {
    if (!file) return;
    this.imageBusy.set(slot);
    try {
      const updated = await firstValueFrom(this.#api.image(slot, file));
      this.profile.set(updated);
      if (slot === 'avatar') this.session.update({ avatarUrl: updated.avatarUrl });
      this.#toaster.success(this.i18n.t('common.saved'));
    } catch (error) {
      this.#fail(error);
    } finally {
      this.imageBusy.set(null);
    }
  }

  protected async savePersonal(event: Event): Promise<void> {
    event.preventDefault();
    const profile = this.profile();
    if (!profile) return;
    await submit(this.form, async () => {
      const m = this.model();
      this.savingPersonal.set(true);
      try {
        const updated = await firstValueFrom(
          this.#api.update({
            firstName: m.firstName.trim(),
            lastName: m.lastName.trim(),
            phone: m.phone.trim() || null,
            birthDate: m.birthDate,
            insuranceId: profile.role === 'patient' ? m.insuranceId || null : null,
            insuranceNumber: profile.role === 'patient' ? m.insuranceNumber.trim() || null : null,
            bio: profile.role === 'specialist' ? m.bio.trim() || null : null,
            version: profile.version,
          }),
        );
        this.#load(updated);
        this.session.update({
          firstName: updated.firstName,
          lastName: updated.lastName,
          fullName: updated.fullName,
        });
        this.#toaster.success(this.i18n.t('common.saved'));
      } catch (error) {
        this.#fail(error);
      } finally {
        this.savingPersonal.set(false);
      }
    });
  }

  protected async changePassword(event: Event): Promise<void> {
    event.preventDefault();
    await submit(this.passwordForm, async () => {
      this.savingPassword.set(true);
      this.passwordError.set(null);
      try {
        await firstValueFrom(
          this.#api.password(this.passwordModel().current, this.passwordModel().next),
        );
        this.passwordModel.set({ current: '', next: '' });
        this.passwordForm().reset();
        this.#toaster.success(this.i18n.t('profile.passwordChanged'));
      } catch (error) {
        const problem = toProblem(error);
        this.passwordError.set(this.i18n.error(problem.code, problem.title));
      } finally {
        this.savingPassword.set(false);
      }
    });
  }

  protected toggleSpecialty(id: string): void {
    this.chosen.update((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
    );
  }

  protected async saveSpecialties(): Promise<void> {
    const profile = this.profile();
    if (!profile) return;
    this.savingSpecialties.set(true);
    try {
      const minutes = new Map(profile.specialties.map((s) => [s.specialtyId, s.minutes]));
      const offerings = await firstValueFrom(
        this.#api.offerings(
          this.chosen().map((specialtyId) => ({
            specialtyId,
            minutes: minutes.get(specialtyId) ?? null,
          })),
        ),
      );
      this.profile.set({ ...profile, specialties: offerings });
      this.#toaster.success(this.i18n.t('common.saved'));
    } catch (error) {
      this.#fail(error);
    } finally {
      this.savingSpecialties.set(false);
    }
  }

  #load(p: Profile): void {
    this.profile.set(p);
    this.model.set({
      firstName: p.firstName,
      lastName: p.lastName,
      phone: p.phone ?? '',
      birthDate: p.birthDate,
      insuranceId: p.insurance?.id ?? '',
      insuranceNumber: p.insuranceNumber ?? '',
      bio: p.bio ?? '',
    });
    this.chosen.set(p.specialties.map((s) => s.specialtyId));
  }

  #fail(error: unknown): void {
    const problem = toProblem(error);
    this.#toaster.error(this.i18n.error(problem.code, problem.title));
  }
}
