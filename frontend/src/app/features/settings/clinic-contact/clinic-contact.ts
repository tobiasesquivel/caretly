import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Field } from '../../../ui/field/field';
import { ClinicDraft } from '../clinic-draft/clinic-draft';

@Component({
  selector: 'app-clinic-contact',
  template: `
    @if (draft.loaded()) {
      @let m = draft.model();
      <section class="card max-w-2xl p-5 sm:p-6">
        <h2 class="title mb-1">{{ 'settings.contact' | t }}</h2>
        <p class="mb-5 text-[13.5px] text-ink-2">{{ 'settings.contactHint' | t }}</p>
        <app-field [label]="'settings.address' | t" for="c-address" [optional]="true">
          <input
            id="c-address"
            class="input"
            maxlength="200"
            autocomplete="street-address"
            [value]="m.address ?? ''"
            (input)="draft.patch({ address: $any($event.target).value || null })"
          />
        </app-field>
        <div class="grid grid-cols-1 gap-x-3 sm:grid-cols-2">
          <app-field [label]="'settings.phone' | t" for="c-phone" [optional]="true">
            <input
              id="c-phone"
              type="tel"
              class="input"
              maxlength="40"
              [value]="m.phone ?? ''"
              (input)="draft.patch({ phone: $any($event.target).value || null })"
            />
          </app-field>
          <app-field
            [label]="'settings.email' | t"
            for="c-email"
            [optional]="true"
            [control]="draft.form.email"
          >
            <input
              id="c-email"
              type="email"
              class="input"
              maxlength="254"
              [value]="m.email ?? ''"
              (input)="draft.patch({ email: $any($event.target).value || null })"
            />
          </app-field>
        </div>
        <app-field [label]="'settings.website' | t" for="c-web" [optional]="true">
          <input
            id="c-web"
            type="url"
            class="input"
            maxlength="200"
            [value]="m.website ?? ''"
            (input)="draft.patch({ website: $any($event.target).value || null })"
          />
        </app-field>
      </section>
    } @else {
      <div class="card h-[372px] max-w-2xl p-6">
        <div class="skeleton h-5 w-32"></div>
        <div class="skeleton mt-6 h-11 w-full"></div>
        <div class="skeleton mt-4 h-11 w-full"></div>
        <div class="skeleton mt-4 h-11 w-full"></div>
      </div>
    }
  `,
  imports: [Field, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClinicContact {
  protected readonly draft = inject(ClinicDraft);
}
