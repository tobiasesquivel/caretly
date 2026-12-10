import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Field } from '../../../ui/field/field';
import { ClinicDraft } from '../clinic-draft/clinic-draft';

@Component({
  selector: 'app-booking-rules',
  template: `
    @if (draft.loaded()) {
      <section class="card max-w-2xl p-5 sm:p-6">
        <h2 class="title mb-1">{{ 'settings.rules' | t }}</h2>
        <p class="mb-5 text-[13.5px] text-ink-2">{{ 'settings.rulesHint' | t }}</p>
        <app-field
          [label]="'settings.minAppointmentMinutes' | t"
          for="c-min"
          [control]="draft.form.minAppointmentMinutes"
          ><input
            id="c-min"
            type="number"
            class="input tabular sm:max-w-40"
            [formField]="draft.form.minAppointmentMinutes"
        /></app-field>
        <app-field
          [label]="'settings.bookingWindowDays' | t"
          for="c-days"
          [control]="draft.form.bookingWindowDays"
          ><input
            id="c-days"
            type="number"
            class="input tabular sm:max-w-40"
            [formField]="draft.form.bookingWindowDays"
        /></app-field>
        <app-field
          [label]="'settings.cancellationNoticeHours' | t"
          for="c-hours"
          [control]="draft.form.cancellationNoticeHours"
          ><input
            id="c-hours"
            type="number"
            class="input tabular sm:max-w-40"
            [formField]="draft.form.cancellationNoticeHours"
        /></app-field>
        <app-field
          [label]="'settings.reminderHours' | t"
          [hint]="'settings.reminderHoursHint' | t"
          for="c-reminder"
          [control]="draft.form.reminderHours"
          ><input
            id="c-reminder"
            type="number"
            class="input tabular sm:max-w-40"
            [formField]="draft.form.reminderHours"
        /></app-field>
      </section>
    } @else {
      <div class="card h-[452px] max-w-2xl p-6">
        <div class="skeleton h-5 w-40"></div>
        @for (n of [1, 2, 3, 4]; track n) {
          <div class="skeleton mt-6 h-11 w-40"></div>
        }
      </div>
    }
  `,
  imports: [Field, FormField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookingRules {
  protected readonly draft = inject(ClinicDraft);
}
