import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  FormField,
  form,
  max,
  maxLength,
  min,
  minLength,
  pattern,
  required,
  submit,
} from '@angular/forms/signals';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Autofocus } from '../../../core/motion/autofocus';
import { Button } from '../../../ui/button/button';
import { Field } from '../../../ui/field/field';
import { Icon } from '../../../ui/icon/icon';
import { Switch } from '../../../ui/switch/switch';
import { CompleteBody, RecordExtra } from '../api/appointment';
import { AppointmentsApi } from '../api/appointments-api';

interface Vitals {
  review: string;
  heightCm: number;
  weightKg: number;
  temperatureC: number;
  bloodPressure: string;
}

@Component({
  selector: 'app-complete-form',
  templateUrl: './complete-form.html',
  imports: [Autofocus, Button, Field, FormField, Icon, Switch, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompleteForm {
  readonly #api = inject(AppointmentsApi);
  readonly pending = input(false);
  readonly confirmed = output<Omit<CompleteBody, 'version'>>();
  readonly back = output<void>();

  protected readonly fields = rxResource({ stream: () => this.#api.recordFields() });
  protected readonly model = signal<Vitals>({
    review: '',
    heightCm: 170,
    weightKg: 70,
    temperatureC: 36.5,
    bloodPressure: '120/80',
  });
  protected readonly form = form(this.model, (p) => {
    required(p.review, { message: 'validation.required' });
    minLength(p.review, 10);
    maxLength(p.review, 4000);
    min(p.heightCm, 30);
    max(p.heightCm, 250);
    min(p.weightKg, 1);
    max(p.weightKg, 400);
    min(p.temperatureC, 30);
    max(p.temperatureC, 45);
    required(p.bloodPressure, { message: 'validation.required' });
    pattern(p.bloodPressure, /^\d{2,3}\/\d{2,3}$/, { message: 'validation.bloodPressure' });
  });
  protected readonly extras = signal<RecordExtra[]>([]);
  protected readonly values = signal<Record<string, string | number | boolean | null>>({});

  protected addExtra(): void {
    if (this.extras().length < 3) {
      this.extras.update((list) => [...list, { key: '', value: '' }]);
    }
  }

  protected setExtra(index: number, part: 'key' | 'value', text: string): void {
    this.extras.update((list) => list.map((e, i) => (i === index ? { ...e, [part]: text } : e)));
  }

  protected removeExtra(index: number): void {
    this.extras.update((list) => list.filter((_, i) => i !== index));
  }

  protected setValue(id: string, value: string | number | boolean | null): void {
    this.values.update((v) => ({ ...v, [id]: value }));
  }

  protected numberOf(id: string, fallback: number): number {
    const value = this.values()[id];
    return typeof value === 'number' ? value : fallback;
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    await submit(this.form, async () => {
      const m = this.model();
      this.confirmed.emit({
        review: m.review.trim(),
        record: {
          heightCm: Number(m.heightCm),
          weightKg: Number(m.weightKg),
          temperatureC: Number(m.temperatureC),
          bloodPressure: m.bloodPressure.trim(),
          extras: this.extras()
            .filter((e) => e.key.trim() && e.value.trim())
            .map((e) => ({ key: e.key.trim(), value: e.value.trim() })),
          fields: Object.entries(this.values())
            .filter(([, value]) => value !== null && value !== '')
            .map(([fieldId, value]) => ({ fieldId, value })),
        },
      });
    });
  }
}
