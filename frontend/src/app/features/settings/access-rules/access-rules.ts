import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Switch } from '../../../ui/switch/switch';
import { ClinicDraft } from '../clinic-draft/clinic-draft';

const RULES = [
  'allowPatientRegistration',
  'allowSpecialistRegistration',
  'requireEmailVerification',
  'requireSpecialistApproval',
  'captchaEnabled',
] as const;

@Component({
  selector: 'app-access-rules',
  template: `
    @if (draft.loaded()) {
      <section class="card max-w-2xl p-5 sm:p-6">
        <h2 class="title mb-1">{{ 'settings.access' | t }}</h2>
        <p class="mb-2 text-[13.5px] text-ink-2">{{ 'settings.accessHint' | t }}</p>
        <ul class="divide-y divide-line">
          @for (rule of rules; track rule) {
            <li class="flex items-center justify-between gap-4 py-3">
              <span class="text-[15px]">{{ 'settings.' + rule | t }}</span>
              <app-switch
                [checked]="draft.model()[rule]"
                (checkedChange)="set(rule, $event)"
                [label]="'settings.' + rule | t"
              />
            </li>
          }
        </ul>
        @if (draft.model().demoEnabled) {
          <p class="mt-3 border-t border-line pt-4 text-[13.5px] text-ink-2">
            {{ 'settings.demoOn' | t }}
          </p>
        }
      </section>
    } @else {
      <div class="card h-[372px] max-w-2xl p-6">
        <div class="skeleton h-5 w-40"></div>
        @for (n of [1, 2, 3, 4, 5]; track n) {
          <div class="skeleton mt-6 h-6 w-full"></div>
        }
      </div>
    }
  `,
  imports: [Switch, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccessRules {
  protected readonly draft = inject(ClinicDraft);
  protected readonly rules = RULES;

  protected set(rule: (typeof RULES)[number], value: boolean): void {
    this.draft.patch({ [rule]: value });
  }
}
