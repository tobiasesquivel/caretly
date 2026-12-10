import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Session } from '../../../core/session/session';
import { PageHeader } from '../../../ui/page-header/page-header';
import { SectionLink } from '../../../ui/section-nav/section-link';
import { SectionNav } from '../../../ui/section-nav/section-nav';

@Component({
  selector: 'app-profile-layout',
  template: `
    <app-page-header [heading]="'profile.title' | t" [subheading]="'profile.subtitle' | t" />
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-8">
      <app-section-nav [links]="sections()" [label]="'profile.title' | t" [vertical]="true" />
      <div class="min-w-0">
        <router-outlet />
      </div>
    </div>
  `,
  imports: [PageHeader, RouterOutlet, SectionNav, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileLayout {
  readonly #i18n = inject(I18n);
  readonly #session = inject(Session);
  protected readonly sections = computed<SectionLink[]>(() =>
    [
      ['datos', 'personal'],
      ...(this.#session.role() === 'specialist' ? [['especialidades', 'specialties']] : []),
      ['seguridad', 'security'],
      ['preferencias', 'preferences'],
    ].map(([path, key]) => ({ path, label: this.#i18n.t('profile.' + key) })),
  );
}
