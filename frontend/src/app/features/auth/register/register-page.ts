import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  FormField,
  applyWhen,
  email,
  form,
  maxLength,
  pattern,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CatalogApi } from '../../../core/catalog/catalog-api';
import { Clinic } from '../../../core/clinic/clinic';
import { toProblem } from '../../../core/http/api-problem';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Session } from '../../../core/session/session';
import { Button } from '../../../ui/button/button';
import { Captcha } from '../../../ui/captcha/captcha';
import { CaptchaValue } from '../../../ui/captcha/captcha-value';
import { Field } from '../../../ui/field/field';
import { Icon } from '../../../ui/icon/icon';
import { ImagePicker } from '../../../ui/image-picker/image-picker';
import { AuthApi } from '../api/auth-api';

type RoleChoice = 'paciente' | 'especialista';

interface RegisterModel {
  firstName: string;
  lastName: string;
  nationalId: string;
  birthDate: string;
  email: string;
  password: string;
  phone: string;
  insuranceId: string;
  insuranceNumber: string;
  bio: string;
}

@Component({
  selector: 'app-register-page',
  templateUrl: './register-page.html',
  imports: [Button, Captcha, Field, FormField, Icon, ImagePicker, RouterLink, TranslatePipe],
  host: { class: 'block w-full max-w-[640px]' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegisterPage {
  readonly #api = inject(AuthApi);
  readonly #catalog = inject(CatalogApi);
  readonly #router = inject(Router);
  readonly #session = inject(Session);
  protected readonly i18n = inject(I18n);
  protected readonly clinic = inject(Clinic);
  readonly rol = input<RoleChoice>();

  protected readonly today = new Date().toISOString().slice(0, 10);
  protected readonly specialties = rxResource({ stream: () => this.#catalog.specialties() });
  protected readonly insurances = rxResource({ stream: () => this.#catalog.insurances() });

  protected readonly isPatient = computed(() => this.rol() === 'paciente');
  protected readonly closed = computed(() => {
    const settings = this.clinic.settings();
    if (!settings || !this.rol()) {
      return false;
    }
    return this.isPatient()
      ? !settings.allowPatientRegistration
      : !settings.allowSpecialistRegistration;
  });

  protected readonly model = signal<RegisterModel>({
    firstName: '',
    lastName: '',
    nationalId: '',
    birthDate: '',
    email: '',
    password: '',
    phone: '',
    insuranceId: '',
    insuranceNumber: '',
    bio: '',
  });
  protected readonly form = form(this.model, (p) => {
    required(p.firstName, { message: 'validation.required' });
    maxLength(p.firstName, 60);
    required(p.lastName, { message: 'validation.required' });
    maxLength(p.lastName, 60);
    required(p.nationalId, { message: 'validation.required' });
    pattern(p.nationalId, /^\d{7,9}$/, { message: 'validation.nationalId' });
    required(p.birthDate, { message: 'validation.required' });
    required(p.email, { message: 'validation.required' });
    email(p.email, { message: 'validation.email' });
    required(p.password, { message: 'validation.required' });
    validate(p.password, ({ value }) =>
      /^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(value())
        ? undefined
        : { kind: 'password', message: 'validation.password' },
    );
    applyWhen(
      p,
      () => this.isPatient(),
      (patient) => {
        required(patient.insuranceId, { message: 'validation.required' });
      },
    );
    maxLength(p.bio, 500);
  });

  protected readonly chosen = signal<string[]>([]);
  protected readonly newNames = signal<string[]>([]);
  protected readonly newName = signal('');
  protected readonly avatar = signal<File | null>(null);
  protected readonly secondImage = signal<File | null>(null);
  protected readonly captcha = signal<CaptchaValue>({ token: '', answer: '' });
  protected readonly attempted = signal(false);
  protected readonly pending = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly fieldErrors = signal<Record<string, string>>({});

  protected readonly specialtiesMissing = computed(
    () => !this.isPatient() && this.chosen().length + this.newNames().length === 0,
  );
  protected readonly imagesMissing = computed(
    () => !this.avatar() || (this.isPatient() && !this.secondImage()),
  );

  protected toggle(id: string): void {
    this.chosen.update((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
    );
  }

  protected addNewName(): void {
    const name = this.newName().trim();
    if (name && !this.newNames().some((n) => n.toLowerCase() === name.toLowerCase())) {
      this.newNames.update((list) => [...list, name]);
    }
    this.newName.set('');
  }

  protected removeNewName(name: string): void {
    this.newNames.update((list) => list.filter((n) => n !== name));
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.attempted.set(true);
    this.error.set(null);
    if (this.specialtiesMissing() || this.imagesMissing()) {
      this.form().markAsTouched();
      return;
    }
    await submit(this.form, async () => {
      this.pending.set(true);
      try {
        const result = await firstValueFrom(this.#api.register(this.#formData()));
        if (result.status === 'active' && result.me) {
          this.#session.signIn(result.me);
          await this.#router.navigateByUrl('/app');
        } else if (result.status === 'pendingVerification') {
          await this.#router.navigate(['/verificar'], { queryParams: { email: result.email } });
        } else {
          await this.#router.navigateByUrl('/cuenta-en-revision');
        }
      } catch (error) {
        const problem = toProblem(error);
        const fields: Record<string, string> = {};
        for (const [key, messages] of Object.entries(problem.errors)) {
          fields[key] = messages[0];
        }
        if (problem.code === 'Auth.EmailTaken') {
          fields['email'] = this.i18n.error(problem.code);
        }
        if (problem.code === 'Auth.NationalIdTaken') {
          fields['nationalId'] = this.i18n.error(problem.code);
        }
        this.fieldErrors.set(fields);
        this.error.set(this.i18n.error(problem.code, problem.title));
      } finally {
        this.pending.set(false);
      }
    });
  }

  #formData(): FormData {
    const m = this.model();
    const data = new FormData();
    data.set('role', this.isPatient() ? 'patient' : 'specialist');
    data.set('firstName', m.firstName.trim());
    data.set('lastName', m.lastName.trim());
    data.set('nationalId', m.nationalId.trim());
    data.set('birthDate', m.birthDate);
    data.set('email', m.email.trim());
    data.set('password', m.password);
    data.set('language', this.i18n.language());
    if (m.phone.trim()) {
      data.set('phone', m.phone.trim());
    }
    if (this.isPatient()) {
      data.set('insuranceId', m.insuranceId);
      if (m.insuranceNumber.trim()) {
        data.set('insuranceNumber', m.insuranceNumber.trim());
      }
      data.set('secondImage', this.secondImage()!);
    } else {
      data.set(
        'specialties',
        JSON.stringify([
          ...this.chosen().map((specialtyId) => ({ specialtyId })),
          ...this.newNames().map((name) => ({ name })),
        ]),
      );
      if (m.bio.trim()) {
        data.set('bio', m.bio.trim());
      }
    }
    data.set('avatar', this.avatar()!);
    if (this.clinic.settings()?.captchaEnabled) {
      data.set('captchaToken', this.captcha().token);
      data.set('captchaAnswer', this.captcha().answer);
    }
    return data;
  }
}
