import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { FormField, form, maxLength, required, submit } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { CatalogApi } from '../../../core/catalog/catalog-api';
import { LocalDatePipe } from '../../../core/format/local-date-pipe';
import { loader } from '../../../core/http/loader';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Profile } from '../../../core/profile/profile';
import { ProfileApi } from '../../../core/profile/profile-api';
import { Session } from '../../../core/session/session';
import { Button } from '../../../ui/button/button';
import { Field } from '../../../ui/field/field';
import { ImagePicker } from '../../../ui/image-picker/image-picker';
import { ProfileStore } from '../profile-store/profile-store';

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
  selector: 'app-profile-details',
  templateUrl: './profile-details.html',
  imports: [Button, Field, FormField, ImagePicker, LocalDatePipe, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileDetails {
  readonly #api = inject(ProfileApi);
  readonly #session = inject(Session);
  protected readonly store = inject(ProfileStore);
  readonly #catalog = inject(CatalogApi);
  protected readonly insurances = loader({ stream: () => this.#catalog.insurances() });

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
  protected readonly saving = signal(false);
  #filled = false;

  constructor() {
    effect(() => {
      const profile = this.store.profile();
      if (profile && !this.#filled) this.#fill(profile);
    });
  }

  protected async replaceImage(slot: 'avatar' | 'second', file: File | null): Promise<void> {
    if (!file) return;
    try {
      const updated = await firstValueFrom(this.#api.image(slot, file));
      this.store.set(updated);
      if (slot === 'avatar') this.#session.update({ avatarUrl: updated.avatarUrl });
      this.store.saved();
    } catch (error) {
      this.store.fail(error);
    }
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    const profile = this.store.profile();
    if (!profile) return;
    await submit(this.form, async () => {
      const m = this.model();
      this.saving.set(true);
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
        this.store.set(updated);
        this.#fill(updated);
        this.#session.update({
          firstName: updated.firstName,
          lastName: updated.lastName,
          fullName: updated.fullName,
        });
        this.store.saved();
      } catch (error) {
        this.store.fail(error);
      } finally {
        this.saving.set(false);
      }
    });
  }

  #fill(p: Profile): void {
    this.#filled = true;
    this.model.set({
      firstName: p.firstName,
      lastName: p.lastName,
      phone: p.phone ?? '',
      birthDate: p.birthDate,
      insuranceId: p.insurance?.id ?? '',
      insuranceNumber: p.insuranceNumber ?? '',
      bio: p.bio ?? '',
    });
  }
}
