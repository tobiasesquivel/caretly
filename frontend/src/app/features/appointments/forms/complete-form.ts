import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { loader } from '../../../core/http/loader';
import { FormField, form, maxLength, minLength, required, submit } from '@angular/forms/signals';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Autofocus } from '../../../core/motion/autofocus';
import { Button } from '../../../ui/button/button';
import { Field } from '../../../ui/field/field';
import { Switch } from '../../../ui/switch/switch';
import { CompleteBody } from '../api/appointment';
import { AppointmentsApi } from '../api/appointments-api';

@Component({
  selector: 'app-complete-form',
  templateUrl: './complete-form.html',
  imports: [Autofocus, Button, Field, FormField, Switch, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompleteForm {
  readonly #api = inject(AppointmentsApi);
  readonly pending = input(false);
  readonly confirmed = output<Omit<CompleteBody, 'version'>>();
  readonly back = output<void>();

  protected readonly fields = loader({ stream: () => this.#api.recordFields() });
  protected readonly model = signal({ review: '' });
  protected readonly form = form(this.model, (p) => {
    required(p.review, { message: 'validation.required' });
    minLength(p.review, 10);
    maxLength(p.review, 4000);
  });
  protected readonly values = signal<Record<string, string | number | boolean | null>>({});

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
      this.confirmed.emit({
        review: this.model().review.trim(),
        record: {
          fields: Object.entries(this.values())
            .filter(([, value]) => value !== null && value !== '')
            .map(([fieldId, value]) => ({ fieldId, value })),
        },
      });
    });
  }
}
