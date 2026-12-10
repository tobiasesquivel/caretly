import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { FormField, form, maxLength, minLength, required, submit } from '@angular/forms/signals';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Autofocus } from '../../../core/motion/autofocus';
import { Button } from '../../../ui/button/button';
import { Field } from '../../../ui/field/field';

@Component({
  selector: 'app-reason-form',
  template: `
    <form (submit)="onSubmit($event)" novalidate class="appear">
      @if (notice()) {
        <p class="mb-4 rounded-xl bg-sunken px-3.5 py-2.5 text-[13.5px] text-ink-2">
          {{ notice() }}
        </p>
      }
      <app-field [label]="'appointments.reasonLabel' | t" for="reason" [control]="form.reason">
        <textarea
          id="reason"
          class="input"
          rows="3"
          appAutofocus
          [placeholder]="'appointments.reasonPlaceholder' | t"
          [formField]="form.reason"
          [attr.aria-invalid]="form.reason().touched() && form.reason().invalid()"
        ></textarea>
      </app-field>
      <div class="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button appButton type="button" variant="secondary" (click)="back.emit()">
          {{ 'appointments.keep' | t }}
        </button>
        <button appButton type="submit" variant="danger" [pending]="pending()">
          {{ confirmLabel() }}
        </button>
      </div>
    </form>
  `,
  imports: [Autofocus, Button, Field, FormField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReasonForm {
  readonly confirmLabel = input.required<string>();
  readonly notice = input('');
  readonly pending = input(false);
  readonly confirmed = output<string>();
  readonly back = output<void>();

  protected readonly model = signal({ reason: '' });
  protected readonly form = form(this.model, (p) => {
    required(p.reason, { message: 'validation.required' });
    minLength(p.reason, 3);
    maxLength(p.reason, 500);
  });

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    await submit(this.form, async () => {
      this.confirmed.emit(this.model().reason.trim());
    });
  }
}
