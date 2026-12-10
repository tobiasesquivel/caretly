import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  FormField,
  applyWhen,
  email,
  form,
  pattern,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { CatalogApi } from '../../../core/catalog/catalog-api';
import { toProblem } from '../../../core/http/api-problem';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Role } from '../../../core/session/me';
import { Toaster } from '../../../core/toast/toaster';
import { Button } from '../../../ui/button/button';
import { Field } from '../../../ui/field/field';
import { ImagePicker } from '../../../ui/image-picker/image-picker';
import { SegmentOption } from '../../../ui/segmented/segment-option';
import { Segmented } from '../../../ui/segmented/segmented';
import { Sheet } from '../../../ui/sheet/sheet';
import { UsersApi } from '../users-api';

const blank = () => ({
  firstName: '',
  lastName: '',
  nationalId: '',
  birthDate: '',
  email: '',
  password: '',
  insuranceId: '',
  specialtyId: '',
});

@Component({
  selector: 'app-create-user-sheet',
  templateUrl: './create-user-sheet.html',
  imports: [Button, Field, FormField, ImagePicker, Segmented, Sheet, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateUserSheet {
  readonly #api = inject(UsersApi);
  readonly #catalog = inject(CatalogApi);
  readonly #toaster = inject(Toaster);
  protected readonly i18n = inject(I18n);
  readonly open = model(false);
  readonly created = output<void>();

  protected readonly role = signal<Role>('patient');
  protected readonly roles = computed<SegmentOption<Role>[]>(() => [
    { value: 'patient', label: this.i18n.t('roles.patient') },
    { value: 'specialist', label: this.i18n.t('roles.specialist') },
    { value: 'admin', label: this.i18n.t('roles.admin') },
  ]);
  protected readonly specialties = rxResource({ stream: () => this.#catalog.specialties() });
  protected readonly insurances = rxResource({ stream: () => this.#catalog.insurances() });
  protected readonly model = signal(blank());
  protected readonly form = form(this.model, (p) => {
    required(p.firstName, { message: 'validation.required' });
    required(p.lastName, { message: 'validation.required' });
    required(p.nationalId, { message: 'validation.required' });
    pattern(p.nationalId, /^\d{7,9}$/, { message: 'validation.nationalId' });
    required(p.birthDate, { message: 'validation.required' });
    required(p.email, { message: 'validation.required' });
    email(p.email, { message: 'validation.email' });
    validate(p.password, ({ value }) =>
      /^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(value())
        ? undefined
        : { kind: 'password', message: 'validation.password' },
    );
    applyWhen(
      p,
      () => this.role() === 'patient',
      (x) => required(x.insuranceId, { message: 'validation.required' }),
    );
    applyWhen(
      p,
      () => this.role() === 'specialist',
      (x) => required(x.specialtyId, { message: 'validation.required' }),
    );
  });
  protected readonly avatar = signal<File | null>(null);
  protected readonly second = signal<File | null>(null);
  protected readonly attempted = signal(false);
  protected readonly pending = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly imagesMissing = computed(
    () =>
      (this.role() !== 'admin' && !this.avatar()) || (this.role() === 'patient' && !this.second()),
  );

  constructor() {
    effect(() => {
      if (this.open()) {
        untracked(() => {
          this.model.set(blank());
          this.avatar.set(null);
          this.second.set(null);
          this.attempted.set(false);
          this.error.set(null);
          this.form().reset();
        });
      }
    });
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.attempted.set(true);
    if (this.imagesMissing()) {
      this.form().markAsTouched();
      return;
    }
    await submit(this.form, async () => {
      this.pending.set(true);
      this.error.set(null);
      const m = this.model();
      const data = new FormData();
      data.set('role', this.role());
      data.set('firstName', m.firstName.trim());
      data.set('lastName', m.lastName.trim());
      data.set('nationalId', m.nationalId.trim());
      data.set('birthDate', m.birthDate);
      data.set('email', m.email.trim());
      data.set('password', m.password);
      data.set('language', this.i18n.language());
      if (this.role() === 'patient') {
        data.set('insuranceId', m.insuranceId);
        data.set('secondImage', this.second()!);
      }
      if (this.role() === 'specialist') {
        data.set('specialties', JSON.stringify([{ specialtyId: m.specialtyId }]));
      }
      if (this.avatar()) {
        data.set('avatar', this.avatar()!);
      }
      try {
        await firstValueFrom(this.#api.create(data));
        this.#toaster.success(this.i18n.t('users.created'));
        this.created.emit();
        this.open.set(false);
      } catch (error) {
        const problem = toProblem(error);
        this.error.set(this.i18n.error(problem.code, problem.title));
      } finally {
        this.pending.set(false);
      }
    });
  }
}
