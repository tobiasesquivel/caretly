import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { AccountPanel } from '../../../layout/account-panel/account-panel';

@Component({
  selector: 'app-profile-preferences',
  template: `
    <section class="card max-w-2xl p-5 sm:p-6">
      <h2 class="title mb-5">{{ 'profile.preferences' | t }}</h2>
      <app-account-panel [preferencesOnly]="true" />
    </section>
  `,
  imports: [AccountPanel, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilePreferences {}
